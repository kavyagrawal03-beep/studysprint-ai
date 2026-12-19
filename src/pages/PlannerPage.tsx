import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  DailyScheduleSession,
  PlannerSessionType,
  PlannerTask,
  SubjectPriority,
} from '../types/studysprint';
import { addDays, daysBetween, formatDateShort, getTodayStr, timeToMinutes, toLocalDateString } from '../utils/date';
import { validateGeneratedSchedule } from '../utils/analytics';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import { AETHER_EASE, AnimatedProgressBar } from '../components/MotionPrimitives';
import { playStudySound } from '../utils/soundEngine';
import {
  AIAdaptiveRebalanceResponse,
  AIAdvancedPlanResponse,
  AIPlannedTaskProposal,
  AIStudyPlanResponse,
  generateAIStudyPlan,
  generateAdvancedStudyPlanWithAI,
  requestAdaptiveRebalanceWithAI,
} from '../services/aiClient';

const SESSION_TYPE_LABELS: Record<PlannerSessionType, { label: string; badge: string }> = {
  new_learning: { label: 'New Learning', badge: 'bg-[var(--accent-soft)] text-[#3B82F6] border-blue-200' },
  revision: { label: 'Revision', badge: 'bg-pink-50 text-[#EC4899] border-pink-200' },
  homework: { label: 'Homework', badge: 'bg-amber-50 text-[#F59E0B] border-amber-200' },
  practice: { label: 'Practice', badge: 'bg-emerald-50 text-[#10B981] border-emerald-200' },
  exam_prep: { label: 'Exam Prep', badge: 'bg-[var(--accent-soft)] text-[#8B5CF6] border-purple-200' },
};

