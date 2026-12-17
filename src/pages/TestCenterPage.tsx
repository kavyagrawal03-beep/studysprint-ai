import React, { useEffect, useState } from 'react';
import { Award, Bot, CheckCircle2, Clock, Loader2, Play, Plus, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AssessmentQuestion, ExamRecord, QuestionType } from '../types/studysprint';
import { getTodayStr } from '../utils/date';
import { generateId } from '../utils/storage';
import { evaluateSubjectiveWithAI, generateQuizWithAI } from '../services/aiClient';

export const TestCenterPage: React.FC = () => {
  const {
    profile,
    subjects,
    exams,
    addExam,
    deleteExam,
    submitExamAttempt,
    updateExamManualMarks,
    aiStatus,
    pushToast,
  } = useStudy();

  const [mode, setMode] = useState<'list' | 'create' | 'ai_generate' | 'attempt' | 'results'>('list');
  const [activeExam, setActiveExam] = useState<ExamRecord | null>(null);

  // Create exam state
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayStr());
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [isFridayCombined, setIsFridayCombined] = useState(true);
  const [targetTotalMarks, setTargetTotalMarks] = useState('100');
  const [draftQuestions, setDraftQuestions] = useState<AssessmentQuestion[]>([]);

  // Draft question inputs
  const [qSubjectId, setQSubjectId] = useState(subjects[0]?.id || '');
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState(['', '', '', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [qAnswerKey, setQAnswerKey] = useState('');
  const [qMarks, setQMarks] = useState('4');

  // AI Quiz Generator state
  const [aiSubId, setAiSubId] = useState(subjects[0]?.id || '');
  const [aiChapter, setAiChapter] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [aiCount, setAiCount] = useState('5');
  const [aiFormat, setAiFormat] = useState<'mixed' | 'mcq' | 'true_false' | 'short' | 'long'>('mixed');
  const [aiGenLoading, setAiGenLoading] = useState(false);
  const [aiGenError, setAiGenError] = useState<string | null>(null);

  // AI Subjective evaluation feedback cache per question ID
  const [subjEvalLoading, setSubjEvalLoading] = useState<Record<string, boolean>>({});
  const [subjEvalFeedback, setSubjEvalFeedback] = useState<
    Record<string, { suggestedMarks: number; strengths: string; gaps: string; limitationNote: string }>
  >({});

  // Attempt state
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startTimeMs, setStartTimeMs] = useState(0);

  // Timer countdown while attempting
  useEffect(() => {
    if (mode !== 'attempt' || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [mode, secondsLeft]);

  const addDraftQuestion = () => {
    if (!qPrompt.trim()) return;
    const marks = Math.max(1, Number(qMarks) || 1);
    const q: AssessmentQuestion = {
      id: generateId('q'),
      subjectId: qSubjectId,
      type: qType,
      prompt: qPrompt.trim(),
      marks,
      ...(qType === 'mcq'
        ? {
            options: qOptions.map((o, idx) => o.trim() || `Option ${idx + 1}`),
            correctIndex: qCorrectIndex,
          }
        : qType === 'short'
        ? { answerKey: qAnswerKey.trim() }
        : { answerKey: qAnswerKey.trim() }),
    };
    setDraftQuestions((prev) => [...prev, q]);
    setQPrompt('');
    setQOptions(['', '', '', '']);
    setQAnswerKey('');
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || draftQuestions.length === 0) {
      pushToast('error', 'Add an examination title and at least one question.');
      return;
    }

    const totalQuestionMarks = draftQuestions.reduce((s, q) => s + q.marks, 0);
    const subMap = new Map<string, number>();
    draftQuestions.forEach((q) => {
      subMap.set(q.subjectId, (subMap.get(q.subjectId) || 0) + q.marks);
    });

    addExam({
      title: title.trim(),
      date,
      durationMinutes: Math.max(5, Number(durationMinutes) || 30),
      totalMarks: isFridayCombined ? Math.max(totalQuestionMarks, Number(targetTotalMarks) || 100) : totalQuestionMarks,
      isFridayCombined,
      subjectAllocations: Array.from(subMap.entries()).map(([subjectId, maxMarks]) => ({
        subjectId,
        maxMarks,
      })),
      questions: draftQuestions,
    });

    setTitle('');
    setDraftQuestions([]);
    setMode('list');
    pushToast('success', 'Examination created');
  };

  const startAttempt = (exam: ExamRecord) => {
    setActiveExam(exam);
    setAnswers({});
    setSecondsLeft(exam.durationMinutes * 60);
    setStartTimeMs(Date.now());
    setMode('attempt');
  };

  const handleSubmitAttempt = () => {
    if (!activeExam) return;
    let autoMarks = 0;
    const manualMarks: Record<string, number> = {};
    const maxMarks = activeExam.questions.reduce((s, q) => s + q.marks, 0);

    activeExam.questions.forEach((q) => {
      const ans = answers[q.id];
      if ((q.type === 'mcq' || q.type === 'true_false') && typeof q.correctIndex === 'number') {
        if (ans === q.correctIndex) autoMarks += q.marks;
      } else if (q.type === 'short' && q.answerKey) {
        const cleaned = String(ans || '').trim().toLowerCase();
        const key = q.answerKey.trim().toLowerCase();
        if (cleaned && (cleaned === key || cleaned.includes(key))) {
          autoMarks += q.marks;
        }
      } else {
        manualMarks[q.id] = 0;
      }
    });

    const elapsed = Math.round((Date.now() - startTimeMs) / 1000);
    submitExamAttempt(activeExam.id, {
      submittedAt: Date.now(),
      answers,
      manualMarks,
      autoMarks,
      totalMarksAwarded: autoMarks,
      maxMarks,
      timeSpentSeconds: elapsed,
    });

    setMode('results');
    pushToast('success', `Examination submitted (${autoMarks}/${maxMarks} auto-marked)`);
  };

  const handleGenerateAIQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.aiEnabled) {
      setAiGenError('AI assistance is disabled in Settings.');
      return;
    }
    const subjectObj = subjects.find((s) => s.id === aiSubId) || subjects[0];
    if (!aiTopic.trim()) {
      setAiGenError('Please enter a topic for AI quiz generation.');
      return;
    }
    setAiGenLoading(true);
    setAiGenError(null);
    try {
      const quiz = await generateQuizWithAI({
        studentClass: profile.studentClass,
        board: profile.board,
        subjectName: subjectObj?.name || 'Science',
        chapter: aiChapter.trim() || 'Core Chapter',
        topic: aiTopic.trim(),
        difficulty: aiDifficulty,
        count: Math.max(1, Math.min(15, Number(aiCount) || 5)),
        format: aiFormat,
        model: profile.aiModel,
      });

      const mappedQs: AssessmentQuestion[] = (quiz.questions || []).map((gq) => {
        const qTypeNorm: QuestionType =
          gq.type === 'mcq' || gq.type === 'true_false' || gq.type === 'short' || gq.type === 'long'
            ? gq.type
            : 'mcq';
        return {
          id: generateId('aiq'),
          subjectId: subjectObj?.id || '',
          type: qTypeNorm,
          prompt: gq.prompt,
          options: gq.options,
          correctIndex: typeof gq.correctIndex === 'number' ? gq.correctIndex : undefined,
          answerKey: gq.answerKey,
          explanation: gq.explanation,
          marks: Math.max(1, Math.round(gq.marks || 2)),
        };
      });

      const maxMarks = mappedQs.reduce((s, q) => s + q.marks, 0);
      const created = addExam({
        title: quiz.title || `AI Quiz: ${aiTopic.trim()}`,
        date: getTodayStr(),
        durationMinutes: Math.max(10, mappedQs.length * 3),
        totalMarks: maxMarks,
        isFridayCombined: false,
        aiGenerated: true,
        subjectAllocations: [{ subjectId: subjectObj?.id || '', maxMarks }],
        questions: mappedQs,
      });

      pushToast('success', `Generated "${created.title}" (${mappedQs.length} questions)`);
      startAttempt(created);
    } catch (err) {
      setAiGenError(err instanceof Error ? err.message : 'Unable to generate quiz with AI.');
    } finally {
      setAiGenLoading(false);
    }
  };

  const handleEvaluateSubjective = async (q: AssessmentQuestion, studentAnswer: string) => {
    if (!profile.aiEnabled || !aiStatus.configured) return;
    setSubjEvalLoading((p) => ({ ...p, [q.id]: true }));
    try {
      const feedback = await evaluateSubjectiveWithAI({
        prompt: q.prompt,
        rubric: q.answerKey,
        studentAnswer: studentAnswer || '(Blank response)',
        maxMarks: q.marks,
        model: profile.aiModel,
      });
      setSubjEvalFeedback((p) => ({ ...p, [q.id]: feedback }));
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'AI feedback failed');
    } finally {
      setSubjEvalLoading((p) => ({ ...p, [q.id]: false }));
    }
  };

  const latestSyncedExam = activeExam ? exams.find((e) => e.id === activeExam.id) || activeExam : null;

  return (
    <div className="space-y-6 ss-enter">
      {/* Top Bar */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Test Center & Friday Combined Exams
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Build custom or Friday 100-mark combined exams, run timed attempts, and review deterministic + manual marks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode !== 'list' && (
            <button
              type="button"
              onClick={() => setMode('list')}
              className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              Back to Exams
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('ai_generate')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/50 bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary)]"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Generate AI Quiz</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('create')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Examination</span>
          </button>
        </div>
      </div>

      {/* LIST MODE */}
      {mode === 'list' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {exams.map((exam) => {
            const latestAttempt = exam.attempts[exam.attempts.length - 1];
            const qMax = exam.questions.reduce((s, q) => s + q.marks, 0);
            return (
              <div key={exam.id} className="ss-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {exam.date} · {exam.durationMinutes} mins · {exam.questions.length} questions
                        {exam.isFridayCombined ? ' · Friday Combined' : ''}
                        {exam.isSample ? ' · Sample' : ''}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                        {exam.title}
                      </h3>
                    </div>
                    {!exam.isSample && (
                      <button
                        type="button"
                        onClick={() => deleteExam(exam.id)}
                        aria-label={`Delete ${exam.title}`}
                        className="rounded p-1 text-[var(--text-muted)] hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
                    {exam.subjectAllocations.map((alloc) => {
                      const sub = subjects.find((s) => s.id === alloc.subjectId);
                      return (
                        <span
                          key={alloc.subjectId}
                          className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1"
                        >
                          {sub?.name || 'Subject'}: {alloc.maxMarks} marks
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                  <div className="text-xs">
                    {latestAttempt ? (
                      <span className="font-mono font-semibold text-emerald-500">
                        Latest: {latestAttempt.totalMarksAwarded}/{latestAttempt.maxMarks} (
                        {Math.round((latestAttempt.totalMarksAwarded / Math.max(1, latestAttempt.maxMarks)) * 100)}%)
                      </span>
                    ) : (
                      <span className="text-[var(--text-muted)]">Max score: {qMax} marks · Not attempted</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {latestAttempt && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExam(exam);
                          setMode('results');
                        }}
                        className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                      >
                        View Results
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startAttempt(exam)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Attempt</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI QUIZ GENERATOR MODE */}
      {mode === 'ai_generate' && (
        <form onSubmit={handleGenerateAIQuiz} className="ss-card rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>AI Test & Quiz Generator (Class {profile.studentClass} · {profile.board})</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Generate authentic practice tests with answer keys and explanations tailored to your syllabus.
            </p>
          </div>

          {!profile.aiEnabled && (
            <p className="text-xs text-amber-500">AI assistance is disabled in Settings.</p>
          )}
          {profile.aiEnabled && !aiStatus.configured && (
            <p className="text-xs text-amber-500">AI Quiz Generator unavailable: {aiStatus.message}</p>
          )}
          {aiGenError && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
              {aiGenError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Subject</label>
              <select
                value={aiSubId}
                onChange={(e) => setAiSubId(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Chapter</label>
              <input
                type="text"
                value={aiChapter}
                onChange={(e) => setAiChapter(e.target.value)}
                placeholder="e.g., Thermodynamics"
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Topic</label>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="e.g., First Law & Carnot Engine"
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Difficulty</label>
              <select
                value={aiDifficulty}
                onChange={(e) => setAiDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                <option value="easy">Easy (Foundational)</option>
                <option value="medium">Medium (Board Level)</option>
                <option value="hard">Hard (Competitive / HOTS)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Question Count
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={aiCount}
                onChange={(e) => setAiCount(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Question Format
              </label>
              <select
                value={aiFormat}
                onChange={(e) =>
                  setAiFormat(e.target.value as 'mixed' | 'mcq' | 'true_false' | 'short' | 'long')
                }
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                <option value="mixed">Mixed Formats</option>
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="true_false">True / False</option>
                <option value="short">Short Answer</option>
                <option value="long">Long Answer</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={aiGenLoading || !profile.aiEnabled || !aiStatus.configured}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            {aiGenLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
            <span>{aiGenLoading ? 'Generating Quiz...' : 'Generate & Start Quiz'}</span>
          </button>
        </form>
      )}

      {/* CREATE MODE */}
      {mode === 'create' && (
        <form onSubmit={handleSaveExam} className="ss-card rounded-2xl p-6 space-y-5">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Configure Examination
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Exam Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Friday Combined Mock Test — Week 3"
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Duration (mins)</label>
              <input
                type="number"
                min={5}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isFridayCombined}
                onChange={(e) => setIsFridayCombined(e.target.checked)}
              />
              <span>Friday Combined Examination (Default 100 max marks)</span>
            </label>
            {isFridayCombined && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[var(--text-muted)]">Target Max Marks:</span>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={targetTotalMarks}
                  onChange={(e) => setTargetTotalMarks(e.target.value)}
                  className="ss-input w-20 rounded-md px-2 py-1 font-mono text-xs"
                />
              </div>
            )}
          </div>

          {/* Add Question Builder */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
            <h4 className="font-display text-xs font-bold text-[var(--text-primary)]">Add Question</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={qSubjectId}
                onChange={(e) => setQSubjectId(e.target.value)}
                className="ss-input rounded-lg px-3 py-2 text-xs"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value as QuestionType)}
                className="ss-input rounded-lg px-3 py-2 text-xs"
              >
                <option value="mcq">Multiple Choice (Auto-marked)</option>
                <option value="short">Short Answer (Exact/Key matched)</option>
                <option value="long">Long Answer (Manual review)</option>
              </select>
              <input
                type="number"
                min={1}
                max={50}
                value={qMarks}
                onChange={(e) => setQMarks(e.target.value)}
                placeholder="Marks"
                className="ss-input rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>

            <input
              type="text"
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Enter question prompt..."
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            />

            {qType === 'mcq' ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {qOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOpt"
                      checked={qCorrectIndex === idx}
                      onChange={() => setQCorrectIndex(idx)}
                      aria-label={`Mark option ${idx + 1} correct`}
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setQOptions((prev) => prev.map((o, i) => (i === idx ? e.target.value : o)))
                      }
                      placeholder={`Option ${idx + 1}`}
                      className="ss-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <input
                type="text"
                value={qAnswerKey}
                onChange={(e) => setQAnswerKey(e.target.value)}
                placeholder={
                  qType === 'short'
                    ? 'Exact expected answer key (case-insensitive)'
                    : 'Reference rubric / sample answer for manual self-grading'
                }
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            )}

            <button
              type="button"
              onClick={addDraftQuestion}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              + Add Question to Exam
            </button>
          </div>

          {/* Draft Questions Preview */}
          {draftQuestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Added Questions ({draftQuestions.length} · Total{' '}
                {draftQuestions.reduce((s, q) => s + q.marks, 0)} marks)
              </p>
              {draftQuestions.map((dq, idx) => (
                <div
                  key={dq.id}
                  className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <span>
                    {idx + 1}. [{dq.type.toUpperCase()} · {dq.marks}m] {dq.prompt}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDraftQuestions((p) => p.filter((x) => x.id !== dq.id))}
                    className="text-red-500 text-xs"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Save Examination
          </button>
        </form>
      )}

      {/* ATTEMPT MODE */}
      {mode === 'attempt' && latestSyncedExam && (
        <div className="ss-card rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {latestSyncedExam.title}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Answer all questions below. Free-form long answers are marked manually after submission.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-sm font-bold tabular-nums text-[var(--accent-secondary)]">
              <Clock className="h-4 w-4" />
              <span>
                {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                {String(secondsLeft % 60).padStart(2, '0')}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {latestSyncedExam.questions.map((q, idx) => {
              const sub = subjects.find((s) => s.id === q.subjectId);
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>
                      Question {idx + 1} · {sub?.name || 'Subject'} · {q.type.toUpperCase()}
                    </span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{q.marks} marks</span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{q.prompt}</p>

                  {(q.type === 'mcq' || q.type === 'true_false') && q.options ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                          className={`rounded-lg border px-3 py-2 text-left text-xs ${
                            answers[q.id] === oIdx
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : q.type === 'short' ? (
                    <input
                      type="text"
                      value={String(answers[q.id] || '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Enter your short answer..."
                      className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                    />
                  ) : (
                    <textarea
                      rows={3}
                      value={String(answers[q.id] || '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Write your detailed response..."
                      className="ss-input w-full rounded-lg p-3 text-xs"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSubmitAttempt}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Submit Examination</span>
          </button>
        </div>
      )}

      {/* RESULTS MODE */}
      {mode === 'results' && latestSyncedExam && (
        <div className="ss-card rounded-2xl p-6 space-y-5">
          {latestSyncedExam.attempts.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No attempts recorded yet.</p>
          ) : (
            (() => {
              const latest = latestSyncedExam.attempts[latestSyncedExam.attempts.length - 1];
              const pct = Math.round((latest.totalMarksAwarded / Math.max(1, latest.maxMarks)) * 100);
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                        {latestSyncedExam.title} — Results
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        Completed in {Math.floor(latest.timeSpentSeconds / 60)}m {latest.timeSpentSeconds % 60}s ·{' '}
                        {latestSyncedExam.attempts.length} total attempt(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2.5">
                      <Award className="h-5 w-5 text-emerald-500" />
                      <div className="font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
                        {latest.totalMarksAwarded} / {latest.maxMarks} ({pct}%)
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {latestSyncedExam.questions.map((q, idx) => {
                      const ans = latest.answers[q.id];
                      const isObjCorrect =
                        (q.type === 'mcq' || q.type === 'true_false') && ans === q.correctIndex;
                      const isShortCorrect =
                        q.type === 'short' &&
                        q.answerKey &&
                        String(ans || '').trim().toLowerCase() === q.answerKey.trim().toLowerCase();
                      const aiEval = subjEvalFeedback[q.id];
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[var(--text-primary)]">
                              Q{idx + 1}. {q.prompt}
                            </span>
                            <span className="font-mono text-[var(--text-muted)]">{q.marks}m</span>
                          </div>
                          <p className="text-[var(--text-secondary)]">
                            Your Answer:{' '}
                            <strong>
                              {(q.type === 'mcq' || q.type === 'true_false') && typeof ans === 'number'
                                ? q.options?.[ans] || '—'
                                : String(ans || 'No answer')}
                            </strong>
                          </p>
                          {(q.type === 'mcq' || q.type === 'true_false') && (
                            <p className={isObjCorrect ? 'text-emerald-500' : 'text-amber-500'}>
                              {isObjCorrect
                                ? `Correct (+${q.marks})`
                                : `Answer Key: ${q.options?.[q.correctIndex ?? 0]}`}
                            </p>
                          )}
                          {q.type === 'short' && (
                            <p className={isShortCorrect ? 'text-emerald-500' : 'text-amber-500'}>
                              Expected Key: {q.answerKey || 'None'}
                            </p>
                          )}
                          {q.explanation && (
                            <p className="text-[11px] text-[var(--text-muted)]">
                              Explanation: {q.explanation}
                            </p>
                          )}
                          {q.type === 'long' && (
                            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[var(--text-muted)]">
                                  Rubric: {q.answerKey || 'Self-evaluate written answer'}
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={subjEvalLoading[q.id] || !profile.aiEnabled || !aiStatus.configured}
                                    onClick={() => handleEvaluateSubjective(q, String(ans || ''))}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)] disabled:opacity-45"
                                  >
                                    {subjEvalLoading[q.id] ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Bot className="h-3 w-3" />
                                    )}
                                    <span>AI Feedback</span>
                                  </button>
                                  <span>Awarded Marks:</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={q.marks}
                                    value={latest.manualMarks[q.id] ?? 0}
                                    onChange={(e) => {
                                      const val = Math.max(0, Math.min(q.marks, Number(e.target.value) || 0));
                                      updateExamManualMarks(latestSyncedExam.id, latest.id, {
                                        ...latest.manualMarks,
                                        [q.id]: val,
                                      });
                                    }}
                                    className="ss-input w-16 rounded px-2 py-1 font-mono text-xs"
                                  />
                                </div>
                              </div>
                              {aiEval && (
                                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-[11px] space-y-1">
                                  <p className="font-semibold text-[var(--accent-secondary)]">
                                    AI Feedback (Suggested: {aiEval.suggestedMarks}/{q.marks} marks)
                                  </p>
                                  <p className="text-[var(--text-primary)]">Strengths: {aiEval.strengths}</p>
                                  <p className="text-[var(--text-secondary)]">Gaps: {aiEval.gaps}</p>
                                  <p className="text-[var(--text-muted)]">Note: {aiEval.limitationNote}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}
    </div>
  );
};
