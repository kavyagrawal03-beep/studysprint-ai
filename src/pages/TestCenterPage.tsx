import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Flag,
  Layers,
  Loader2,
  NotebookPen,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AssessmentQuestion, ExamRecord, QuestionType, TestMode } from '../types/studysprint';
import { getTodayStr } from '../utils/date';
import { generateId } from '../utils/storage';
import { computeGradeFromPercent, evaluateQuestionAttempt, gradeExamAttempt } from '../utils/analytics';
import { evaluateSubjectiveWithAI, generateQuizWithAI } from '../services/aiClient';

const ALL_QUESTION_TYPES: { id: QuestionType; label: string }[] = [
  { id: 'mcq', label: 'MCQ' },
  { id: 'true_false', label: 'True / False' },
  { id: 'fill_blank', label: 'Fill in Blanks' },
  { id: 'short', label: 'Short Answer' },
  { id: 'numerical', label: 'Numerical' },
  { id: 'long', label: 'Long Answer' },
];

const TEST_MODE_CARDS: {
  id: TestMode;
  title: string;
  desc: string;
  accent: string;
  bg: string;
}[] = [
  {
    id: 'subject',
    title: 'Subject-wise Test',
    desc: 'Focused test across one subject',
    accent: 'text-[#3B82F6]',
    bg: 'bg-[var(--accent-soft)] border-blue-200',
  },
  {
    id: 'chapter',
    title: 'Chapter-wise Test',
    desc: 'Target specific syllabus chapters',
    accent: 'text-[#10B981]',
    bg: 'bg-emerald-50 border-emerald-200',
  },
  {
    id: 'topic',
    title: 'Topic-wise Test',
    desc: 'Drill down on a single concept',
    accent: 'text-[#06B6D4]',
    bg: 'bg-cyan-50 border-cyan-200',
  },
  {
    id: 'full_syllabus',
    title: 'Full Syllabus Exam',
    desc: 'Multi-chapter balanced exam paper',
    accent: 'text-[#6366F1]',
    bg: 'bg-[var(--accent-soft)] border-indigo-200',
  },
  {
    id: 'mixed_subject',
    title: 'Mixed Subject Test',
    desc: 'Combine multiple subjects in one paper',
    accent: 'text-[#8B5CF6]',
    bg: 'bg-[var(--accent-soft)] border-purple-200',
  },
  {
    id: 'practice',
    title: 'Practice Test',
    desc: 'Flexible untimed concept practice',
    accent: 'text-[#F59E0B]',
    bg: 'bg-amber-50 border-amber-200',
  },
  {
    id: 'timed',
    title: 'Timed Examination',
    desc: 'Strict countdown with auto-submit',
    accent: 'text-[#EF4444]',
    bg: 'bg-red-50 border-red-200',
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const TestCenterPage: React.FC = () => {
  const {
    profile,
    subjects,
    exams,
    addExam,
    deleteExam,
    submitExamAttempt,
    updateExamManualMarks,
    addMistakesToNotebook,
    openMarksheet,
    setActiveSection,
    subjectStats,
    aiStatus,
    pushToast,
  } = useStudy();

  const activeSubjects = useMemo(() => subjects.filter((s) => !s.archived), [subjects]);

  const [mode, setMode] = useState<'list' | 'create' | 'ai_generate' | 'attempt' | 'review_submit' | 'results'>('list');
  const [activeExam, setActiveExam] = useState<ExamRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Manual Custom Exam Builder state
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayStr());
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [manualTestMode, setManualTestMode] = useState<TestMode>('subject');
  const [manualDifficulty, setManualDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [isFridayCombined, setIsFridayCombined] = useState(false);
  const [draftQuestions, setDraftQuestions] = useState<AssessmentQuestion[]>([]);

  // Manual question inputs
  const [qSubjectId, setQSubjectId] = useState(activeSubjects[0]?.id || subjects[0]?.id || '');
  const [qChapter, setQChapter] = useState('');
  const [qTopic, setQTopic] = useState('');
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState(['', '', '', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [qAnswerKey, setQAnswerKey] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qMarks, setQMarks] = useState('2');

  // AI Test Configurator state
  const [aiTestMode, setAiTestMode] = useState<TestMode>('subject');
  const [aiClass, setAiClass] = useState(profile.studentClass);
  const [aiSelectedSubjectIds, setAiSelectedSubjectIds] = useState<string[]>(
    activeSubjects[0] ? [activeSubjects[0].id] : []
  );
  const [aiSelectedChapters, setAiSelectedChapters] = useState<string[]>([]);
  const [aiCustomChapter, setAiCustomChapter] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [aiCount, setAiCount] = useState('8');
  const [aiDuration, setAiDuration] = useState('25');
  const [aiTargetTotalMarks, setAiTargetTotalMarks] = useState('');
  const [aiQuestionTypes, setAiQuestionTypes] = useState<QuestionType[]>(['mcq', 'true_false', 'fill_blank', 'short']);
  const [aiRandomize, setAiRandomize] = useState(true);
  const [aiGenLoading, setAiGenLoading] = useState(false);
  const [aiGenError, setAiGenError] = useState<string | null>(null);

  // Subjective AI evaluation cache
  const [subjEvalLoading, setSubjEvalLoading] = useState<Record<string, boolean>>({});
  const [subjEvalFeedback, setSubjEvalFeedback] = useState<
    Record<string, { suggestedMarks: number; strengths: string; gaps: string; limitationNote: string }>
  >({});

  // Attempt runner state
  const [orderedQuestions, setOrderedQuestions] = useState<AssessmentQuestion[]>([]);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [questionTimes, setQuestionTimes] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isUntimedAttempt, setIsUntimedAttempt] = useState(false);
  const [startTimeMs, setStartTimeMs] = useState(0);
  const autoSubmitTriggeredRef = useRef(false);

  // Retry wrong questions state in Results view
  const [retryMode, setRetryMode] = useState(false);
  const [retryAnswers, setRetryAnswers] = useState<Record<string, string | number>>({});
  const [retryChecked, setRetryChecked] = useState(false);

  const primaryAiSubject = useMemo(
    () => subjects.find((s) => s.id === aiSelectedSubjectIds[0]) || activeSubjects[0] || subjects[0],
    [subjects, activeSubjects, aiSelectedSubjectIds]
  );

  const availableChaptersForSelection = useMemo(() => {
    const list: { subjectId: string; subjectName: string; chapter: string }[] = [];
    aiSelectedSubjectIds.forEach((sId) => {
      const s = subjects.find((sub) => sub.id === sId);
      if (!s) return;
      const chs = s.chapters && s.chapters.length > 0 ? s.chapters : s.topics;
      chs.forEach((ch) => list.push({ subjectId: s.id, subjectName: s.name, chapter: ch }));
    });
    return list;
  }, [aiSelectedSubjectIds, subjects]);

  const openModeConfigurator = (chosenMode: TestMode) => {
    setAiTestMode(chosenMode);
    setAiGenError(null);
    if (chosenMode === 'full_syllabus' || chosenMode === 'mixed_subject') {
      const pickedIds =
        chosenMode === 'mixed_subject'
          ? activeSubjects.slice(0, 3).map((s) => s.id)
          : activeSubjects[0]
          ? [activeSubjects[0].id]
          : [];
      setAiSelectedSubjectIds(pickedIds);
      const allChs: string[] = [];
      pickedIds.forEach((id) => {
        const s = subjects.find((sub) => sub.id === id);
        (s?.chapters || s?.topics || []).forEach((c) => allChs.push(c));
      });
      setAiSelectedChapters(allChs);
      setAiCount(chosenMode === 'full_syllabus' ? '12' : '10');
      setAiDuration(chosenMode === 'full_syllabus' ? '45' : '30');
    } else if (chosenMode === 'timed') {
      setAiCount('10');
      setAiDuration('20');
    } else if (chosenMode === 'practice') {
      setAiCount('6');
      setAiDuration('0');
    }
    setMode('ai_generate');
  };

  // Countdown + per-question active timer
  useEffect(() => {
    if (mode !== 'attempt' && mode !== 'review_submit') return;
    const t = setInterval(() => {
      if (!isUntimedAttempt) {
        setSecondsLeft((prev) => Math.max(0, prev - 1));
      }
      if (mode === 'attempt') {
        const activeQ = orderedQuestions[currentQIdx];
        if (activeQ) {
          setQuestionTimes((prev) => ({
            ...prev,
            [activeQ.id]: (prev[activeQ.id] || 0) + 1,
          }));
        }
      }
    }, 1000);
    return () => clearInterval(t);
  }, [mode, isUntimedAttempt, orderedQuestions, currentQIdx]);

  // Auto-submit cleanly when timed exam reaches 00:00
  useEffect(() => {
    if ((mode === 'attempt' || mode === 'review_submit') && !isUntimedAttempt && secondsLeft === 0 && !autoSubmitTriggeredRef.current && startTimeMs > 0) {
      autoSubmitTriggeredRef.current = true;
      finalizeAttempt(true);
    }
  });

  const addDraftQuestion = () => {
    if (!qPrompt.trim()) {
      pushToast('error', 'Enter a question prompt first.');
      return;
    }
    const marks = Math.max(1, Number(qMarks) || 1);
    const q: AssessmentQuestion = {
      id: generateId('q'),
      subjectId: qSubjectId,
      chapter: qChapter.trim() || undefined,
      topic: qTopic.trim() || undefined,
      difficulty: manualDifficulty,
      type: qType,
      prompt: qPrompt.trim(),
      explanation: qExplanation.trim() || undefined,
      marks,
      ...(qType === 'mcq'
        ? {
            options: qOptions.map((o, idx) => o.trim() || `Option ${idx + 1}`),
            correctIndex: qCorrectIndex,
          }
        : qType === 'true_false'
        ? {
            options: ['True', 'False'],
            correctIndex: qCorrectIndex === 1 ? 1 : 0,
          }
        : {
            answerKey: qAnswerKey.trim(),
          }),
    };
    setDraftQuestions((prev) => [...prev, q]);
    setQPrompt('');
    setQOptions(['', '', '', '']);
    setQAnswerKey('');
    setQExplanation('');
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || draftQuestions.length === 0) {
      pushToast('error', 'Add an examination title and at least one question.');
      return;
    }

    const totalQuestionMarks = draftQuestions.reduce((s, q) => s + q.marks, 0);
    const subMap = new Map<string, number>();
    const coveredSet = new Set<string>();
    draftQuestions.forEach((q) => {
      subMap.set(q.subjectId, (subMap.get(q.subjectId) || 0) + q.marks);
      if (q.chapter) coveredSet.add(q.chapter);
    });

    addExam({
      title: title.trim(),
      date,
      durationMinutes: manualTestMode === 'practice' ? 0 : Math.max(5, Number(durationMinutes) || 30),
      totalMarks: totalQuestionMarks,
      isFridayCombined,
      testMode: manualTestMode,
      difficulty: manualDifficulty,
      coveredChapters: Array.from(coveredSet),
      subjectAllocations: Array.from(subMap.entries()).map(([subjectId, maxMarks]) => ({
        subjectId,
        maxMarks,
      })),
      questions: draftQuestions,
    });

    setTitle('');
    setDraftQuestions([]);
    setMode('list');
    pushToast('success', `Examination created (${totalQuestionMarks} marks)`);
  };

  const startAttempt = (exam: ExamRecord) => {
    const qs = exam.randomizedOrder ? shuffleArray(exam.questions) : [...exam.questions];
    setActiveExam(exam);
    setOrderedQuestions(qs);
    setCurrentQIdx(0);
    setAnswers({});
    setFlaggedIds([]);
    setQuestionTimes({});
    setRetryMode(false);
    setRetryAnswers({});
    setRetryChecked(false);
    autoSubmitTriggeredRef.current = false;
    const untimed = exam.testMode === 'practice' || exam.durationMinutes <= 0;
    setIsUntimedAttempt(untimed);
    setSecondsLeft(untimed ? 0 : exam.durationMinutes * 60);
    setStartTimeMs(Date.now());
    setMode('attempt');
  };

  const finalizeAttempt = (autoSubmitted = false) => {
    if (!activeExam) return;
    const graded = gradeExamAttempt(activeExam.questions, answers);
    const elapsed = Math.max(1, Math.round((Date.now() - startTimeMs) / 1000));

    const savedAttempt = submitExamAttempt(activeExam.id, {
      submittedAt: Date.now(),
      answers,
      manualMarks: graded.manualMarks,
      autoMarks: graded.autoMarks,
      totalMarksAwarded: graded.totalMarksAwarded,
      maxMarks: graded.maxMarks,
      timeSpentSeconds: elapsed,
      questionTimesSeconds: questionTimes,
      flaggedQuestionIds: flaggedIds,
      autoSubmitted,
    });

    // Record wrong / unattempted auto-gradable questions into Mistake Notebook automatically
    const mistakes = activeExam.questions
      .filter((q) => {
        const res = evaluateQuestionAttempt(q, answers[q.id]);
        return res.isAutoGradable && (res.status === 'incorrect' || res.status === 'unattempted');
      })
      .map((q) => {
        const sub = subjects.find((s) => s.id === q.subjectId);
        return {
          source: 'test' as const,
          sourceTitle: activeExam.title,
          subjectId: q.subjectId,
          subjectName: sub?.name || 'Subject',
          chapter: q.chapter,
          topic: q.topic,
          question: q,
          studentAnswer: answers[q.id],
        };
      });

    if (mistakes.length > 0) {
      addMistakesToNotebook(mistakes);
    }

    setMode('results');
    pushToast(
      autoSubmitted ? 'info' : 'success',
      autoSubmitted
        ? `Time expired — auto-submitted (${graded.totalMarksAwarded}/${graded.maxMarks} marks)`
        : `Submitted! Scored ${graded.totalMarksAwarded}/${graded.maxMarks} marks (Saved ${savedAttempt.id.slice(0, 6)})`
    );
  };

  const handleGenerateAIQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.aiEnabled) {
      setAiGenError('AI assistance is disabled in Settings.');
      return;
    }
    if (aiSelectedSubjectIds.length === 0) {
      setAiGenError('Select at least one subject.');
      return;
    }
    if (aiQuestionTypes.length === 0) {
      setAiGenError('Select at least one question format.');
      return;
    }

    const selectedSubs = subjects.filter((s) => aiSelectedSubjectIds.includes(s.id));
    const allChaptersAvailable = availableChaptersForSelection.map((x) => x.chapter);
    const chosenChapters =
      aiSelectedChapters.length > 0
        ? [...aiSelectedChapters, ...(aiCustomChapter.trim() ? [aiCustomChapter.trim()] : [])]
        : aiCustomChapter.trim()
        ? [aiCustomChapter.trim()]
        : allChaptersAvailable.slice(0, 4);

    const excludedChapters = allChaptersAvailable.filter((c) => !chosenChapters.includes(c));
    const recentPrompts = exams
      .slice(0, 5)
      .flatMap((ex) => ex.questions.map((q) => q.prompt))
      .slice(0, 12);

    const statSummary = selectedSubs
      .map((s) => {
        const st = subjectStats.find((x) => x.subject.id === s.id);
        return `${s.name}: ${st?.weeklyMinutes || 0}m/wk, avg test ${
          st?.examAveragePercent !== null && st?.examAveragePercent !== undefined ? `${st.examAveragePercent}%` : 'no tests yet'
        }`;
      })
      .join('; ');

    setAiGenLoading(true);
    setAiGenError(null);
    try {
      const qCount = Math.max(1, Math.min(25, Number(aiCount) || 8));
      const durationMins = aiTestMode === 'practice' ? 0 : Math.max(5, Math.min(180, Number(aiDuration) || 25));
      const targetTotal = Number(aiTargetTotalMarks) > 0 ? Number(aiTargetTotalMarks) : undefined;

      const quiz = await generateQuizWithAI({
        studentClass: aiClass,
        board: profile.board,
        subjectName: selectedSubs[0]?.name || 'Science',
        subjectsList: selectedSubs.map((s) => s.name),
        chapter: chosenChapters[0] || 'Core Chapter',
        chapters: chosenChapters,
        topic: aiTopic.trim() || (chosenChapters.length > 0 ? chosenChapters.join(', ') : 'Core Syllabus'),
        difficulty: aiDifficulty,
        count: qCount,
        format: aiQuestionTypes.length === 1 ? aiQuestionTypes[0] : 'mixed',
        questionTypes: aiQuestionTypes,
        testMode: aiTestMode,
        durationMinutes: durationMins || 20,
        targetTotalMarks: targetTotal,
        avoidPrompts: recentPrompts,
        performanceHint: [
          statSummary,
          `Preferred language: ${profile.language}`,
          profile.subjectToImprove ? `Focus priority: ${profile.subjectToImprove}` : '',
          profile.strugglingTopics?.length ? `Struggling topics: ${profile.strugglingTopics.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' | '),
        model: profile.aiModel,
      });

      const rawQs = quiz.questions || [];
      const seenNormalized = new Set(recentPrompts.map((p) => p.trim().toLowerCase()));
      const dedupedRawQs = rawQs.filter((gq) => {
        const key = (gq.prompt || '').trim().toLowerCase();
        if (!key || seenNormalized.has(key)) return false;
        seenNormalized.add(key);
        return true;
      });
      const finalSourceQs = dedupedRawQs.length > 0 ? dedupedRawQs : rawQs;
      let mappedQs: AssessmentQuestion[] = finalSourceQs.map((gq, idx) => {
        const allowed: QuestionType[] = ['mcq', 'true_false', 'fill_blank', 'short', 'numerical', 'long'];
        const qTypeNorm: QuestionType = allowed.includes(gq.type as QuestionType)
          ? (gq.type as QuestionType)
          : 'mcq';
        const matchedSub =
          selectedSubs.find(
            (s) => gq.subjectName && s.name.toLowerCase().includes(gq.subjectName.toLowerCase())
          ) || selectedSubs[idx % selectedSubs.length];

        return {
          id: generateId('aiq'),
          subjectId: matchedSub?.id || selectedSubs[0].id,
          chapter: gq.chapter || chosenChapters[idx % Math.max(1, chosenChapters.length)] || 'Core Chapter',
          topic: gq.topic || aiTopic.trim() || 'Syllabus Topic',
          difficulty: aiDifficulty,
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
          marks: Math.max(1, Math.round(gq.marks || 2)),
        };
      });

      // Strictly enforce consistency if targetTotalMarks was requested
      if (targetTotal && mappedQs.length > 0) {
        const basePerQ = Math.max(1, Math.floor(targetTotal / mappedQs.length));
        let remainder = Math.max(0, targetTotal - basePerQ * mappedQs.length);
        mappedQs = mappedQs.map((q) => {
          const extra = remainder > 0 ? 1 : 0;
          if (remainder > 0) remainder -= 1;
          return { ...q, marks: basePerQ + extra };
        });
      }

      if (aiRandomize) {
        mappedQs = shuffleArray(mappedQs);
      }

      const maxMarks = mappedQs.reduce((s, q) => s + q.marks, 0);
      const allocMap = new Map<string, number>();
      const coveredSet = new Set<string>();
      mappedQs.forEach((q) => {
        allocMap.set(q.subjectId, (allocMap.get(q.subjectId) || 0) + q.marks);
        if (q.chapter) coveredSet.add(q.chapter);
      });

      const created = addExam({
        title: quiz.title || `${aiTestMode.replace('_', ' ').toUpperCase()}: ${selectedSubs.map((s) => s.name).join(' + ')}`,
        date: getTodayStr(),
        durationMinutes: durationMins,
        totalMarks: maxMarks,
        isFridayCombined: selectedSubs.length > 1,
        testMode: aiTestMode,
        difficulty: aiDifficulty,
        selectedChapters: chosenChapters,
        coveredChapters: Array.from(coveredSet),
        excludedChapters,
        randomizedOrder: aiRandomize,
        aiGenerated: true,
        subjectAllocations: Array.from(allocMap.entries()).map(([subjectId, m]) => ({
          subjectId,
          maxMarks: m,
        })),
        questions: mappedQs,
      });

      pushToast('success', `Generated "${created.title}" (${mappedQs.length} Qs · ${maxMarks} marks)`);
      startAttempt(created);
    } catch (err) {
      setAiGenError(err instanceof Error ? err.message : 'Unable to generate test with AI.');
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

  const toggleAiSubject = (subId: string) => {
    if (aiTestMode === 'mixed_subject' || aiTestMode === 'full_syllabus') {
      setAiSelectedSubjectIds((prev) =>
        prev.includes(subId) ? (prev.length > 1 ? prev.filter((id) => id !== subId) : prev) : [...prev, subId]
      );
    } else {
      setAiSelectedSubjectIds([subId]);
      setAiSelectedChapters([]);
    }
  };

  const toggleQuestionType = (qt: QuestionType) => {
    setAiQuestionTypes((prev) =>
      prev.includes(qt) ? (prev.length > 1 ? prev.filter((t) => t !== qt) : prev) : [...prev, qt]
    );
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Top Action Header */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[#6366F1]">
            <Award className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Test Centre &amp; Examination Suite
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Create AI-powered or custom exams, attempt timed papers, review mistakes, and open school marksheets
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode !== 'list' && (
            <button
              type="button"
              onClick={() => setMode('list')}
              className="ss-btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              Back to Test Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => openModeConfigurator('subject')}
            className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Start AI Test</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('create')}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Custom Paper</span>
          </button>
        </div>
      </div>

      {/* DASHBOARD / LIST MODE */}
      {mode === 'list' && (
        <div className="space-y-6">
          {/* Quick Mode Launcher Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TEST_MODE_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => openModeConfigurator(card.id)}
                className={`ss-card rounded-2xl border p-4 text-left transition-all hover:shadow-md ${card.bg}`}
              >
                <p className={`font-display text-sm font-bold ${card.accent}`}>{card.title}</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{card.desc}</p>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setActiveSection('test-analytics')}
              className="ss-card rounded-2xl border border-[var(--border-hairline)] bg-white p-4 text-left transition-all hover:shadow-md"
            >
              <p className="flex items-center gap-1.5 font-display text-sm font-bold text-[var(--text-primary)]">
                <TrendingUp className="h-4 w-4 text-[#8B5CF6]" />
                <span>Test Performance</span>
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">View score trends, topic accuracy &amp; history</p>
            </button>
          </div>

          {/* Quick Links Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('daily-quiz')}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#B45309]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Open Daily Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('test-history')}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <ScrollText className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Previous Tests ({exams.filter((e) => e.attempts.length > 0).length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('marksheets')}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-[#10B981]" />
              <span>School Marksheets</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('mistakes')}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <NotebookPen className="h-3.5 w-3.5 text-[#EF4444]" />
              <span>Mistake Notebook</span>
            </button>
          </div>

          {/* Saved & Available Tests */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {exams.map((exam) => {
              const latestAttempt = exam.attempts[exam.attempts.length - 1];
              const qMax = exam.questions.reduce((s, q) => s + q.marks, 0);
              const pct = latestAttempt
                ? Math.round((latestAttempt.totalMarksAwarded / Math.max(1, latestAttempt.maxMarks)) * 100)
                : null;
              const grade = pct !== null ? computeGradeFromPercent(pct, profile.gradingScale) : null;

              return (
                <div key={exam.id} className="ss-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {exam.date} · {exam.durationMinutes > 0 ? `${exam.durationMinutes} mins` : 'Untimed Practice'} ·{' '}
                          {exam.questions.length} questions
                          {exam.testMode ? ` · ${exam.testMode.replace('_', ' ')}` : ''}
                          {exam.difficulty ? ` · ${exam.difficulty}` : ''}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{exam.title}</h3>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              exam.aiGenerated
                                ? 'bg-[var(--accent-soft)] border border-purple-200 text-[#6D28D9]'
                                : exam.isSample
                                ? 'bg-emerald-50 border border-emerald-200 text-[#047857]'
                                : 'bg-[var(--accent-soft)] border border-blue-200 text-[#1D4ED8]'
                            }`}
                          >
                            {exam.aiGenerated ? 'AI-Generated Paper' : exam.isSample ? 'Verified Sample' : 'Custom Paper'}
                          </span>
                        </div>
                      </div>

                      {!exam.isSample && (
                        confirmDeleteId === exam.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteExam(exam.id);
                                setConfirmDeleteId(null);
                                pushToast('info', 'Test deleted');
                              }}
                              className="rounded-lg bg-[#EF4444] px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-muted)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(exam.id)}
                            aria-label={`Delete ${exam.title}`}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                      {exam.subjectAllocations.map((alloc) => {
                        const sub = subjects.find((s) => s.id === alloc.subjectId);
                        return (
                          <span
                            key={alloc.subjectId}
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 font-medium text-[var(--text-secondary)]"
                          >
                            {sub?.name || 'Subject'}: {alloc.maxMarks} marks
                          </span>
                        );
                      })}
                      {exam.coveredChapters && exam.coveredChapters.length > 0 && (
                        <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-1 font-medium text-[#4F46E5]">
                          {exam.coveredChapters.length} chapter(s) covered
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <div className="text-xs">
                      {latestAttempt && pct !== null && grade ? (
                        <span className="font-mono font-semibold text-[#10B981]">
                          Latest: {latestAttempt.totalMarksAwarded}/{latestAttempt.maxMarks} ({pct}% · {grade.label})
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">Max score: {qMax} marks · Ready to attempt</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {latestAttempt && (
                        <>
                          <button
                            type="button"
                            onClick={() => openMarksheet(exam.id, latestAttempt.id, true, 'tests')}
                            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#047857] hover:bg-emerald-100"
                          >
                            View Marksheet
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveExam(exam);
                              setMode('results');
                            }}
                            className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-medium"
                          >
                            Review Answers
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => startAttempt(exam)}
                        className="ss-btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{latestAttempt ? 'Retake' : 'Start Test'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AI TEST GENERATOR & CONFIGURATOR */}
      {mode === 'ai_generate' && (
        <form onSubmit={handleGenerateAIQuiz} className="ss-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
                <Bot className="h-4.5 w-4.5 text-[#6366F1]" />
                <span>Intelligent AI Examination Builder</span>
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Configure class, subject(s), chapters, question types, difficulty, duration, and total marks
              </p>
            </div>
            <select
              value={aiTestMode}
              onChange={(e) => openModeConfigurator(e.target.value as TestMode)}
              aria-label="Test Mode"
              className="ss-input rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              {TEST_MODE_CARDS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          {!profile.aiEnabled && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              AI assistance is disabled in Settings. Enable it in Settings or use &quot;Custom Paper&quot;.
            </div>
          )}
          {profile.aiEnabled && !aiStatus.configured && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              AI Test Generator unavailable: {aiStatus.message}
            </div>
          )}
          {aiGenError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#EF4444]">
              {aiGenError}
            </div>
          )}

          {/* Class + Subjects */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">Class</label>
              <select
                value={aiClass}
                onChange={(e) => setAiClass(e.target.value as typeof profile.studentClass)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {(['6', '7', '8', '9', '10', '11', '12'] as const).map((cls) => (
                  <option key={cls} value={cls}>
                    Class {cls} ({profile.board})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                {aiTestMode === 'mixed_subject' || aiTestMode === 'full_syllabus'
                  ? 'Select Subject(s) (Multi-select supported)'
                  : 'Select Subject'}
              </label>
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => {
                  const selected = aiSelectedSubjectIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleAiSubject(s.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#4F46E5] bg-[var(--accent-soft)] text-[#4338CA]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <span>{s.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Chapter Multi-Select & Topic */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Chapters Included ({aiSelectedChapters.length} selected)
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAiSelectedChapters(availableChaptersForSelection.map((c) => c.chapter))}
                  className="text-[11px] font-semibold text-[#4F46E5] hover:underline"
                >
                  Select All Syllabus
                </button>
                <button
                  type="button"
                  onClick={() => setAiSelectedChapters([])}
                  className="text-[11px] font-medium text-[var(--text-muted)] hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {availableChaptersForSelection.map((item) => {
                const checked = aiSelectedChapters.includes(item.chapter);
                return (
                  <button
                    key={`${item.subjectId}-${item.chapter}`}
                    type="button"
                    onClick={() =>
                      setAiSelectedChapters((prev) =>
                        prev.includes(item.chapter)
                          ? prev.filter((x) => x !== item.chapter)
                          : [...prev, item.chapter]
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      checked
                        ? 'border-[#10B981] bg-emerald-50 text-[#047857]'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-muted)]'
                    }`}
                  >
                    {aiSelectedSubjectIds.length > 1 ? `${item.subjectName}: ` : ''}
                    {item.chapter}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={aiCustomChapter}
                onChange={(e) => setAiCustomChapter(e.target.value)}
                placeholder="Or enter additional chapter name..."
                className="ss-input rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder={
                  aiTestMode === 'full_syllabus'
                    ? 'Topic focus (optional — full syllabus distributes evenly)'
                    : `Specific topic (e.g., ${primaryAiSubject?.topics[0] || 'Core Concepts'})`
                }
                className="ss-input rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Parameters: Difficulty, Question Count, Duration, Total Marks */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">Difficulty</label>
              <select
                value={aiDifficulty}
                onChange={(e) => setAiDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="easy">Easy (Foundational)</option>
                <option value="medium">Medium (Board Level)</option>
                <option value="hard">Hard (HOTS / Competitive)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">No. of Questions (1–25)</label>
              <input
                type="number"
                min={1}
                max={25}
                value={aiCount}
                onChange={(e) => setAiCount(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Duration (mins · 0 = untimed)
              </label>
              <input
                type="number"
                min={0}
                max={180}
                value={aiDuration}
                onChange={(e) => setAiDuration(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Total Marks (Optional exact)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={aiTargetTotalMarks}
                onChange={(e) => setAiTargetTotalMarks(e.target.value)}
                placeholder="Auto from questions"
                className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          {/* Question Types Multi-Select + Shuffle */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              Question Types Included
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_QUESTION_TYPES.map((qt) => {
                const active = aiQuestionTypes.includes(qt.id);
                return (
                  <button
                    key={qt.id}
                    type="button"
                    onClick={() => toggleQuestionType(qt.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#3B82F6] bg-[var(--accent-soft)] text-[#1D4ED8]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {qt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={aiRandomize}
                onChange={(e) => setAiRandomize(e.target.checked)}
                className="accent-[#6366F1]"
              />
              <Shuffle className="h-3.5 w-3.5 text-[#6366F1]" />
              <span>Randomize question order on start</span>
            </label>

            <button
              type="submit"
              disabled={aiGenLoading || !profile.aiEnabled || !aiStatus.configured}
              className="ss-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              {aiGenLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
              <span>{aiGenLoading ? 'Generating Examination...' : 'Generate & Launch Test'}</span>
            </button>
          </div>
        </form>
      )}

      {/* MANUAL CUSTOM EXAM BUILDER */}
      {mode === 'create' && (
        <form onSubmit={handleSaveExam} className="ss-card rounded-2xl p-6 space-y-5">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Build Custom Examination Paper
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">Exam Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Unit Test — Algebra & Mechanics"
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">Test Mode</label>
              <select
                value={manualTestMode}
                onChange={(e) => setManualTestMode(e.target.value as TestMode)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {TEST_MODE_CARDS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">Duration (mins)</label>
              <input
                type="number"
                min={5}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isFridayCombined}
                onChange={(e) => setIsFridayCombined(e.target.checked)}
                className="accent-[#6366F1]"
              />
              <span>Tag as Friday / Combined Subject Exam</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-muted)]">Difficulty:</span>
              <select
                value={manualDifficulty}
                onChange={(e) => setManualDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="ss-input rounded-lg px-2 py-1 text-xs"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Add Question Sub-panel */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
            <h4 className="font-display text-xs font-bold text-[var(--text-primary)]">Add Question</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <select
                value={qSubjectId}
                onChange={(e) => setQSubjectId(e.target.value)}
                className="ss-input rounded-xl px-3 py-2 text-xs"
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
                className="ss-input rounded-xl px-3 py-2 text-xs"
              >
                {ALL_QUESTION_TYPES.map((qt) => (
                  <option key={qt.id} value={qt.id}>
                    {qt.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={qChapter}
                onChange={(e) => setQChapter(e.target.value)}
                placeholder="Chapter (optional)"
                className="ss-input rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={qTopic}
                onChange={(e) => setQTopic(e.target.value)}
                placeholder="Topic (optional)"
                className="ss-input rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={1}
                max={50}
                value={qMarks}
                onChange={(e) => setQMarks(e.target.value)}
                placeholder="Marks"
                className="ss-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <input
              type="text"
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder={
                qType === 'fill_blank'
                  ? 'Enter prompt with _____ for the blank...'
                  : 'Enter question prompt...'
              }
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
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
                      className="ss-input flex-1 rounded-xl px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            ) : qType === 'true_false' ? (
              <div className="flex items-center gap-4 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">Correct Answer:</span>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="tfCorrect"
                    checked={qCorrectIndex === 0}
                    onChange={() => setQCorrectIndex(0)}
                  />
                  True
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="tfCorrect"
                    checked={qCorrectIndex === 1}
                    onChange={() => setQCorrectIndex(1)}
                  />
                  False
                </label>
              </div>
            ) : (
              <input
                type="text"
                value={qAnswerKey}
                onChange={(e) => setQAnswerKey(e.target.value)}
                placeholder={
                  qType === 'numerical'
                    ? 'Exact numeric answer (e.g., 9.8 or 42)'
                    : qType === 'fill_blank'
                    ? 'Exact blank answer (use | for alternates, e.g., Newton | newton)'
                    : qType === 'short'
                    ? 'Expected concise answer key'
                    : 'Marking rubric / sample answer'
                }
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              />
            )}

            <input
              type="text"
              value={qExplanation}
              onChange={(e) => setQExplanation(e.target.value)}
              placeholder="Solution explanation (optional — shown after submission)"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />

            <button
              type="button"
              onClick={addDraftQuestion}
              className="ss-btn-secondary rounded-xl px-3.5 py-1.5 text-xs font-semibold"
            >
              + Add Question to Paper
            </button>
          </div>

          {draftQuestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Questions ({draftQuestions.length} · Total Marks:{' '}
                <span className="font-mono text-[#4F46E5]">
                  {draftQuestions.reduce((s, q) => s + q.marks, 0)}
                </span>
                )
              </p>
              {draftQuestions.map((dq, idx) => (
                <div
                  key={dq.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <span className="truncate pr-3">
                    {idx + 1}. [{dq.type.toUpperCase()} · {dq.marks}m] {dq.prompt}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDraftQuestions((p) => p.filter((x) => x.id !== dq.id))}
                    className="text-xs font-medium text-[#EF4444] shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <button type="submit" className="ss-btn-primary rounded-xl px-5 py-2.5 text-xs font-semibold">
            Save Examination ({draftQuestions.reduce((s, q) => s + q.marks, 0)} Marks)
          </button>
        </form>
      )}

      {/* INTERACTIVE ATTEMPT MODE */}
      {mode === 'attempt' && latestSyncedExam && orderedQuestions.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Question Stage */}
          <div className="ss-card rounded-2xl p-6 space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{latestSyncedExam.title}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Question {currentQIdx + 1} of {orderedQuestions.length} ·{' '}
                  {isUntimedAttempt ? 'Practice (Untimed)' : 'Timed Examination'}
                </p>
              </div>

              {!isUntimedAttempt && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold tabular-nums ${
                    secondsLeft <= 60
                      ? 'border-red-200 bg-red-50 text-[#EF4444]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  }`}
                >
                  <Clock className="h-4 w-4 text-[#3B82F6]" />
                  <span>
                    {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                    {String(secondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>
              )}
            </div>

            {(() => {
              const q = orderedQuestions[currentQIdx];
              const sub = subjects.find((s) => s.id === q.subjectId);
              const isFlagged = flaggedIds.includes(q.id);
              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-lg px-2 py-0.5 font-semibold"
                        style={{
                          backgroundColor: `${sub?.color || '#6366F1'}18`,
                          color: sub?.color || '#6366F1',
                        }}
                      >
                        {sub?.name || 'Subject'}
                      </span>
                      {q.chapter && (
                        <span className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 text-[var(--text-secondary)]">
                          {q.chapter}
                        </span>
                      )}
                      <span className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 font-mono uppercase text-[var(--text-muted)]">
                        {q.type.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[var(--text-primary)]">{q.marks} marks</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFlaggedIds((prev) =>
                            prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          isFlagged
                            ? 'border-amber-300 bg-amber-50 text-amber-700'
                            : 'border-[var(--border-hairline)] bg-white text-[var(--text-muted)]'
                        }`}
                      >
                        <Flag className="h-3 w-3" />
                        <span>{isFlagged ? 'Flagged' : 'Flag for Review'}</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base font-medium leading-relaxed text-[var(--text-primary)]">{q.prompt}</p>

                  {(q.type === 'mcq' || q.type === 'true_false') && q.options ? (
                    <div className="grid grid-cols-1 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const chosen = answers[q.id] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-xs sm:text-sm transition-all ${
                              chosen
                                ? 'border-[#4F46E5] bg-[var(--accent-soft)] text-[var(--text-primary)] font-semibold shadow-2xs'
                                : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                                chosen ? 'bg-[#4F46E5] text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                              }`}
                            >
                              {String.fromCharCode(65 + oIdx)}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : q.type === 'fill_blank' || q.type === 'numerical' || q.type === 'short' ? (
                    <input
                      type={q.type === 'numerical' ? 'text' : 'text'}
                      inputMode={q.type === 'numerical' ? 'decimal' : 'text'}
                      value={String(answers[q.id] || '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder={
                        q.type === 'numerical'
                          ? 'Enter numerical value (e.g., 9.8 or 42)...'
                          : q.type === 'fill_blank'
                          ? 'Type the missing word or phrase...'
                          : 'Enter your short answer...'
                      }
                      className="ss-input w-full rounded-xl px-4 py-3 text-sm"
                    />
                  ) : (
                    <textarea
                      rows={5}
                      value={String(answers[q.id] || '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Write your detailed step-by-step response..."
                      className="ss-input w-full rounded-xl p-4 text-sm"
                    />
                  )}
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentQIdx === 0}
                  onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                  className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={currentQIdx === orderedQuestions.length - 1}
                  onClick={() => setCurrentQIdx((i) => Math.min(orderedQuestions.length - 1, i + 1))}
                  className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  Next Question
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMode('review_submit')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Review &amp; Submit</span>
              </button>
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <div className="ss-card rounded-2xl p-5 space-y-4 lg:col-span-4 h-fit">
            <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">Question Navigator</h4>
            <div className="grid grid-cols-5 gap-2">
              {orderedQuestions.map((q, idx) => {
                const ans = answers[q.id];
                const answered =
                  typeof ans === 'number' || (typeof ans === 'string' && ans.trim().length > 0);
                const flagged = flaggedIds.includes(q.id);
                const current = idx === currentQIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentQIdx(idx)}
                    className={`relative rounded-xl border py-2 font-mono text-xs font-bold transition-all ${
                      current
                        ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/30 bg-[var(--accent-soft)] text-[#4338CA]'
                        : flagged
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : answered
                        ? 'border-emerald-300 bg-emerald-50 text-[#047857]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--text-muted)]">
              <div className="flex justify-between">
                <span>Answered</span>
                <span className="font-mono font-bold text-[#10B981]">
                  {
                    orderedQuestions.filter((q) => {
                      const a = answers[q.id];
                      return typeof a === 'number' || (typeof a === 'string' && a.trim().length > 0);
                    }).length
                  }{' '}
                  / {orderedQuestions.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Flagged for review</span>
                <span className="font-mono font-bold text-[#F59E0B]">{flaggedIds.length}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode('review_submit')}
              className="ss-btn-primary w-full rounded-xl py-2.5 text-xs font-semibold"
            >
              Finish &amp; Review Answers
            </button>
          </div>
        </div>
      )}

      {/* PRE-SUBMIT REVIEW SCREEN */}
      {mode === 'review_submit' && latestSyncedExam && (
        <div className="ss-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Pre-Submission Answer Check — {latestSyncedExam.title}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Review answered, unattempted, and flagged questions before final submission.
              </p>
            </div>
            {!isUntimedAttempt && (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-sm font-bold text-[var(--text-primary)]">
                {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                {String(secondsLeft % 60).padStart(2, '0')} remaining
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {orderedQuestions.map((q, idx) => {
              const a = answers[q.id];
              const answered = typeof a === 'number' || (typeof a === 'string' && a.trim().length > 0);
              const flagged = flaggedIds.includes(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentQIdx(idx);
                    setMode('attempt');
                  }}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-left text-xs hover:border-[#6366F1]"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold text-[var(--text-primary)]">
                      Q{idx + 1} · {q.type.toUpperCase()} ({q.marks}m)
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{q.prompt}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      flagged
                        ? 'bg-amber-100 text-amber-800'
                        : answered
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {flagged ? 'Flagged' : answered ? 'Answered' : 'Skipped'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={() => setMode('attempt')}
              className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Return to Questions
            </button>
            <button
              type="button"
              onClick={() => finalizeAttempt(false)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Confirm &amp; Submit Examination</span>
            </button>
          </div>
        </div>
      )}

      {/* RESULTS & DETAILED ANSWER REVIEW */}
      {mode === 'results' && latestSyncedExam && (
        <div className="space-y-6">
          {latestSyncedExam.attempts.length === 0 ? (
            <div className="ss-card rounded-2xl p-6 text-sm text-[var(--text-muted)]">No attempts recorded yet.</div>
          ) : (
            (() => {
              const latest = latestSyncedExam.attempts[latestSyncedExam.attempts.length - 1];
              const pct = Math.round((latest.totalMarksAwarded / Math.max(1, latest.maxMarks)) * 100);
              const gradeBand = computeGradeFromPercent(pct, profile.gradingScale);
              const wrongQuestions = latestSyncedExam.questions.filter((q) => {
                const ev = evaluateQuestionAttempt(q, latest.answers[q.id], latest.manualMarks[q.id]);
                return ev.isAutoGradable && (ev.status === 'incorrect' || ev.status === 'unattempted');
              });

              return (
                <>
                  {/* Result Summary Banner */}
                  <div className="ss-card rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                            {latestSyncedExam.title} — Evaluation Summary
                          </h3>
                          {latest.autoSubmitted && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                              Auto-Submitted on Time Expiry
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          Time taken: {Math.floor(latest.timeSpentSeconds / 60)}m {latest.timeSpentSeconds % 60}s ·{' '}
                          {latestSyncedExam.attempts.length} attempt(s)
                        </p>
                      </div>

                      <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3">
                        <Award className="h-6 w-6 text-[#10B981]" />
                        <div>
                          <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                            {latest.totalMarksAwarded} / {latest.maxMarks} ({pct}%)
                          </p>
                          <p className="text-[11px] font-semibold" style={{ color: gradeBand.colorHex }}>
                            Grade {gradeBand.label} · {gradeBand.remark}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Honest Chapter Coverage Disclosure */}
                    {((latestSyncedExam.coveredChapters && latestSyncedExam.coveredChapters.length > 0) ||
                      (latestSyncedExam.excludedChapters && latestSyncedExam.excludedChapters.length > 0)) && (
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1">
                        {latestSyncedExam.coveredChapters && latestSyncedExam.coveredChapters.length > 0 && (
                          <p className="text-[var(--text-primary)]">
                            <strong>Covered Chapters:</strong> {latestSyncedExam.coveredChapters.join(', ')}
                          </p>
                        )}
                        {latestSyncedExam.excludedChapters && latestSyncedExam.excludedChapters.length > 0 && (
                          <p className="text-[var(--text-muted)]">
                            <strong>Not Included in This Paper:</strong>{' '}
                            {latestSyncedExam.excludedChapters.join(', ')}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => openMarksheet(latestSyncedExam.id, latest.id, true, 'tests')}
                        className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                      >
                        <FileCheck2 className="h-4 w-4" />
                        <span>View Marksheet</span>
                      </button>

                      {wrongQuestions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRetryMode((v) => !v);
                            setRetryAnswers({});
                            setRetryChecked(false);
                          }}
                          className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#EF4444]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>
                            {retryMode
                              ? 'Hide Retry Mode'
                              : `Retry Incorrect Questions (${wrongQuestions.length})`}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setActiveSection('mistakes')}
                        className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                      >
                        <NotebookPen className="h-3.5 w-3.5 text-[#EF4444]" />
                        <span>Open Mistake Notebook</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Retry Incorrect Questions Panel */}
                  {retryMode && wrongQuestions.length > 0 && (
                    <div className="ss-card rounded-2xl border border-[var(--color-warning)]/35 p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-display text-base font-bold text-[var(--text-primary)]">
                          Targeted Retry — Missed &amp; Incorrect Questions
                        </h4>
                        <button
                          type="button"
                          onClick={() => setRetryChecked(true)}
                          className="ss-btn-primary rounded-xl px-4 py-1.5 text-xs font-semibold"
                        >
                          Check Retry Answers
                        </button>
                      </div>
                      <div className="space-y-3">
                        {wrongQuestions.map((wq, i) => {
                          const retryEval = retryChecked
                            ? evaluateQuestionAttempt(wq, retryAnswers[wq.id])
                            : null;
                          return (
                            <div
                              key={`retry-${wq.id}`}
                              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-2 text-xs"
                            >
                              <p className="font-semibold text-[var(--text-primary)]">
                                {i + 1}. {wq.prompt}
                              </p>
                              {(wq.type === 'mcq' || wq.type === 'true_false') && wq.options ? (
                                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                  {wq.options.map((opt, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() =>
                                        setRetryAnswers((p) => ({ ...p, [wq.id]: idx }))
                                      }
                                      className={`rounded-lg border px-3 py-1.5 text-left ${
                                        retryAnswers[wq.id] === idx
                                          ? 'border-[#4F46E5] bg-[var(--accent-soft)] font-semibold'
                                          : 'border-[var(--border-hairline)] bg-white'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <input
                                  type="text"
                                  value={String(retryAnswers[wq.id] || '')}
                                  onChange={(e) =>
                                    setRetryAnswers((p) => ({ ...p, [wq.id]: e.target.value }))
                                  }
                                  placeholder="Type your corrected answer..."
                                  className="ss-input w-full rounded-lg px-3 py-1.5 text-xs"
                                />
                              )}
                              {retryEval && (
                                <p
                                  className={`font-semibold ${
                                    retryEval.status === 'correct' ? 'text-[#10B981]' : 'text-[#EF4444]'
                                  }`}
                                >
                                  {retryEval.status === 'correct'
                                    ? 'Correct on retry!'
                                    : `Still incorrect. Key: ${
                                        wq.options ? wq.options[wq.correctIndex ?? 0] : wq.answerKey
                                      }`}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Full Question-by-Question Review */}
                  <div className="ss-card rounded-2xl p-6 space-y-3">
                    <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      Detailed Question Review
                    </h4>
                    {latestSyncedExam.questions.map((q, idx) => {
                      const ans = latest.answers[q.id];
                      const ev = evaluateQuestionAttempt(q, ans, latest.manualMarks[q.id]);
                      const aiEval = subjEvalFeedback[q.id];
                      const sub = subjects.find((s) => s.id === q.subjectId);
                      const qTime = latest.questionTimesSeconds?.[q.id];

                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-xs space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-[var(--text-primary)]">Q{idx + 1}.</span>
                              <span className="rounded bg-white border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                {sub?.name || 'Subject'}
                              </span>
                              {q.topic && (
                                <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[#4F46E5]">
                                  {q.chapter ? `${q.chapter} · ` : ''}
                                  {q.topic}
                                </span>
                              )}
                              {typeof qTime === 'number' && qTime > 0 && (
                                <span className="font-mono text-[10px] text-[var(--text-muted)]">{qTime}s spent</span>
                              )}
                            </div>
                            <span
                              className={`font-mono font-bold ${
                                ev.status === 'correct'
                                  ? 'text-[#10B981]'
                                  : ev.status === 'incorrect'
                                  ? 'text-[#EF4444]'
                                  : 'text-[#6366F1]'
                              }`}
                            >
                              {ev.marksAwarded} / {q.marks} marks
                            </span>
                          </div>

                          <p className="text-sm font-medium text-[var(--text-primary)]">{q.prompt}</p>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <p className="text-[var(--text-secondary)]">
                              Your Answer:{' '}
                              <strong className="text-[var(--text-primary)]">
                                {(q.type === 'mcq' || q.type === 'true_false') && typeof ans === 'number'
                                  ? q.options?.[ans] || '—'
                                  : String(ans || 'Unattempted')}
                              </strong>
                            </p>
                            {ev.isAutoGradable && (
                              <p className={ev.status === 'correct' ? 'text-[#10B981]' : 'text-[#EF4444]'}>
                                Correct Answer:{' '}
                                <strong>
                                  {q.type === 'mcq' || q.type === 'true_false'
                                    ? q.options?.[q.correctIndex ?? 0]
                                    : q.answerKey || '—'}
                                </strong>
                              </p>
                            )}
                          </div>

                          {q.explanation && (
                            <p className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5 text-[11px] text-[var(--text-secondary)]">
                              <strong>Explanation:</strong> {q.explanation}
                            </p>
                          )}

                          {!ev.isAutoGradable && (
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
                                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5] disabled:opacity-45"
                                  >
                                    {subjEvalLoading[q.id] ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Bot className="h-3 w-3" />
                                    )}
                                    <span>AI Rubric Feedback</span>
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
                                    className="ss-input w-16 rounded-lg px-2 py-1 font-mono text-xs"
                                  />
                                </div>
                              </div>
                              {aiEval && (
                                <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-3 text-[11px] space-y-1">
                                  <p className="font-semibold text-[#4F46E5]">
                                    AI Suggested: {aiEval.suggestedMarks}/{q.marks} marks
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