export const PlannerPage: React.FC = () => {
  const {
    profile,
    subjects,
    studyLogs,
    revisions,
    exams,
    homeworkItems,
    examPrepPlans,
    subjectStats,
    plannerTasks,
    addPlannerTask,
    updatePlannerTask,
    togglePlannerTask,
    deletePlannerTask,
    dailySessions,
    addDailySession,
    addDailySessionsBatch,
    toggleDailySessionComplete,
    deleteDailySession,
    studyPlans,
    addStudyPlan,
    deleteStudyPlan,
    aiStatus,
    pushToast,
  } = useStudy();

  const today = getTodayStr();
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [statusFilter, setStatusFilter] = useState<'all' | 'today' | 'upcoming' | 'completed' | 'overdue'>('all');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);

  // Task Queue form
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [topic, setTopic] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<SubjectPriority>('medium');
  const [plannedMinutes, setPlannedMinutes] = useState('45');
  const [formError, setFormError] = useState<string | null>(null);

  // Daily Time-Blocked Session form
  const [sessionDate, setSessionDate] = useState(today);
  const [sessionStart, setSessionStart] = useState('17:00');
  const [sessionEnd, setSessionEnd] = useState('18:00');
  const [sessionSubjectId, setSessionSubjectId] = useState(subjects[0]?.id || '');
  const [sessionChapter, setSessionChapter] = useState('');
  const [sessionTopic, setSessionTopic] = useState('');
  const [sessionType, setSessionType] = useState<PlannerSessionType>('new_learning');
  const [sessionPriority, setSessionPriority] = useState<SubjectPriority>('medium');
  const [sessionIsBreak, setSessionIsBreak] = useState(false);

  // AI Quick Task Planner (existing)
  const [aiTimeframe, setAiTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [aiPlanLoading, setAiPlanLoading] = useState(false);
  const [aiPlanError, setAiPlanError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<AIStudyPlanResponse | null>(null);

  // AI Advanced Time-Blocked Plan Builder
  const [advHorizon, setAdvHorizon] = useState<'daily' | 'weekly' | 'monthly' | 'goal'>('weekly');
  const [advGoalTitle, setAdvGoalTitle] = useState('');
  const [advLoading, setAdvLoading] = useState(false);
  const [advError, setAdvError] = useState<string | null>(null);
  const [advPlan, setAdvPlan] = useState<AIAdvancedPlanResponse | null>(null);

  // AI Adaptive Rebalance
  const [rebalanceLoading, setRebalanceLoading] = useState(false);
  const [rebalanceError, setRebalanceError] = useState<string | null>(null);
  const [rebalancePreview, setRebalancePreview] = useState<AIAdaptiveRebalanceResponse | null>(null);

  const counts = useMemo(() => {
    const todayCount = plannerTasks.filter((t) => !t.completed && t.dueDate === today).length;
    const upcomingCount = plannerTasks.filter((t) => !t.completed && t.dueDate > today).length;
    const completedCount = plannerTasks.filter((t) => t.completed).length;
    const overdueCount = plannerTasks.filter((t) => !t.completed && t.dueDate < today).length;
    return { todayCount, upcomingCount, completedCount, overdueCount };
  }, [plannerTasks, today]);

  const filteredTasks = useMemo(() => {
    return plannerTasks
      .filter((t) => {
        if (statusFilter === 'today') return !t.completed && t.dueDate === today;
        if (statusFilter === 'upcoming') return !t.completed && t.dueDate > today;
        if (statusFilter === 'completed') return t.completed;
        if (statusFilter === 'overdue') return !t.completed && t.dueDate < today;
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [plannerTasks, statusFilter, today]);

  const daySessions = useMemo(() => {
    return dailySessions
      .filter((s) => s.date === selectedDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [dailySessions, selectedDate]);

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError('Task title is required.');
      return;
    }
    const mins = Number(plannedMinutes);
    if (!Number.isFinite(mins) || mins <= 0) {
      setFormError('Planned duration must be positive minutes.');
      return;
    }

    if (editingTask) {
      updatePlannerTask(editingTask.id, {
        title: title.trim(),
        subjectId,
        topic: topic.trim() || 'General',
        dueDate,
        dueTime: dueTime || undefined,
        priority,
        plannedMinutes: Math.round(mins),
      });
      setEditingTask(null);
    } else {
      addPlannerTask({
        title: title.trim(),
        subjectId,
        topic: topic.trim() || 'General',
        dueDate,
        dueTime: dueTime || undefined,
        priority,
        plannedMinutes: Math.round(mins),
      });
    }
    setTitle('');
    setTopic('');
    setDueTime('');
    setPlannedMinutes('45');
  };

  const handleAddDailySession = (e: React.FormEvent) => {
    e.preventDefault();
    const startM = timeToMinutes(sessionStart);
    const endM = timeToMinutes(sessionEnd);
    if (endM <= startM) {
      pushToast('error', 'End time must be after start time.');
      return;
    }
    const sub = subjects.find((s) => s.id === sessionSubjectId);
    addDailySession({
      date: sessionDate,
      startTime: sessionStart,
      endTime: sessionEnd,
      subjectId: sessionIsBreak ? '' : sessionSubjectId,
      subjectName: sessionIsBreak ? 'Short Break' : sub?.name || 'General',
      chapter: sessionChapter.trim() || undefined,
      topic: sessionIsBreak ? 'Rest & Recharge' : sessionTopic.trim() || 'Focused Study',
      durationMinutes: endM - startM,
      priority: sessionPriority,
      sessionType,
      isBreak: sessionIsBreak,
      completed: false,
    });
    setSelectedDate(sessionDate);
    setSessionTopic('');
    setSessionChapter('');
    pushToast('success', 'Session block added to schedule');
  };

  const startEdit = (t: PlannerTask) => {
    setEditingTask(t);
    setTitle(t.title);
    setSubjectId(t.subjectId);
    setTopic(t.topic);
    setDueDate(t.dueDate);
    setDueTime(t.dueTime || '');
    setPriority(t.priority);
    setPlannedMinutes(String(t.plannedMinutes));
  };

  const monthDays = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toLocalDateString(new Date(y, m - 1, d)));
    }
    return cells;
  }, [selectedDate]);

  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(today, i));
  }, [today]);

  const handleGenerateAIPlan = async () => {
    if (!profile.aiEnabled) {
      setAiPlanError('AI assistance is disabled in Settings.');
      return;
    }
    setAiPlanLoading(true);
    setAiPlanError(null);
    try {
      const plan = await generateAIStudyPlan({
        timeframe: aiTimeframe,
        model: profile.aiModel,
        context: {
          preferredName: profile.preferredName || profile.name,
          studentClass: profile.studentClass,
          board: profile.board,
          language: profile.language,
          preferredExplanationStyle: profile.preferredExplanationStyle,
          learningFormats: profile.learningFormats,
          favouriteSubject: profile.favouriteSubject,
          mostDifficultSubject: profile.mostDifficultSubject,
          subjectToImprove: profile.subjectToImprove,
          strongTopics: profile.strongTopics,
          strugglingTopics: profile.strugglingTopics,
          dailyAvailableHours: profile.dailyAvailableHours,
          weeklyGoalHours: profile.weeklyGoalHours,
          upcomingExamsNote: profile.upcomingExamsNote,
          subjectPriorities: subjectStats.map((s) => ({
            subject: s.subject.name,
            priority: s.subject.priority,
            weeklyMinutes: s.weeklyMinutes,
            avgConfidence: s.averageConfidence,
          })),
          recentSessionsCount: studyLogs.length,
          pendingTasksCount: plannerTasks.filter((t) => !t.completed).length,
          dueRevisionsCount: revisions.filter((r) => !r.completed && r.nextDueDate <= today).length,
          scheduledExamsCount: exams.length,
        },
      });
      setAiPlan(plan);
    } catch (err) {
      setAiPlanError(err instanceof Error ? err.message : 'Unable to generate AI study plan.');
    } finally {
      setAiPlanLoading(false);
    }
  };

  const handleGenerateAdvancedPlan = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      setAdvError('AI backend is unavailable or disabled in Settings.');
      return;
    }
    setAdvLoading(true);
    setAdvError(null);
    try {
      const res = await generateAdvancedStudyPlanWithAI({
        horizon: advHorizon,
        goalTitle: advGoalTitle.trim() || undefined,
        model: profile.aiModel,
        context: {
          preferredName: profile.preferredName || profile.name,
          studentClass: profile.studentClass,
          board: profile.board,
          language: profile.language,
          preferredExplanationStyle: profile.preferredExplanationStyle,
          learningFormats: profile.learningFormats,
          favouriteSubject: profile.favouriteSubject,
          mostDifficultSubject: profile.mostDifficultSubject,
          subjectToImprove: profile.subjectToImprove,
          strongTopics: profile.strongTopics,
          strugglingTopics: profile.strugglingTopics,
          dailyAvailableHours: profile.dailyAvailableHours,
          preferredStudyTimings: profile.preferredStudyTimings,
          schoolTimings: profile.schoolTimings,
          tuitionTimings: profile.tuitionTimings,
          sleepTimings: profile.sleepTimings,
          weakSubjects: profile.weakSubjects,
          strongSubjects: profile.strongSubjects,
          difficultChapters: profile.difficultChapters,
          subjects: subjectStats.map((s) => ({
            name: s.subject.name,
            priority: s.subject.priority,
            weeklyMinutes: s.weeklyMinutes,
            avgConfidence: s.averageConfidence,
            chapters: s.subject.chapters || s.subject.topics,
          })),
          pendingHomework: homeworkItems.filter((h) => !h.completed).map((h) => ({
            title: h.title,
            subject: h.subjectName,
            dueDate: h.dueDate,
          })),
          upcomingExams: examPrepPlans.map((e) => ({
            examName: e.examName,
            subject: e.subjectName,
            examDate: e.examDate,
          })),
        },
      });
      setAdvPlan(res);
    } catch (err) {
      setAdvError(err instanceof Error ? err.message : 'Unable to build advanced schedule.');
    } finally {
      setAdvLoading(false);
    }
  };

  const mappedAdvSessions: Omit<DailyScheduleSession, 'id'>[] = useMemo(() => {
    if (!advPlan) return [];
    return advPlan.dailySessions.map((s) => {
      const matched = subjects.find((sub) => sub.name.toLowerCase() === s.subjectName.toLowerCase());
      return {
        date: addDays(today, Math.max(0, Math.min(30, Math.round(s.dayOffset || 0)))),
        startTime: s.startTime || '17:00',
        endTime: s.endTime || '18:00',
        subjectId: s.isBreak ? '' : matched?.id || subjects[0]?.id || '',
        subjectName: s.isBreak ? 'Short Break' : matched?.name || s.subjectName,
        chapter: s.chapter || undefined,
        topic: s.topic,
        durationMinutes: Math.max(10, Math.round(s.durationMinutes || 45)),
        priority: s.priority || 'medium',
        sessionType: s.sessionType || 'new_learning',
        isBreak: Boolean(s.isBreak),
        completed: false,
        aiGenerated: true,
        reason: s.reason,
      };
    });
  }, [advPlan, subjects, today]);

  const advValidation = useMemo(() => {
    if (mappedAdvSessions.length === 0) return null;
    return validateGeneratedSchedule(mappedAdvSessions, profile.dailyAvailableHours);
  }, [mappedAdvSessions, profile.dailyAvailableHours]);

  const applyAdvancedPlanToSchedule = () => {
    if (!advPlan) return;
    addStudyPlan({
      title: advPlan.title,
      horizon: advHorizon,
      goalTitle: advGoalTitle.trim() || undefined,
      startDate: today,
      endDate: addDays(today, advHorizon === 'daily' ? 0 : advHorizon === 'weekly' ? 6 : 29),
      subjectAllocations: advPlan.subjectAllocations.map((a) => {
        const matched = subjects.find((sub) => sub.name.toLowerCase() === a.subjectName.toLowerCase());
        return {
          subjectId: matched?.id || subjects[0]?.id || '',
          subjectName: matched?.name || a.subjectName,
          plannedMinutes: a.plannedMinutes,
          priority: a.priority,
          reason: a.reason,
        };
      }),
      summary: advPlan.summary,
      reasoning: advPlan.reasoning,
      dataUsed: advPlan.dataUsed,
      missingInfo: advPlan.missingInfo,
      aiGenerated: true,
    });
    if (mappedAdvSessions.length > 0) {
      addDailySessionsBatch(mappedAdvSessions);
    }
    pushToast('success', `Saved "${advPlan.title}" and ${mappedAdvSessions.length} schedule blocks`);
    setAdvPlan(null);
  };

  const handleRequestRebalance = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      setRebalanceError('AI backend is unavailable or disabled in Settings.');
      return;
    }
    setRebalanceLoading(true);
    setRebalanceError(null);
    try {
      const missedSessions = dailySessions.filter((s) => !s.completed && s.date < today);
      const pendingHw = homeworkItems.filter((h) => !h.completed);
      const upcomingEx = examPrepPlans.filter((e) => e.examDate >= today);
      const res = await requestAdaptiveRebalanceWithAI({
        missedSessions: missedSessions.slice(0, 10),
        pendingHomework: pendingHw.slice(0, 10),
        upcomingExams: upcomingEx.slice(0, 6),
        profileSummary: {
          dailyAvailableHours: profile.dailyAvailableHours,
          preferredStudyTimings: profile.preferredStudyTimings,
          today,
        },
        model: profile.aiModel,
      });
      setRebalancePreview(res);
    } catch (err) {
      setRebalanceError(err instanceof Error ? err.message : 'Adaptive rebalance request failed.');
    } finally {
      setRebalanceLoading(false);
    }
  };

  const applyRebalanceConfirmation = () => {
    if (!rebalancePreview) return;
    const mapped: Omit<DailyScheduleSession, 'id'>[] = rebalancePreview.suggestedSessions.map((s) => {
      const matched = subjects.find((sub) => sub.name.toLowerCase() === s.subjectName.toLowerCase());
      return {
        date: addDays(today, Math.max(0, Math.min(14, Math.round(s.dayOffset || 0)))),
        startTime: s.startTime || '18:00',
        endTime: s.endTime || '18:45',
        subjectId: matched?.id || subjects[0]?.id || '',
        subjectName: matched?.name || s.subjectName,
        topic: s.topic,
        durationMinutes: Math.max(15, Math.round(s.durationMinutes || 45)),
        priority: s.priority || 'high',
        sessionType: s.sessionType || 'revision',
        isBreak: false,
        completed: false,
        aiGenerated: true,
        reason: s.reason,
      };
    });
    addDailySessionsBatch(mapped);
    pushToast('success', `Rebalanced schedule with ${mapped.length} confirmed recovery sessions`);
    setRebalancePreview(null);
  };

  const acceptProposedTask = (proposal: AIPlannedTaskProposal, index: number) => {
    const matchedSub = subjects.find(
      (s) => s.name.toLowerCase() === proposal.subjectName.toLowerCase()
    );
    addPlannerTask({
      title: proposal.title,
      subjectId: matchedSub?.id || subjects[0]?.id || '',
      topic: proposal.topic,
      dueDate: addDays(today, Math.max(0, Math.min(30, Math.round(proposal.dayOffset || 0)))),
      priority:
        proposal.priority === 'high' || proposal.priority === 'medium' || proposal.priority === 'low'
          ? proposal.priority
          : 'medium',
      plannedMinutes: Math.max(15, Math.min(240, Math.round(proposal.recommendedMinutes || 45))),
      learningObjective: proposal.learningObjective,
      revisionRequirement: proposal.revisionRequirement,
      aiGenerated: true,
    });
    setAiPlan((prev) =>
      prev ? { ...prev, tasks: prev.tasks.filter((_, i) => i !== index) } : null
    );
    pushToast('success', `Added "${proposal.title}" to your planner`);
  };

  const loadProposalIntoForm = (proposal: AIPlannedTaskProposal, index: number) => {
    const matchedSub = subjects.find(
      (s) => s.name.toLowerCase() === proposal.subjectName.toLowerCase()
    );
    setEditingTask(null);
    setTitle(proposal.title);
    if (matchedSub) setSubjectId(matchedSub.id);
    setTopic(proposal.topic);
    setDueDate(addDays(today, Math.max(0, Math.min(30, Math.round(proposal.dayOffset || 0)))));
    setPriority(
      proposal.priority === 'high' || proposal.priority === 'medium' || proposal.priority === 'low'
        ? proposal.priority
        : 'medium'
    );
    setPlannedMinutes(String(Math.max(15, Math.min(240, Math.round(proposal.recommendedMinutes || 45)))));
    setAiPlan((prev) =>
      prev ? { ...prev, tasks: prev.tasks.filter((_, i) => i !== index) } : null
    );
  };

  const acceptAllProposals = () => {
    if (!aiPlan) return;
    aiPlan.tasks.forEach((p) => {
      const matchedSub = subjects.find((s) => s.name.toLowerCase() === p.subjectName.toLowerCase());
      addPlannerTask({
        title: p.title,
        subjectId: matchedSub?.id || subjects[0]?.id || '',
        topic: p.topic,
        dueDate: addDays(today, Math.max(0, Math.min(30, Math.round(p.dayOffset || 0)))),
        priority:
          p.priority === 'high' || p.priority === 'medium' || p.priority === 'low' ? p.priority : 'medium',
        plannedMinutes: Math.max(15, Math.min(240, Math.round(p.recommendedMinutes || 45))),
        learningObjective: p.learningObjective,
        revisionRequirement: p.revisionRequirement,
        aiGenerated: true,
      });
    });
    pushToast('success', `Added ${aiPlan.tasks.length} AI study tasks to planner`);
    setAiPlan(null);
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter('today')}
          className={`ss-card rounded-2xl p-4 text-left transition-all ${
            statusFilter === 'today' ? 'ring-2 ring-[#3B82F6]/30' : ''
          }`}
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Today&apos;s Tasks</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {counts.todayCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('upcoming')}
          className={`ss-card rounded-2xl p-4 text-left transition-all ${
            statusFilter === 'upcoming' ? 'ring-2 ring-[#06B6D4]/30' : ''
          }`}
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Upcoming</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#06B6D4]">
            {counts.upcomingCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('overdue')}
          className={`ss-card rounded-2xl p-4 text-left transition-all ${
            statusFilter === 'overdue' ? 'ring-2 ring-[#EF4444]/30' : ''
          }`}
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Overdue</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#EF4444]">
            {counts.overdueCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('completed')}
          className={`ss-card rounded-2xl p-4 text-left transition-all ${
            statusFilter === 'completed' ? 'ring-2 ring-[#10B981]/30' : ''
          }`}
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#10B981]">
            {counts.completedCount}
          </p>
        </button>
      </div>

      {/* AI Time-Blocked Schedule Builder & Adaptive Rebalance */}
      <section className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <span>AI Schedule &amp; Goal Plan Builder</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Creates time-blocked sessions factoring in your school/tuition timings, homework, exams, and breaks. Validates conflicts before saving.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRequestRebalance}
              disabled={rebalanceLoading || !profile.aiEnabled || !aiStatus.configured}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              {rebalanceLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 text-[#EC4899]" />}
              <span>Adaptive Rebalance</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <select
            value={advHorizon}
            onChange={(e) => setAdvHorizon(e.target.value as 'daily' | 'weekly' | 'monthly' | 'goal')}
            aria-label="Schedule horizon"
            className="ss-input rounded-xl px-3 py-2 text-xs font-medium"
          >
            <option value="daily">Daily Time-Blocked</option>
            <option value="weekly">Weekly Roadmap</option>
            <option value="monthly">Monthly Focus Plan</option>
            <option value="goal">Long-Term Goal Plan</option>
          </select>
          <input
            type="text"
            value={advGoalTitle}
            onChange={(e) => setAdvGoalTitle(e.target.value)}
            placeholder="Optional goal (e.g., Ace Half-Yearly Physics)"
            className="ss-input rounded-xl px-3 py-2 text-xs sm:col-span-2"
          />
          <button
            type="button"
            onClick={handleGenerateAdvancedPlan}
            disabled={advLoading || !profile.aiEnabled || !aiStatus.configured}
            className="ss-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            {advLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
            <span>Build Schedule</span>
          </button>
        </div>

        {(advError || rebalanceError) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            {advError || rebalanceError}
          </div>
        )}

        {/* Adaptive Rebalance Confirmation Preview */}
        {rebalancePreview && (
          <div className="rounded-xl border border-pink-200 bg-pink-50/40 p-4 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold text-[var(--text-primary)]">Adaptive Rebalance Proposal (Confirmation Required)</p>
                <p className="mt-0.5 text-[var(--text-secondary)]">{rebalancePreview.summary}</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">{rebalancePreview.reasoning}</p>
              </div>
              <button
                type="button"
                onClick={() => setRebalancePreview(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Close rebalance preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {rebalancePreview.suggestedSessions.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-2">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">{s.subjectName}</span> · {s.topic}
                    <span className="ml-2 text-[11px] text-[var(--text-muted)]">
                      ({addDays(today, s.dayOffset)} · {s.startTime}–{s.endTime})
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#EC4899] font-semibold">{s.durationMinutes}m</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRebalancePreview(null)}
                className="ss-btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={applyRebalanceConfirmation}
                className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Apply Rebalance to Schedule</span>
              </button>
            </div>
          </div>
        )}

        {/* Advanced Schedule Preview + Deterministic Validation */}
        {advPlan && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">{advPlan.title}</h3>
                <p className="mt-0.5 text-[var(--text-secondary)]">{advPlan.summary}</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">{advPlan.reasoning}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdvPlan(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Discard plan preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {advValidation && !advValidation.valid && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Deterministic Schedule Check</span>
                </div>
                {advValidation.warnings.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}

            {advPlan.subjectAllocations.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {advPlan.subjectAllocations.map((a, idx) => {
                  const sub = subjects.find((s) => s.name.toLowerCase() === a.subjectName.toLowerCase());
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-white px-3 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub?.color || '#6366F1' }} />
                      {a.subjectName}: {a.plannedMinutes}m
                    </span>
                  );
                })}
              </div>
            )}

            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {mappedAdvSessions.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)] truncate">
                      {s.date} · {s.startTime}–{s.endTime} · {s.subjectName} — {s.topic}
                    </p>
                    {s.reason && <p className="text-[11px] text-[var(--text-muted)] truncate">{s.reason}</p>}
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#6366F1] font-semibold">
                    {s.durationMinutes}m
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdvPlan(null)}
                className="ss-btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyAdvancedPlanToSchedule}
                className="ss-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Plan &amp; Time Blocks</span>
              </button>
            </div>
          </div>
        )}

        {/* Saved Goal / Roadmap Plans */}
        {studyPlans.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
            <p className="text-xs font-semibold text-[var(--text-primary)]">Saved Study Plans ({studyPlans.length})</p>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {studyPlans.slice(0, 4).map((p) => (
                <div key={p.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] truncate">{p.title}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {p.horizon.toUpperCase()} · {p.startDate} to {p.endDate}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">{p.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteStudyPlan(p.id)}
                    aria-label={`Delete ${p.title}`}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* AI Personal Task Proposals (Classic) */}
      <section className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Bot className="h-4 w-4 text-[#3B82F6]" />
              <span>AI Quick Task Suggestions</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Generates discrete checklist tasks from your priorities, confidence trends, and overdue revisions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={aiTimeframe}
              onChange={(e) => setAiTimeframe(e.target.value as 'daily' | 'weekly' | 'monthly')}
              aria-label="AI plan horizon"
              className="ss-input rounded-xl px-2.5 py-1.5 text-xs"
            >
              <option value="daily">Daily Plan</option>
              <option value="weekly">Weekly Plan</option>
              <option value="monthly">Monthly Focus</option>
            </select>
            <button
              type="button"
              onClick={handleGenerateAIPlan}
              disabled={aiPlanLoading || !profile.aiEnabled || !aiStatus.configured}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              {aiPlanLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
              <span>{aiPlan ? 'Regenerate Tasks' : 'Suggest Tasks'}</span>
            </button>
          </div>
        </div>

        {!profile.aiEnabled && (
          <p className="text-xs text-[var(--text-muted)]">AI planner suggestions are disabled in Settings.</p>
        )}
        {profile.aiEnabled && !aiStatus.configured && (
          <p className="text-xs text-amber-700">AI Planner unavailable: {aiStatus.message}</p>
        )}
        {aiPlanError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            {aiPlanError}
          </div>
        )}

        {aiPlan && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-1">
              <p className="font-semibold text-[var(--text-primary)]">{aiPlan.summary}</p>
              <p className="text-[var(--text-secondary)]">{aiPlan.reasoning}</p>
              {aiPlan.dataUsed?.length > 0 && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Influenced by: {aiPlan.dataUsed.join(' · ')}
                </p>
              )}
              {aiPlan.missingInfo && (
                <p className="text-[11px] text-amber-700">Missing context: {aiPlan.missingInfo}</p>
              )}
            </div>

            {aiPlan.tasks.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Proposed Tasks ({aiPlan.tasks.length}) — Approve, Edit, or Reject
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAiPlan(null)}
                      className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs"
                    >
                      Dismiss All
                    </button>
                    <button
                      type="button"
                      onClick={acceptAllProposals}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1 text-xs font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Accept All</span>
                    </button>
                  </div>
                </div>

                {aiPlan.tasks.map((p, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {p.title} · {p.subjectName} ({p.recommendedMinutes}m · {p.priority})
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{p.learningObjective}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Why: {p.rationale}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => acceptProposedTask(p, idx)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => loadProposalIntoForm(p, idx)}
                        className="ss-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAiPlan((prev) =>
                            prev ? { ...prev, tasks: prev.tasks.filter((_, i) => i !== idx) } : null
                          )
                        }
                        aria-label="Reject task"
                        className="rounded-lg border border-[var(--border-hairline)] bg-white p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Daily Time-Blocked Sessions Timeline + Quick Block Form */}
      <section className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Daily Time-Blocked Schedule ({selectedDate})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Visualise and check off scheduled study blocks for the selected calendar date
            </p>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setSessionDate(e.target.value);
            }}
            className="ss-input rounded-xl px-3 py-1.5 text-xs"
          />
        </div>

        <form onSubmit={handleAddDailySession} className="grid grid-cols-1 gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="time"
            value={sessionStart}
            onChange={(e) => setSessionStart(e.target.value)}
            aria-label="Session start time"
            className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            type="time"
            value={sessionEnd}
            onChange={(e) => setSessionEnd(e.target.value)}
            aria-label="Session end time"
            className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
          />
          <select
            value={sessionSubjectId}
            onChange={(e) => setSessionSubjectId(e.target.value)}
            disabled={sessionIsBreak}
            className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={sessionTopic}
            onChange={(e) => setSessionTopic(e.target.value)}
            disabled={sessionIsBreak}
            placeholder="Topic / Chapter"
            className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
          />
          <select
            value={sessionType}
            onChange={(e) => setSessionType(e.target.value as PlannerSessionType)}
            className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
          >
            <option value="new_learning">New Learning</option>
            <option value="revision">Revision</option>
            <option value="homework">Homework</option>
            <option value="practice">Practice</option>
            <option value="exam_prep">Exam Prep</option>
          </select>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
              <input
                type="checkbox"
                checked={sessionIsBreak}
                onChange={(e) => setSessionIsBreak(e.target.checked)}
                className="accent-[#6366F1]"
              />
              Break
            </label>
            <button
              type="submit"
              className="ss-btn-primary flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
            >
              + Block
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {daySessions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-6 text-center text-xs text-[var(--text-muted)]">
              No time-blocked sessions for {selectedDate}. Add one above or use the AI Schedule Builder.
            </div>
          ) : (
            daySessions.map((s) => {
              const sub = subjects.find((item) => item.id === s.subjectId);
              const badge = SESSION_TYPE_LABELS[s.sessionType] || SESSION_TYPE_LABELS.new_learning;
              return (
                <div
                  key={s.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                    s.isBreak
                      ? 'border-dashed border-cyan-200 bg-cyan-50/30'
                      : 'border-[var(--border-hairline)] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleDailySessionComplete(s.id)}
                      aria-label={s.completed ? 'Mark session incomplete' : 'Mark session complete'}
                      className="text-[#6366F1]"
                    >
                      {s.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                    <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {s.startTime} – {s.endTime}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {!s.isBreak && (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: `${sub?.color || '#6366F1'}16`,
                              color: sub?.color || '#6366F1',
                            }}
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: sub?.color || '#6366F1' }} />
                            {s.subjectName}
                          </span>
                        )}
                        <span className={`text-xs font-semibold ${s.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                          {s.topic}
                        </span>
                        {!s.isBreak && (
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.badge}`}>
                            {badge.label}
                          </span>
                        )}
                      </div>
                      {s.reason && <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{s.reason}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[var(--text-muted)]">{s.durationMinutes}m</span>
                    <button
                      type="button"
                      onClick={() => deleteDailySession(s.id)}
                      aria-label="Delete session block"
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* View Switcher for Task Queue */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1">
          {(['daily', 'weekly', 'monthly'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                viewMode === mode
                  ? 'bg-white text-[#6366F1] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {mode} View
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1 overflow-x-auto">
          {(['all', 'today', 'upcoming', 'overdue', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-white text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create / Edit Task Form */}
        <form onSubmit={handleSaveTask} className="ss-card rounded-2xl p-5 lg:col-span-4 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {editingTask ? 'Edit Planned Task' : 'New Study Task'}
            </h2>
            {editingTask && (
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setTitle('');
                  setTopic('');
                }}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {formError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#EF4444]">
              {formError}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Task Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Exercise 4.3"
              className="ss-input w-full rounded-xl px-3 py-2 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic name"
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Time (Opt)</label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SubjectPriority)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Planned (mins)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={plannedMinutes}
                onChange={(e) => setPlannedMinutes(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="ss-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{editingTask ? 'Update Task' : 'Add to Planner'}</span>
          </button>
        </form>

        {/* Main View Area */}
        <div className="lg:col-span-8 space-y-4">
          {/* Real Upcoming Exam Countdown Strip */}
          {(() => {
            const upcomingExams = exams
              .filter((ex) => ex.date >= today)
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(0, 3);
            if (upcomingExams.length === 0) return null;
            return (
              <div className="ss-card rounded-2xl p-4">
                <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <CalendarIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  Upcoming Exam Countdown
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {upcomingExams.map((ex) => {
                    const daysLeft = Math.max(0, daysBetween(today, ex.date));
                    const urgencyPct = Math.max(10, Math.min(100, Math.round(((30 - Math.min(30, daysLeft)) / 30) * 100)));
                    return (
                      <div
                        key={ex.id}
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {ex.title}
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-[var(--accent-primary)] shrink-0">
                            {daysLeft === 0 ? 'Today' : `${daysLeft}d`}
                          </span>
                        </div>
                        <AnimatedProgressBar
                          percent={urgencyPct}
                          color={daysLeft <= 3 ? 'var(--color-error)' : daysLeft <= 7 ? 'var(--color-warning)' : 'var(--accent-primary)'}
                          heightClass="h-1.5"
                        />
                        <p className="text-[11px] font-mono text-[var(--text-muted)]">
                          {formatDateShort(ex.date)} · {ex.totalMarks} marks
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {viewMode === 'weekly' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
              {weekDates.map((d, idx) => {
                const dayTasks = plannerTasks.filter((t) => t.dueDate === d);
                const doneCount = dayTasks.filter((t) => t.completed).length;
                const pct = dayTasks.length > 0 ? Math.round((doneCount / dayTasks.length) * 100) : 0;
                return (
                  <motion.div
                    key={d}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: idx * 0.035, ease: AETHER_EASE }}
                    className={`ss-card rounded-xl p-3 flex flex-col gap-2 ${
                      d === today ? 'border-[var(--accent-border)]' : ''
                    }`}
                  >
                    <div className="border-b border-[var(--border-hairline)] pb-2">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {formatDateShort(d)}
                        {d === today && <span className="ml-1 text-[var(--accent-primary)]">· Today</span>}
                      </div>
                      {dayTasks.length > 0 && (
                        <div className="mt-1.5">
                          <AnimatedProgressBar percent={pct} heightClass="h-1" />
                        </div>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {dayTasks.length === 0 ? (
                        <p className="text-[11px] text-[var(--text-muted)]">No tasks</p>
                      ) : (
                        dayTasks.map((t) => {
                          const sub = subjects.find((s) => s.id === t.subjectId);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                if (!t.completed) playStudySound('taskComplete', profile.soundEffectsEnabled);
                                togglePlannerTask(t.id);
                              }}
                              className={`w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 text-left text-[11px] transition-all hover:border-[var(--border-strong)] ${
                                t.completed ? 'line-through opacity-55' : ''
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="h-2 w-2 rounded-full shrink-0"
                                  style={{ backgroundColor: sub?.color || 'var(--accent-primary)' }}
                                />
                                <span className="font-medium text-[var(--text-primary)] truncate">{t.title}</span>
                              </div>
                              <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">{t.plannedMinutes}m</div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {viewMode === 'monthly' && (
            <div className="ss-card rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Monthly Calendar ({selectedDate.slice(0, 7)})
                </span>
                <input
                  type="month"
                  value={selectedDate.slice(0, 7)}
                  onChange={(e) => setSelectedDate(`${e.target.value}-01`)}
                  className="ss-input rounded-lg px-2.5 py-1 text-xs"
                />
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--text-muted)] mb-1.5">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthDays.map((d, idx) => {
                  if (!d) return <div key={`blank-${idx}`} className="h-16 rounded-lg bg-transparent" />;
                  const dayCount = plannerTasks.filter((t) => t.dueDate === d).length;
                  const isToday = d === today;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d);
                        setDueDate(d);
                      }}
                      className={`flex h-16 flex-col justify-between rounded-xl border p-2 text-left text-xs ${
                        isToday
                          ? 'border-[#6366F1] bg-indigo-50/70'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-white'
                      }`}
                    >
                      <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                        {d.slice(8)}
                      </span>
                      {dayCount > 0 && (
                        <span className="font-mono text-[10px] font-semibold text-[#6366F1]">
                          {dayCount} task{dayCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Task List */}
          <div className="ss-card rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Task Queue ({filteredTasks.length})
              </h3>
            </div>

            <div className="mt-3 space-y-2">
              {filteredTasks.length === 0 ? (
                <EmptyStateIllustration
                  variant="calendar"
                  title="Your study schedule is open"
                  description="Add a task on the left or generate a plan to map your upcoming study blocks, homework, and exam revisions."
                />
              ) : (
                filteredTasks.map((task) => {
                  const sub = subjects.find((s) => s.id === task.subjectId);
                  const isOverdue = !task.completed && task.dueDate < today;
                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: AETHER_EASE }}
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-3 hover:border-[var(--border-strong)] transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (!task.completed) playStudySound('taskComplete', profile.soundEffectsEnabled);
                            togglePlannerTask(task.id);
                          }}
                          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                          className="mt-0.5 text-[var(--accent-primary)] transition-transform active:scale-90"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold ${
                              task.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"
                              style={{
                                backgroundColor: `${sub?.color || '#6366F1'}16`,
                                color: sub?.color || '#6366F1',
                              }}
                            >
                              {sub?.name || 'General'}
                            </span>
                            <span>{task.topic}</span>
                            <span>·</span>
                            <span className={isOverdue ? 'text-[#EF4444] font-semibold' : ''}>
                              <CalendarIcon className="inline h-3 w-3 mr-0.5" />
                              {task.dueDate}
                              {task.dueTime ? ` ${task.dueTime}` : ''}
                              {isOverdue ? ' (Overdue)' : ''}
                            </span>
                            <span>·</span>
                            <span className="font-mono">
                              <Clock className="inline h-3 w-3 mr-0.5" />
                              {task.plannedMinutes}m
                            </span>
                            <span>·</span>
                            <span className="capitalize">{task.priority} priority</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          aria-label={`Edit ${task.title}`}
                          className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-[#3B82F6]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePlannerTask(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
