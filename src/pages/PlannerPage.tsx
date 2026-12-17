import React, { useMemo, useState } from 'react';
import {
  Bot,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { PlannerTask, SubjectPriority } from '../types/studysprint';
import { addDays, formatDateShort, getTodayStr, toLocalDateString } from '../utils/date';
import { AIPlannedTaskProposal, AIStudyPlanResponse, generateAIStudyPlan } from '../services/aiClient';

export const PlannerPage: React.FC = () => {
  const {
    profile,
    subjects,
    studyLogs,
    revisions,
    exams,
    subjectStats,
    plannerTasks,
    addPlannerTask,
    updatePlannerTask,
    togglePlannerTask,
    deletePlannerTask,
    aiStatus,
    pushToast,
  } = useStudy();

  const today = getTodayStr();
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [statusFilter, setStatusFilter] = useState<'all' | 'today' | 'upcoming' | 'completed' | 'overdue'>('all');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [topic, setTopic] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<SubjectPriority>('medium');
  const [plannedMinutes, setPlannedMinutes] = useState('45');
  const [formError, setFormError] = useState<string | null>(null);

  const [aiTimeframe, setAiTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [aiPlanLoading, setAiPlanLoading] = useState(false);
  const [aiPlanError, setAiPlanError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<AIStudyPlanResponse | null>(null);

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

  // Monthly calendar grid for selectedDate's month
  const monthDays = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const startOffset = (first.getDay() + 6) % 7; // Mon = 0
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
          studentClass: profile.studentClass,
          board: profile.board,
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
          className={`ss-card rounded-2xl p-4 text-left transition-colors ${
            statusFilter === 'today' ? 'border-[var(--accent-primary)]' : ''
          }`}
        >
          <p className="text-xs text-[var(--text-muted)]">Today</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {counts.todayCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('upcoming')}
          className={`ss-card rounded-2xl p-4 text-left transition-colors ${
            statusFilter === 'upcoming' ? 'border-[var(--accent-primary)]' : ''
          }`}
        >
          <p className="text-xs text-[var(--text-muted)]">Upcoming</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-500">
            {counts.upcomingCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('overdue')}
          className={`ss-card rounded-2xl p-4 text-left transition-colors ${
            statusFilter === 'overdue' ? 'border-[var(--accent-primary)]' : ''
          }`}
        >
          <p className="text-xs text-[var(--text-muted)]">Overdue</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-red-500">
            {counts.overdueCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('completed')}
          className={`ss-card rounded-2xl p-4 text-left transition-colors ${
            statusFilter === 'completed' ? 'border-[var(--accent-primary)]' : ''
          }`}
        >
          <p className="text-xs text-[var(--text-muted)]">Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-500">
            {counts.completedCount}
          </p>
        </button>
      </div>

      {/* AI Personal Study Planner */}
      <section className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>AI Personal Study Planner</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Generates adaptive task recommendations from your goals, subject priorities, confidence trends, and overdue revisions. Never overwrites your timetable.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={aiTimeframe}
              onChange={(e) => setAiTimeframe(e.target.value as 'daily' | 'weekly' | 'monthly')}
              aria-label="AI plan horizon"
              className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="daily">Daily Plan</option>
              <option value="weekly">Weekly Plan</option>
              <option value="monthly">Monthly Focus</option>
            </select>
            <button
              type="button"
              onClick={handleGenerateAIPlan}
              disabled={aiPlanLoading || !profile.aiEnabled || !aiStatus.configured}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {aiPlanLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
              <span>{aiPlan ? 'Regenerate AI Plan' : 'Generate AI Plan'}</span>
            </button>
          </div>
        </div>

        {!profile.aiEnabled && (
          <p className="text-xs text-[var(--text-muted)]">AI planner suggestions are disabled in Settings.</p>
        )}
        {profile.aiEnabled && !aiStatus.configured && (
          <p className="text-xs text-amber-500">AI Planner unavailable: {aiStatus.message}</p>
        )}
        {aiPlanError && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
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
                <p className="text-[11px] text-amber-500">Missing context: {aiPlan.missingInfo}</p>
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
                      className="rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                    >
                      Dismiss All
                    </button>
                    <button
                      type="button"
                      onClick={acceptAllProposals}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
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
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => loadProposalIntoForm(p, idx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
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
                        className="rounded-lg border border-[var(--border-hairline)] p-1 text-[var(--text-muted)] hover:text-red-500"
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

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)]">
          {(['daily', 'weekly', 'monthly'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                viewMode === mode
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {mode} View
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)] overflow-x-auto">
          {(['all', 'today', 'upcoming', 'overdue', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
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
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {formError}
            </p>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Task Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Exercise 4.3"
              className="ss-input w-full rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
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
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic name"
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Time (Opt)</label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SubjectPriority)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Planned (mins)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={plannedMinutes}
                onChange={(e) => setPlannedMinutes(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{editingTask ? 'Update Task' : 'Add to Planner'}</span>
          </button>
        </form>

        {/* Main View Area */}
        <div className="lg:col-span-8 space-y-4">
          {viewMode === 'weekly' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
              {weekDates.map((d) => {
                const dayTasks = plannerTasks.filter((t) => t.dueDate === d);
                return (
                  <div key={d} className="ss-card rounded-xl p-3">
                    <div className="border-b border-[var(--border-hairline)] pb-2 text-xs font-semibold text-[var(--text-primary)]">
                      {formatDateShort(d)}
                      {d === today && <span className="ml-1 text-[var(--accent-secondary)]">· Today</span>}
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {dayTasks.length === 0 ? (
                        <p className="text-[11px] text-[var(--text-muted)]">No tasks</p>
                      ) : (
                        dayTasks.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => togglePlannerTask(t.id)}
                            className={`w-full rounded-lg bg-[var(--bg-elevated)] p-2 text-left text-[11px] ${
                              t.completed ? 'line-through opacity-60' : ''
                            }`}
                          >
                            <div className="font-medium text-[var(--text-primary)] truncate">{t.title}</div>
                            <div className="text-[10px] text-[var(--text-muted)]">{t.plannedMinutes}m</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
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
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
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
                      className={`flex h-16 flex-col justify-between rounded-lg border p-2 text-left text-xs ${
                        isToday
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                        {d.slice(8)}
                      </span>
                      {dayCount > 0 && (
                        <span className="font-mono text-[10px] text-[var(--accent-secondary)]">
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
                <div className="rounded-xl border border-dashed border-[var(--border-hairline)] py-8 text-center text-xs text-[var(--text-muted)]">
                  No tasks in this filter. Add a study task on the left to schedule your work.
                </div>
              ) : (
                filteredTasks.map((task) => {
                  const sub = subjects.find((s) => s.id === task.subjectId);
                  const isOverdue = !task.completed && task.dueDate < today;
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => togglePlannerTask(task.id)}
                          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                          className="mt-0.5 text-[var(--accent-primary)]"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              task.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                            <span>{sub?.name || 'General'}</span>
                            <span>·</span>
                            <span>{task.topic}</span>
                            <span>·</span>
                            <span className={isOverdue ? 'text-red-500 font-semibold' : ''}>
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
                          className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePlannerTask(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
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
