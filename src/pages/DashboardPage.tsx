import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Edit3,
  FilterX,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  ActivityHeatmapSVG,
  BarChartSVG,
  DonutChartSVG,
  LineTrendSVG,
  ProgressRingSVG,
  SubjectRadarSVG,
} from '../components/charts/Charts';
import {
  formatDateShort,
  formatHoursDecimal,
  formatMinutes,
  getLastNDays,
  getTodayStr,
} from '../utils/date';

export const DashboardPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    subjects,
    studyLogs,
    deleteStudyEntry,
    openAddEntryModal,
    openEditEntryModal,
    weeklyProgress,
    studyStreak,
    subjectStats,
    weakestSubjects,
    activeAlerts,
    dismissAlert,
    balanceObservations,
    exams,
    revisions,
    globalSearch,
    setGlobalSearch,
    setActiveSection,
    loadSampleDemoWeek,
    aiStatus,
    aiPerformanceAnalysis,
    aiPerformanceLoading,
    aiPerformanceError,
    runAIPerformanceAnalysis,
  } = useStudy();

  // F4 Filter & Search state
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [localSearch, setLocalSearch] = useState<string>('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(profile.weeklyGoalHours));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase();

  // F2: Sorted newest first (by date desc, then createdAt desc)
  const sortedLogs = useMemo(() => {
    return [...studyLogs].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });
  }, [studyLogs]);

  const filteredLogs = useMemo(() => {
    return sortedLogs.filter((entry) => {
      if (subjectFilter !== 'all' && entry.subjectId !== subjectFilter) return false;
      if (fromDate && entry.date < fromDate) return false;
      if (toDate && entry.date > toDate) return false;
      if (combinedSearch) {
        const hay = `${entry.subjectName} ${entry.topic} ${entry.notes || ''} ${entry.date}`.toLowerCase();
        if (!hay.includes(combinedSearch)) return false;
      }
      return true;
    });
  }, [sortedLogs, subjectFilter, fromDate, toDate, combinedSearch]);

  const hasActiveFilters = Boolean(subjectFilter !== 'all' || fromDate || toDate || combinedSearch);

  const clearFilters = () => {
    setSubjectFilter('all');
    setFromDate('');
    setToDate('');
    setLocalSearch('');
    setGlobalSearch('');
  };

  // KPI metrics (100% from real records)
  const totalMinutesAllTime = useMemo(
    () => studyLogs.reduce((acc, l) => acc + l.minutes, 0),
    [studyLogs]
  );
  const averageConfidence = useMemo(() => {
    if (studyLogs.length === 0) return null;
    return (studyLogs.reduce((acc, l) => acc + l.confidence, 0) / studyLogs.length).toFixed(1);
  }, [studyLogs]);
  const subjectsStudiedCount = useMemo(() => {
    const activeIds = new Set(subjects.filter((s) => !s.archived).map((s) => s.id));
    const studied = new Set(studyLogs.map((l) => l.subjectId).filter((id) => activeIds.has(id)));
    return studied.size;
  }, [subjects, studyLogs]);
  const activeSubjectsCount = subjects.filter((s) => !s.archived).length;

  // Chart datasets
  const todayStr = getTodayStr();
  const last7Days = useMemo(() => getLastNDays(7, todayStr), [todayStr]);
  const weeklyBarData = useMemo(() => {
    return last7Days.map((d) => {
      const mins = studyLogs.filter((l) => l.date === d).reduce((s, l) => s + l.minutes, 0);
      return {
        label: formatDateShort(d),
        value: mins,
        color: d === todayStr ? 'var(--accent-secondary)' : 'var(--accent-primary)',
      };
    });
  }, [last7Days, studyLogs, todayStr]);

  const subjectDonutSlices = useMemo(() => {
    return subjectStats
      .filter((s) => s.totalMinutes > 0)
      .map((s) => ({
        label: s.subject.name,
        value: s.totalMinutes,
        color: s.subject.color,
      }));
  }, [subjectStats]);

  const confidenceLinePoints = useMemo(() => {
    const byDate = new Map<string, { sum: number; count: number }>();
    studyLogs.forEach((l) => {
      const curr = byDate.get(l.date) || { sum: 0, count: 0 };
      byDate.set(l.date, { sum: curr.sum + l.confidence, count: curr.count + 1 });
    });
    return Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-12)
      .map(([date, v]) => ({
        label: formatDateShort(date),
        value: Number((v.sum / v.count).toFixed(1)),
      }));
  }, [studyLogs]);

  const last28DaysHeatmap = useMemo(() => {
    return getLastNDays(28, todayStr).map((d) => ({
      date: d,
      minutes: studyLogs.filter((l) => l.date === d).reduce((s, l) => s + l.minutes, 0),
    }));
  }, [todayStr, studyLogs]);

  const last14Consistency = useMemo(() => {
    return getLastNDays(14, todayStr).map((d) => ({
      label: d.slice(8),
      value: studyLogs.filter((l) => l.date === d).length,
      color: '#10b981',
    }));
  }, [todayStr, studyLogs]);

  const radarAxes = useMemo(() => {
    const active = subjectStats.filter((s) => !s.subject.archived);
    const maxMins = Math.max(...active.map((a) => a.weeklyMinutes), 60);
    return active.slice(0, 6).map((a) => ({
      label: a.subject.name,
      value: a.weeklyMinutes,
      max: maxMins,
    }));
  }, [subjectStats]);

  const examComparisonBars = useMemo(() => {
    return exams
      .filter((e) => e.attempts.length > 0)
      .slice(0, 6)
      .map((e) => {
        const latest = e.attempts[e.attempts.length - 1];
        const pct = latest.maxMarks > 0 ? Math.round((latest.totalMarksAwarded / latest.maxMarks) * 100) : 0;
        return {
          label: e.title.slice(0, 10),
          value: pct,
          color: '#06b6d4',
        };
      });
  }, [exams]);

  const revisionSummaryBars = useMemo(() => {
    const completed = revisions.reduce((a, r) => a + r.history.length, 0);
    const overdue = revisions.filter((r) => !r.completed && r.nextDueDate < todayStr).length;
    const dueToday = revisions.filter((r) => !r.completed && r.nextDueDate === todayStr).length;
    const upcoming = revisions.filter((r) => !r.completed && r.nextDueDate > todayStr).length;
    return [
      { label: 'Completed', value: completed, color: '#10b981' },
      { label: 'Due Today', value: dueToday, color: '#f59e0b' },
      { label: 'Overdue', value: overdue, color: '#ef4444' },
      { label: 'Upcoming', value: upcoming, color: '#6366f1' },
    ];
  }, [revisions, todayStr]);

  const saveWeeklyGoal = () => {
    const parsed = Number(goalInput);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
      updateProfile({ weeklyGoalHours: parsed });
      setEditingGoal(false);
    }
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Quick Action Banner when empty */}
      {studyLogs.length === 0 && (
        <div className="ss-card rounded-2xl p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Ready to track your first study session?
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Add a real study entry to activate your weekly goal ring, subject charts, and rule-based alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openAddEntryModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log First Study Entry</span>
            </button>
            <button
              type="button"
              onClick={loadSampleDemoWeek}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Load Sample Week
            </button>
          </div>
        </div>
      )}

      {/* 6 KPI Cards */}
      <section aria-label="Key academic metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Total Study Hours</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {formatHoursDecimal(totalMinutesAllTime)}h
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
            {formatMinutes(totalMinutesAllTime)} total
          </p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Sessions Completed</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {studyLogs.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {studyLogs.filter((l) => l.source === 'focus').length} from Focus Timer
          </p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Weekly Target</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {weeklyProgress.percentage}%
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
            {weeklyProgress.completedHours.toFixed(1)}h / {weeklyProgress.targetHours.toFixed(1)}h
          </p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Study Streak</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {studyStreak}d
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">Consecutive days</p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Subjects Studied</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {subjectsStudiedCount}/{activeSubjectsCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">Active subjects</p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Avg Confidence</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {averageConfidence ? `${averageConfidence}/5` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">Self-rated comfort</p>
        </div>
      </section>

      {/* F5 Weekly Goal + F6 Smart Alerts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* F5 Weekly Study Goal */}
        <div className="ss-card rounded-2xl p-5 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Weekly Study Goal
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Rolling 7-day window: today and previous 6 calendar days
                </p>
              </div>
              {!editingGoal ? (
                <button
                  type="button"
                  onClick={() => {
                    setGoalInput(String(profile.weeklyGoalHours));
                    setEditingGoal(true);
                  }}
                  className="rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Edit Goal
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    aria-label="Weekly goal hours"
                    className="ss-input w-16 rounded-md px-2 py-1 font-mono text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={saveWeeklyGoal}
                    className="rounded-md bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center gap-6">
              <ProgressRingSVG
                percentage={weeklyProgress.percentage}
                label={`${weeklyProgress.percentage}%`}
                subLabel="completed"
              />
              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Weekly Target</span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                    {weeklyProgress.targetHours.toFixed(1)} hrs
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Completed (7 days)</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-500">
                    {weeklyProgress.completedHours.toFixed(1)} hrs
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Remaining</span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                    {weeklyProgress.remainingHours.toFixed(1)} hrs
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${weeklyProgress.percentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* F6 Smart Alerts */}
        <div className="ss-card rounded-2xl p-5 lg:col-span-7 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Smart Rule-Based Alerts
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Live reminders computed from your study dates, goals, revisions, and subject balance
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {activeAlerts.length} active
            </span>
          </div>

          <div className="mt-4 flex-1 space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {activeAlerts.length === 0 ? (
              <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                No active alerts right now. Keep up your steady rhythm.
              </div>
            ) : (
              activeAlerts.map((alert) => {
                const icon =
                  alert.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                  ) : alert.type === 'info' ? (
                    <Info className="h-4 w-4 shrink-0 text-cyan-500 mt-0.5" />
                  ) : (
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        alert.type === 'danger' ? 'text-red-500' : 'text-amber-500'
                      }`}
                    />
                  );
                return (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {icon}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            {alert.message}
                          </p>
                          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            {alert.ruleExplanation}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {alert.targetSection && (
                          <button
                            type="button"
                            onClick={() =>
                              alert.targetSection === 'dashboard'
                                ? openAddEntryModal()
                                : setActiveSection(alert.targetSection!)
                            }
                            className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap"
                          >
                            {alert.actionLabel || 'Open'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => dismissAlert(alert.id)}
                          aria-label="Dismiss alert"
                          className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Weakest Subject & Study Balance Analyser */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="ss-card rounded-2xl p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Weakest Subject Analysis (By Confidence)
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Compares mean self-rated confidence across active subjects. Confidence does not equal proven exam mastery.
          </p>

          <div className="mt-4">
            {!weakestSubjects.sufficientData ? (
              <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-4 text-xs text-[var(--text-secondary)]">
                {weakestSubjects.reason}
              </div>
            ) : (
              <div className="space-y-2.5">
                {weakestSubjects.tiedSubjects.map((s) => (
                  <div
                    key={s.subject.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: s.subject.color }} />
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {s.subject.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {s.totalSessions} session(s) · Last studied{' '}
                          {s.lastStudiedDate ? formatDateShort(s.lastStudiedDate) : 'never'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-amber-500">
                      {s.averageConfidence}/5
                    </span>
                  </div>
                ))}
                {weakestSubjects.tiedSubjects.length > 1 && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Showing all {weakestSubjects.tiedSubjects.length} subjects tied at the lowest confidence average ({weakestSubjects.lowestConfidence}/5).
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="ss-card rounded-2xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Study Balance Analyser
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Transparent rule-based statistical observations across your active subjects
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('analytics')}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              Full Analytics
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {balanceObservations.map((obs, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">{obs.title}</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{obs.detail}</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">Basis: {obs.basis}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Study Insights & Next Steps */}
      <section className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>AI Study Insights & Next Steps</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Gemini AI analyzes your recorded sessions, confidence ratings, exams, and pending revisions while separating facts from AI interpretations.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('assistant')}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
            >
              Ask AI Assistant
            </button>
            <button
              type="button"
              onClick={runAIPerformanceAnalysis}
              disabled={aiPerformanceLoading || !profile.aiEnabled || !aiStatus.configured}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {aiPerformanceLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{aiPerformanceAnalysis ? 'Refresh AI Insights' : 'Analyze My Progress with AI'}</span>
            </button>
          </div>
        </div>

        {!profile.aiEnabled ? (
          <p className="text-xs text-[var(--text-muted)]">
            AI assistance is turned off in Settings. Core rule-based analytics remain active above.
          </p>
        ) : !aiStatus.configured ? (
          <p className="text-xs text-amber-500">
            AI insights unavailable: {aiStatus.message}
          </p>
        ) : aiPerformanceError ? (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
            {aiPerformanceError}
          </div>
        ) : aiPerformanceAnalysis ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <p className="font-semibold text-[var(--text-primary)]">Recorded Factual Data</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                  {aiPerformanceAnalysis.recordedFacts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <p className="font-semibold text-[var(--accent-secondary)]">AI-Generated Interpretations</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                  {aiPerformanceAnalysis.aiInterpretations.map((interp, idx) => (
                    <li key={idx}>{interp}</li>
                  ))}
                </ul>
                {aiPerformanceAnalysis.neglectedSubjects.length > 0 && (
                  <p className="mt-2 text-[11px] text-amber-500">
                    Neglected subjects flagged: {aiPerformanceAnalysis.neglectedSubjects.join(', ')}
                  </p>
                )}
              </div>
            </div>

            {aiPerformanceAnalysis.nextStepRecommendations.length > 0 && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {aiPerformanceAnalysis.nextStepRecommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-1"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">{rec.recommendation}</p>
                    <p className="text-[var(--text-secondary)]">{rec.why}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Data basis: {rec.dataBasis}</p>
                    <p className="text-[11px] font-medium text-[var(--accent-primary)]">
                      Next step: {rec.nextAction}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {aiPerformanceAnalysis.missingDataNotice && (
              <p className="text-[11px] text-[var(--text-muted)]">
                Missing info note: {aiPerformanceAnalysis.missingDataNotice}
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-4 text-xs text-[var(--text-muted)]">
            Click &ldquo;Analyze My Progress with AI&rdquo; to generate personalized study recommendations backed by your real study logs.
          </div>
        )}
      </section>

      {/* F2 + F3 + F4: Saved Study History with Filter, Search, Edit & Delete */}
      <section id="study-history-section" className="ss-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Saved Study History
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Newest entries first · Stored offline in IndexedDB · {filteredLogs.length} of {studyLogs.length} shown
            </p>
          </div>

          <button
            type="button"
            onClick={openAddEntryModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Entry</span>
          </button>
        </div>

        {/* F4 Search & Filter Bar */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search by topic, subject, or notes..."
              aria-label="Search saved study history"
              className="ss-input w-full rounded-lg py-2 pl-8 pr-3 text-xs"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="ss-input rounded-lg px-3 py-2 text-xs"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            title="From date"
            className="ss-input rounded-lg px-3 py-2 text-xs"
          />

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
              title="To date"
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                title="Clear all filters"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Table / Empty state */}
        <div className="mt-4 overflow-x-auto">
          {filteredLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] py-10 px-4 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {studyLogs.length === 0
                  ? 'No study sessions recorded yet'
                  : 'No study entries match your current filters'}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {studyLogs.length === 0
                  ? 'Log your first session to start tracking progress.'
                  : 'Try clearing filters or broadening your date range.'}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
                  >
                    Clear Filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openAddEntryModal}
                    className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add Study Entry
                  </button>
                )}
              </div>
            </div>
          ) : (
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Subject</th>
                  <th className="py-2.5 pr-4 font-medium">Topic</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Duration</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Confidence</th>
                  <th className="py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredLogs.map((entry) => {
                  const sub = subjects.find((s) => s.id === entry.subjectId);
                  return (
                    <tr key={entry.id} className="hover:bg-[var(--bg-elevated)]/60 transition-colors">
                      <td className="py-3 pr-4 font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: sub?.color || '#6366f1' }}
                          />
                          <span className="font-medium text-[var(--text-primary)]">{entry.subjectName}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-[var(--text-primary)]">
                        <div className="font-medium">{entry.topic}</div>
                        {entry.notes && (
                          <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{entry.notes}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums font-medium text-[var(--text-primary)] whitespace-nowrap">
                        {formatMinutes(entry.minutes)}
                        <span className="ml-1 text-[11px] text-[var(--text-muted)]">
                          · {entry.source === 'focus' ? 'timer' : 'manual'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums font-semibold text-[var(--text-primary)] whitespace-nowrap">
                        {entry.confidence}/5
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === entry.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteStudyEntry(entry.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditEntryModal(entry)}
                              aria-label={`Edit ${entry.topic}`}
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              aria-label={`Delete ${entry.topic}`}
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-red-500/15 hover:text-red-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Dashboard Visual Charts Suite */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Weekly Activity (Last 7 Days)
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Minutes studied per calendar day</p>
          <BarChartSVG data={weeklyBarData} unit="m" />
        </div>

        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Subject Distribution
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Cumulative study time share across subjects</p>
          <DonutChartSVG
            slices={subjectDonutSlices}
            centerLabel={`${formatHoursDecimal(totalMinutesAllTime)}h`}
            centerSub="All-time"
          />
        </div>

        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Confidence Trend
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Daily mean confidence rating (1 to 5)</p>
          <LineTrendSVG points={confidenceLinePoints} min={1} max={5} unit="/5" />
        </div>

        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            28-Day Activity Heatmap
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Daily study volume over the past 4 weeks</p>
          <ActivityHeatmapSVG days={last28DaysHeatmap} />
        </div>

        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Subject Attention Radar (7 Days)
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Relative weekly attention across active subjects</p>
          <SubjectRadarSVG axes={radarAxes} />
        </div>

        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Study Consistency (14 Days)
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Sessions completed per day</p>
          <BarChartSVG
            data={last14Consistency}
            unit=" sess"
            emptyMessage="Log sessions to view 14-day consistency."
          />
        </div>

        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Academic Marks Comparison
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Percentage scores from submitted Test Center exams</p>
          <BarChartSVG
            data={examComparisonBars}
            unit="%"
            emptyMessage="Submit an exam in Test Center to compare marks."
          />
        </div>

        <div className="ss-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Revision Status Overview
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Spaced-repetition rounds and queue status</p>
          <BarChartSVG
            data={revisionSummaryBars}
            unit=""
            emptyMessage="Add revision topics in Revision Center to track retention."
          />
        </div>
      </section>
    </div>
  );
};
