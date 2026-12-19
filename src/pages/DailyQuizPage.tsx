import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bot,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Loader2,
  NotebookPen,
  Play,
  Sparkles,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AssessmentQuestion, DailyQuizAttempt, QuestionType } from '../types/studysprint';
import { getTodayStr } from '../utils/date';
import { generateId } from '../utils/storage';
import { computeDailyQuizStreak, evaluateQuestionAttempt } from '../utils/analytics';
import { generateQuizWithAI, recommendQuizSubjectWithAI } from '../services/aiClient';

export const DailyQuizPage: React.FC = () => {
  const {
    profile,
    subjects,
    studyLogs,
    exams,
    dailyQuizAttempts,
    mistakeNotebook,
    submitDailyQuizAttempt,
    deleteDailyQuizAttempt,
    addMistakesToNotebook,
    subjectStats,
    aiStatus,
    setActiveSection,
    pushToast,
  } = useStudy();

  const activeSubjects = useMemo(() => subjects.filter((s) => !s.archived), [subjects]);

  const [quizMode, setQuizMode] = useState<'quick' | 'standard' | 'challenge'>('quick');
  const [quizStyle, setQuizStyle] = useState<'topic' | 'mixed'>('topic');
  const [selectedSubjectId, setSelectedSubjectId] = useState(activeSubjects[0]?.id || subjects[0]?.id || '');
  const [topicInput, setTopicInput] = useState('');
  const [aiRecommended, setAiRecommended] = useState<{
    subjectName: string;
    topic: string;
    difficulty: 'easy' | 'medium' | 'hard';
    reason: string;
  } | null>(null);
  const [recommending, setRecommending] = useState(false);

  const [phase, setPhase] = useState<'setup' | 'running' | 'summary'>('setup');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [containsRepeatWarning, setContainsRepeatWarning] = useState(false);
  const [startMs, setStartMs] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [latestCompleted, setLatestCompleted] = useState<DailyQuizAttempt | null>(null);

  const streak = useMemo(() => computeDailyQuizStreak(dailyQuizAttempts), [dailyQuizAttempts]);
  const personalBest = useMemo(
    () =>
      dailyQuizAttempts.length > 0
        ? Math.max(...dailyQuizAttempts.map((a) => a.accuracyPercent))
        : null,
    [dailyQuizAttempts]
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => {
      setElapsedSec(Math.round((Date.now() - startMs) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [phase, startMs]);

  const handleRecommendSubject = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      pushToast('error', 'AI service is unavailable or disabled in Settings.');
      return;
    }
    setRecommending(true);
    try {
      const snapshot = {
        preferredName: profile.preferredName || profile.name,
        language: profile.language,
        favouriteSubject: profile.favouriteSubject,
        mostDifficultSubject: profile.mostDifficultSubject,
        subjectToImprove: profile.subjectToImprove,
        strugglingTopics: profile.strugglingTopics,
        subjectStats: subjectStats.map((s) => ({
          subject: s.subject.name,
          weeklyMinutes: s.weeklyMinutes,
          daysSinceLastStudied: s.daysSinceLastStudied,
          examAveragePercent: s.examAveragePercent,
          chapters: s.subject.chapters || s.subject.topics,
        })),
        openMistakes: mistakeNotebook
          .filter((m) => !m.mastered)
          .slice(0, 8)
          .map((m) => ({ subject: m.subjectName, topic: m.topic || m.chapter || 'General' })),
        recentDailyQuizzes: dailyQuizAttempts.slice(0, 5).map((q) => ({
          date: q.date,
          subject: q.subjectName,
          accuracyPercent: q.accuracyPercent,
        })),
        totalStudyLogs: studyLogs.length,
        totalExamsCompleted: exams.filter((e) => e.attempts.length > 0).length,
      };
      const rec = await recommendQuizSubjectWithAI({
        snapshot,
        studentClass: profile.studentClass,
        board: profile.board,
        model: profile.aiModel,
      });
      setAiRecommended(rec);
      const matched = subjects.find((s) => s.name.toLowerCase().includes(rec.subjectName.toLowerCase()));
      if (matched) setSelectedSubjectId(matched.id);
      if (rec.topic) setTopicInput(rec.topic);
      setQuizStyle('topic');
      pushToast('success', `AI recommended ${rec.subjectName}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to recommend subject');
    } finally {
      setRecommending(false);
    }
  };

  const handleStartQuiz = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      setGenError('AI service is required to generate Daily Quiz questions. Enable AI in Settings or verify connection.');
      return;
    }
    const qCount = quizMode === 'quick' ? 5 : quizMode === 'standard' ? 10 : 12;
    const difficulty = quizMode === 'challenge' ? 'hard' : aiRecommended?.difficulty || 'medium';
    const subObj = subjects.find((s) => s.id === selectedSubjectId) || activeSubjects[0] || subjects[0];

    const pastPrompts = dailyQuizAttempts
      .flatMap((a) => a.questions.map((q) => q.prompt))
      .slice(0, 20);
    const pastPromptSet = new Set(pastPrompts.map((p) => p.trim().toLowerCase()));

    setGenerating(true);
    setGenError(null);
    try {
      const quiz = await generateQuizWithAI({
        studentClass: profile.studentClass,
        board: profile.board,
        subjectName: quizStyle === 'mixed' ? 'Mixed Subjects' : subObj?.name || 'Science',
        subjectsList:
          quizStyle === 'mixed'
            ? activeSubjects.slice(0, 4).map((s) => s.name)
            : [subObj?.name || 'Science'],
        chapter: subObj?.chapters?.[0] || 'Core Syllabus',
        topic:
          topicInput.trim() ||
          (quizStyle === 'mixed' ? 'Mixed Daily Practice' : subObj?.topics[0] || 'Core Concepts'),
        difficulty,
        count: qCount,
        format: 'mixed',
        questionTypes: ['mcq', 'true_false', 'fill_blank', 'numerical'],
        testMode: 'daily_quiz',
        avoidPrompts: pastPrompts,
        performanceHint: [
          `Preferred language: ${profile.language}`,
          profile.subjectToImprove ? `Focus priority: ${profile.subjectToImprove}` : '',
          profile.strugglingTopics?.length ? `Struggling topics: ${profile.strugglingTopics.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' | '),
        model: profile.aiModel,
      });

      let anyRepeated = false;
      const mapped: AssessmentQuestion[] = (quiz.questions || []).map((gq, idx) => {
        if (pastPromptSet.has(gq.prompt.trim().toLowerCase())) {
          anyRepeated = true;
        }
        const allowed: QuestionType[] = ['mcq', 'true_false', 'fill_blank', 'numerical', 'short'];
        const qTypeNorm: QuestionType = allowed.includes(gq.type as QuestionType)
          ? (gq.type as QuestionType)
          : 'mcq';
        const matchedSub =
          quizStyle === 'mixed'
            ? activeSubjects.find(
                (s) => gq.subjectName && s.name.toLowerCase().includes(gq.subjectName.toLowerCase())
              ) || activeSubjects[idx % Math.max(1, activeSubjects.length)]
            : subObj;

        return {
          id: generateId('dqq'),
          subjectId: matchedSub?.id || subObj.id,
          chapter: gq.chapter,
          topic: gq.topic || topicInput.trim() || 'Daily Practice',
          difficulty,
          type: qTypeNorm,
          prompt: gq.prompt,
          options:
            qTypeNorm === 'true_false'
              ? ['True', 'False']
              : qTypeNorm === 'mcq'
              ? gq.options && gq.options.length >= 2
                ? gq.options
                : ['Option A', 'Option B', 'Option C', 'Option D']
              : undefined,
          correctIndex: typeof gq.correctIndex === 'number' ? gq.correctIndex : undefined,
          answerKey: gq.answerKey,
          explanation: gq.explanation,
          marks: 1,
        };
      });

      if (mapped.length === 0) {
        throw new Error('No questions returned by AI.');
      }

      setQuestions(mapped);
      setAnswers({});
      setRevealedIds({});
      setContainsRepeatWarning(anyRepeated);
      setStartMs(Date.now());
      setElapsedSec(0);
      setPhase('running');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate daily quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const handleFinishQuiz = () => {
    const subObj = subjects.find((s) => s.id === selectedSubjectId) || activeSubjects[0] || subjects[0];
    let scoreMarks = 0;
    let maxMarks = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;

    questions.forEach((q) => {
      maxMarks += q.marks;
      const ev = evaluateQuestionAttempt(q, answers[q.id]);
      scoreMarks += ev.marksAwarded;
      if (ev.status === 'correct') correctCount += 1;
      else if (ev.status === 'incorrect') wrongCount += 1;
      else unattemptedCount += 1;
    });

    const accuracyPercent = maxMarks > 0 ? Math.round((scoreMarks / maxMarks) * 100) : 0;
    const totalSec = Math.max(1, Math.round((Date.now() - startMs) / 1000));

    const saved = submitDailyQuizAttempt({
      date: getTodayStr(),
      completedAt: Date.now(),
      mode: quizMode,
      style: quizStyle,
      subjectId: quizStyle === 'mixed' ? 'mixed' : subObj.id,
      subjectName: quizStyle === 'mixed' ? 'Mixed Subjects' : subObj.name,
      topic: topicInput.trim() || (quizStyle === 'mixed' ? 'Mixed Daily Practice' : 'Daily Concept Check'),
      aiRecommendedSubject: Boolean(aiRecommended),
      containsRepeatedFallback: containsRepeatWarning,
      questions,
      answers,
      scoreMarks,
      maxMarks,
      correctCount,
      wrongCount,
      unattemptedCount,
      accuracyPercent,
      timeSpentSeconds: totalSec,
    });

    // Save wrong/skipped items to Mistake Notebook
    const mistakes = questions
      .filter((q) => {
        const ev = evaluateQuestionAttempt(q, answers[q.id]);
        return ev.status === 'incorrect' || ev.status === 'unattempted';
      })
      .map((q) => {
        const qSub = subjects.find((s) => s.id === q.subjectId);
        return {
          source: 'daily_quiz' as const,
          sourceTitle: `Daily Quiz (${saved.date})`,
          subjectId: q.subjectId,
          subjectName: qSub?.name || saved.subjectName,
          chapter: q.chapter,
          topic: q.topic,
          question: q,
          studentAnswer: answers[q.id],
        };
      });

    if (mistakes.length > 0) {
      addMistakesToNotebook(mistakes);
    }

    setLatestCompleted(saved);
    setPhase('summary');
    pushToast('success', `Daily Quiz completed: ${accuracyPercent}% accuracy`);
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Top Banner */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]">
            <Zap className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Daily Quiz Centre</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Daily practice quizzes kept completely separate from your formal Test Centre marksheets
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            <Flame className="h-4 w-4 text-[#F59E0B]" />
            <span className="font-mono">{streak} day streak</span>
          </div>
          {personalBest !== null && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#047857]">
              <Award className="h-4 w-4 text-[#10B981]" />
              <span className="font-mono">Best: {personalBest}%</span>
            </div>
          )}
        </div>
      </div>

      {/* SETUP PHASE */}
      {phase === 'setup' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="ss-card rounded-2xl p-6 space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Configure Today&apos;s Quiz</h3>
              <button
                type="button"
                onClick={handleRecommendSubject}
                disabled={recommending || !profile.aiEnabled || !aiStatus.configured}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[#6D28D9] disabled:opacity-50"
              >
                {recommending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>AI Recommend Subject</span>
              </button>
            </div>

            {aiRecommended && (
              <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-[#6D28D9]">
                  AI Recommendation: {aiRecommended.subjectName} — {aiRecommended.topic}
                </p>
                <p className="text-[var(--text-secondary)]">{aiRecommended.reason}</p>
              </div>
            )}

            {genError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#EF4444]">
                {genError}
              </div>
            )}

            {/* Mode Cards */}
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">Quiz Length &amp; Intensity</label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { id: 'quick' as const, label: 'Quick Mode', sub: '5 Questions · ~4m', color: 'border-[#06B6D4] bg-cyan-50 text-[#0E7490]' },
                  { id: 'standard' as const, label: 'Standard Mode', sub: '10 Questions · ~8m', color: 'border-[#3B82F6] bg-[var(--accent-soft)] text-[#1D4ED8]' },
                  { id: 'challenge' as const, label: 'Challenge Mode', sub: '12 Hard Qs · ~12m', color: 'border-[#EC4899] bg-pink-50 text-[#BE185D]' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setQuizMode(m.id)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      quizMode === m.id ? m.color : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <p className="text-xs font-bold">{m.label}</p>
                    <p className="text-[11px] opacity-80">{m.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Style + Subject + Topic */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">Quiz Scope</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQuizStyle('topic')}
                    className={`rounded-xl border py-2 text-xs font-semibold ${
                      quizStyle === 'topic'
                        ? 'border-[#4F46E5] bg-[var(--accent-soft)] text-[#4338CA]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    Subject / Topic
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizStyle('mixed')}
                    className={`rounded-xl border py-2 text-xs font-semibold ${
                      quizStyle === 'mixed'
                        ? 'border-[#4F46E5] bg-[var(--accent-soft)] text-[#4338CA]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    Mixed Subjects
                  </button>
                </div>
              </div>

              {quizStyle === 'topic' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">Subject</label>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Topic Focus (Optional)
              </label>
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="e.g., Laws of Motion, Quadratic Equations, Organic Nomenclature"
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={handleStartQuiz}
              disabled={generating}
              className="ss-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              <span>{generating ? 'Generating Fresh Daily Quiz...' : 'Start Daily Quiz'}</span>
            </button>
          </div>

          {/* Daily Quiz History */}
          <div className="ss-card rounded-2xl p-6 space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Daily Quiz History</h3>
              <span className="font-mono text-xs text-[var(--text-muted)]">{dailyQuizAttempts.length} completed</span>
            </div>

            {dailyQuizAttempts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-10 text-center text-xs text-[var(--text-muted)]">
                Complete your first Daily Quiz to start building your learning streak and accuracy log.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {dailyQuizAttempts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-[var(--text-primary)] truncate">
                        {item.subjectName} · {item.topic}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {item.date} · {item.mode} · {item.correctCount}/{item.questions.length} right ·{' '}
                        {Math.floor(item.timeSpentSeconds / 60)}m {item.timeSpentSeconds % 60}s
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono font-bold ${
                          item.accuracyPercent >= 75
                            ? 'text-[#10B981]'
                            : item.accuracyPercent >= 50
                            ? 'text-[#3B82F6]'
                            : 'text-[#F59E0B]'
                        }`}
                      >
                        {item.accuracyPercent}%
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteDailyQuizAttempt(item.id)}
                        aria-label="Delete quiz history item"
                        className="text-[var(--text-muted)] hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RUNNING QUIZ PHASE */}
      {phase === 'running' && (
        <div className="ss-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Daily Quiz — {quizMode.toUpperCase()} ({questions.length} Questions)
              </h3>
              {containsRepeatWarning && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#F59E0B]">
                  <Info className="h-3 w-3" />
                  Contains a question similar to an earlier quiz session.
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-xs font-bold text-[var(--text-primary)]">
              <Clock className="h-4 w-4 text-[#06B6D4]" />
              <span>
                {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                {String(elapsedSec % 60).padStart(2, '0')}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const revealed = revealedIds[q.id];
              const ev = revealed ? evaluateQuestionAttempt(q, answers[q.id]) : null;
              const sub = subjects.find((s) => s.id === q.subjectId);

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                    <span>
                      Q{idx + 1} · {sub?.name || 'Subject'} {q.topic ? `· ${q.topic}` : ''} ·{' '}
                      {q.type.replace('_', ' ').toUpperCase()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRevealedIds((p) => ({ ...p, [q.id]: true }))}
                      className="font-semibold text-[#4F46E5] hover:underline"
                    >
                      {revealed ? 'Explanation Shown' : 'Check Answer'}
                    </button>
                  </div>

                  <p className="text-sm font-medium text-[var(--text-primary)]">{q.prompt}</p>

                  {(q.type === 'mcq' || q.type === 'true_false') && q.options ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                          className={`rounded-xl border px-3 py-2 text-left text-xs ${
                            answers[q.id] === oIdx
                              ? 'border-[#4F46E5] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                              : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={String(answers[q.id] || '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder={
                        q.type === 'numerical' ? 'Enter numeric value...' : 'Enter your answer...'
                      }
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  )}

                  {revealed && ev && (
                    <div
                      className={`rounded-xl border p-3 text-xs space-y-1 ${
                        ev.status === 'correct'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                      }`}
                    >
                      <p className="font-semibold">
                        {ev.status === 'correct'
                          ? 'Correct!'
                          : `Answer Key: ${
                              q.options ? q.options[q.correctIndex ?? 0] : q.answerKey
                            }`}
                      </p>
                      {q.explanation && <p>{q.explanation}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Cancel Quiz
            </button>
            <button
              type="button"
              onClick={handleFinishQuiz}
              className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-6 py-2.5 text-xs font-semibold text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Finish Daily Quiz</span>
            </button>
          </div>
        </div>
      )}

      {/* SUMMARY PHASE */}
      {phase === 'summary' && latestCompleted && (
        <div className="ss-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Daily Quiz Results — {latestCompleted.subjectName}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Completed in {Math.floor(latestCompleted.timeSpentSeconds / 60)}m{' '}
                {latestCompleted.timeSpentSeconds % 60}s · Saved to Daily Quiz History (independent from formal exams)
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2.5 text-right">
              <p className="font-mono text-2xl font-bold text-[#10B981]">{latestCompleted.accuracyPercent}%</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {latestCompleted.correctCount} right · {latestCompleted.wrongCount} wrong ·{' '}
                {latestCompleted.unattemptedCount} skipped
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {latestCompleted.questions.map((q, idx) => {
              const ev = evaluateQuestionAttempt(q, latestCompleted.answers[q.id]);
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Q{idx + 1}. {q.prompt}
                    </span>
                    {ev.status === 'correct' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#10B981]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#EF4444]">
                        <XCircle className="h-3.5 w-3.5" /> {ev.status === 'unattempted' ? 'Skipped' : 'Incorrect'}
                      </span>
                    )}
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    Your Answer:{' '}
                    <strong>
                      {q.options && typeof latestCompleted.answers[q.id] === 'number'
                        ? q.options[latestCompleted.answers[q.id] as number]
                        : String(latestCompleted.answers[q.id] || 'Skipped')}
                    </strong>{' '}
                    · Correct Key:{' '}
                    <strong>{q.options ? q.options[q.correctIndex ?? 0] : q.answerKey}</strong>
                  </p>
                  {q.explanation && <p className="text-[11px] text-[var(--text-muted)]">{q.explanation}</p>}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="ss-btn-primary rounded-xl px-5 py-2 text-xs font-semibold"
            >
              Take Another Daily Quiz
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('mistakes')}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <NotebookPen className="h-3.5 w-3.5 text-[#EF4444]" />
              <span>Review Mistakes in Mistake Notebook</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
