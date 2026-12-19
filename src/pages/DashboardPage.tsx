import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  FilterX,
  Flame,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { StudentAvatar } from '../components/AvatarCreator';
import { CTA06 } from '@/components/ui/cta-06';
import RotatingEarth from '@/components/ui/wireframe-dotted-globe';
import {
  ActivityHeatmapSVG,
  ChartContainer,
  PremiumAreaChart,
  PremiumBarChart,
  PremiumDonutChart,
  PremiumProgressRing,
  SubjectRadarSVG,
} from '../components/charts/Charts';
import {
  buildConfidenceTrendSeries,
  buildDailyStudySeries,
  buildRevisionProgressSummary,
  buildSubjectDistributionSlices,
} from '../utils/chartData';
import {
  addDays,
  daysBetween,
  formatDateShort,
  formatHoursDecimal,
  formatMinutes,
  getLastNDays,
  getTodayStr,
} from '../utils/date';
import { useTranslation } from '../i18n/translations';
import { buildStudyIntelligenceReport } from '../utils/intelligenceEngine';
import { AnimatedNumber, AnimatedProgressBar } from '../components/MotionPrimitives';

const OBSIDIAN_MONOCHROME_DARK = ['#F5F5F3', '#D9DADD', '#BFC2C5', '#9A9DA3', '#787B82', '#5C5F66', '#45484F'];
const OBSIDIAN_MONOCHROME_LIGHT = ['#090909', '#222222', '#3F4146', '#5E6066', '#7A7D85', '#9A9DA3', '#BFC2C5'];

export const DashboardPage: React.FC = () => {
  const {
    hydrated,
    theme,
    themeColor,
    themePalette,
    profile,
    updateProfile,
    subjects,
    studyLogs,
    deleteStudyEntry,
    openAddEntryModal,
    openEditEntryModal,
    todayMinutes,
    monthlyMinutes,
    weeklyProgress,
    studyStreak,
    subjectStats,
    strongestSubject,
    weakestSubjects,
    activeAlerts,
    dismissAlert,
    balanceObservations,
    exams,
    dailyQuizAttempts,
    focusSessions,
    dsaProgress,
    revisions,
    homeworkItems,
    examPrepPlans,
    plannerTasks,
    addPlannerTask,
    globalSearch,
    setGlobalSearch,
    setActiveSection,
    hasSampleData,
    loadSampleDemoWeek,
    clearSampleDemoData,
    setOnboardingOpen,
    aiStatus,
    aiPerformanceAnalysis,
    aiPerformanceLoading,
    aiPerformanceError,
    runAIPerformanceAnalysis,
    pushToast,
  } = useStudy();
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [localSearch, setLocalSearch] = useState<string>('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(profile.weeklyGoalHours));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [dismissedAiRecs, setDismissedAiRecs] = useState<number[]>([]);
  const [acceptedAiRecs, setAcceptedAiRecs] = useState<number[]>([]);
  const [setupChecklistHidden, setSetupChecklistHidden] = useState(false);
  const [activityRangeDays, setActivityRangeDays] = useState<7 | 14 | 30>(7);
  const [activityChartMode, setActivityChartMode] = useState<'area' | 'bars'>('area');
  const [distributionScope, setDistributionScope] = useState<'allTime' | 'weekly'>('allTime');

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase();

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

  const totalMinutesAllTime = useMemo(
    () => studyLogs.reduce((acc, l) => acc + l.minutes, 0),
    [studyLogs]
  );

  const pendingHomework = useMemo(
    () =>
      homeworkItems
        .filter((h) => !h.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [homeworkItems]
  );

  const todayStr = getTodayStr();
  const yesterdayStr = addDays(todayStr, -1);

  const yesterdayMinutes = useMemo(
    () => studyLogs.filter((l) => l.date === yesterdayStr).reduce((acc, l) => acc + l.minutes, 0),
    [studyLogs, yesterdayStr]
  );

  const todayDeltaPct = useMemo(() => {
    if (yesterdayMinutes <= 0) return null;
    return Math.round(((todayMinutes - yesterdayMinutes) / yesterdayMinutes) * 100);
  }, [todayMinutes, yesterdayMinutes]);

  const prev7DaysMinutes = useMemo(() => {
    const prevSet = new Set(getLastNDays(7, addDays(todayStr, -7)));
    return studyLogs.filter((l) => prevSet.has(l.date)).reduce((acc, l) => acc + l.minutes, 0);
  }, [studyLogs, todayStr]);

  const weeklyDeltaPct = useMemo(() => {
    if (prev7DaysMinutes <= 0) return null;
    return Math.round(((weeklyProgress.completedMinutes - prev7DaysMinutes) / prev7DaysMinutes) * 100);
  }, [weeklyProgress.completedMinutes, prev7DaysMinutes]);

  const nextExamCountdown = useMemo(() => {
    const upcoming = examPrepPlans
      .map((ex) => ({ ex, days: daysBetween(todayStr, ex.examDate) }))
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0] || null;
  }, [examPrepPlans, todayStr]);

  const todayTasksPending = useMemo(
    () => plannerTasks.filter((task) => !task.completed && task.dueDate <= todayStr).length,
    [plannerTasks, todayStr]
  );

  // Theme-adaptive monochromatic Obsidian Glow chart palette
  const seriesPalette = useMemo(() => {
    if (themeColor !== 'mono') {
      return [
        themePalette.accentHex,
        `color-mix(in srgb, ${themePalette.accentHex} 82%, var(--text-primary))`,
        `color-mix(in srgb, ${themePalette.accentHex} 66%, var(--bg-elevated))`,
        `color-mix(in srgb, ${themePalette.accentHex} 52%, var(--bg-elevated))`,
      ];
    }
    return theme === 'light' ? OBSIDIAN_MONOCHROME_LIGHT : OBSIDIAN_MONOCHROME_DARK;
  }, [theme, themeColor, themePalette.accentHex]);

  // Chart datasets
  const last7Days = useMemo(() => getLastNDays(7, todayStr), [todayStr]);
  const weeklyBarData = useMemo(() => {
    return last7Days.map((d, idx) => {
      const mins = studyLogs.filter((l) => l.date === d).reduce((s, l) => s + l.minutes, 0);
      return {
        date: d,
        label: formatDateShort(d),
        value: mins,
        isToday: d === todayStr,
        color: d === todayStr ? 'var(--accent-primary)' : seriesPalette[(idx % (seriesPalette.length - 1)) + 1] || 'var(--accent-secondary)',
      };
    });
  }, [last7Days, studyLogs, todayStr, seriesPalette]);

  const weeklyMiniMax = useMemo(
    () => Math.max(...weeklyBarData.map((b) => b.value), 30),
    [weeklyBarData]
  );

  const monthlyWeekBars = useMemo(() => {
    const monthPrefix = todayStr.slice(0, 7);
    const buckets = [0, 0, 0, 0];
    studyLogs.forEach((l) => {
      if (!l.date.startsWith(monthPrefix)) return;
      const day = Number(l.date.slice(8, 10)) || 1;
      const idx = Math.min(3, Math.floor((day - 1) / 8));
      buckets[idx] += l.minutes;
    });
    return buckets.map((val, i) => ({
      label: `W${i + 1}`,
      value: val,
      tooltip: `Week ${i + 1}: ${formatMinutes(val)}`,
      color: i === 3 ? 'var(--accent-primary)' : seriesPalette[Math.min(i + 1, seriesPalette.length - 1)],
    }));
  }, [studyLogs, todayStr, seriesPalette]);

  const monthlyMiniMax = useMemo(
    () => Math.max(...monthlyWeekBars.map((b) => b.value), 30),
    [monthlyWeekBars]
  );

  const activeSubjectStats = useMemo(
    () => subjectStats.filter((st) => !st.subject.archived),
    [subjectStats]
  );

  const dailyStudySeries = useMemo(
    () => buildDailyStudySeries({ logs: studyLogs, days: activityRangeDays, todayStr }),
    [studyLogs, activityRangeDays, todayStr]
  );

  const dailyStudyBarData = useMemo(
    () =>
      dailyStudySeries.map((pt, idx) => ({
        id: pt.id,
        label: pt.label,
        subLabel: pt.fullLabel,
        value: pt.value,
        previousValue: pt.previousValue,
        comparisonText: pt.comparisonText,
        color: pt.id === todayStr ? 'var(--accent-primary)' : seriesPalette[(idx % (seriesPalette.length - 1)) + 1],
      })),
    [dailyStudySeries, todayStr, seriesPalette]
  );

  const dailyStudyMax = useMemo(
    () => Math.max(...dailyStudySeries.map((d) => d.value), 60),
    [dailyStudySeries]
  );

  const subjectDonutSlices = useMemo(
    () => buildSubjectDistributionSlices(subjectStats, distributionScope),
    [subjectStats, distributionScope]
  );

  const distributionTotalMinutes = useMemo(
    () => (distributionScope === 'weekly' ? weeklyProgress.completedMinutes : totalMinutesAllTime),
    [distributionScope, weeklyProgress.completedMinutes, totalMinutesAllTime]
  );

  const underAttendedSubjects = useMemo(() => {
    if (activeSubjectStats.length < 2) return [];
    const totalWeekly = activeSubjectStats.reduce((sum, s) => sum + s.weeklyMinutes, 0);
    if (totalWeekly === 0) return [];
    const equalShare = totalWeekly / activeSubjectStats.length;
    return activeSubjectStats
      .filter((s) => s.weeklyMinutes < equalShare * 0.45)
      .sort((a, b) => a.weeklyMinutes - b.weeklyMinutes);
  }, [activeSubjectStats]);

  const rankedSubjectPerformance = useMemo(() => {
    return [...activeSubjectStats].sort((a, b) => {
      const aConf = a.averageConfidence ?? -1;
      const bConf = b.averageConfidence ?? -1;
      if (Math.abs(bConf - aConf) > 0.01) return bConf - aConf;
      return b.totalMinutes - a.totalMinutes;
    });
  }, [activeSubjectStats]);

  const confidenceLinePoints = useMemo(
    () => buildConfidenceTrendSeries({ logs: studyLogs, limit: 14 }),
    [studyLogs]
  );

  const last28DaysHeatmap = useMemo(() => {
    return getLastNDays(28, todayStr).map((d) => ({
      date: d,
      minutes: studyLogs.filter((l) => l.date === d).reduce((s, l) => s + l.minutes, 0),
    }));
  }, [todayStr, studyLogs]);

  const last14Consistency = useMemo(() => {
    return getLastNDays(14, todayStr).map((d, i) => ({
      label: d.slice(8),
      subLabel: formatDateShort(d),
      value: studyLogs.filter((l) => l.date === d).length,
      color: d === todayStr ? 'var(--accent-primary)' : seriesPalette[i % 2 === 0 ? 1 : 2],
    }));
  }, [todayStr, studyLogs, seriesPalette]);

  const radarAxes = useMemo(() => {
    const maxMins = Math.max(...activeSubjectStats.map((a) => a.weeklyMinutes), 60);
    return activeSubjectStats.slice(0, 6).map((a) => ({
      label: a.subject.name,
      value: a.weeklyMinutes,
      max: maxMins,
    }));
  }, [activeSubjectStats]);

  const examComparisonBars = useMemo(() => {
    return exams
      .filter((e) => e.attempts.length > 0)
      .slice(0, 6)
      .map((e, idx) => {
        const latest = e.attempts[e.attempts.length - 1];
        const pct = latest.maxMarks > 0 ? Math.round((latest.totalMarksAwarded / latest.maxMarks) * 100) : 0;
        return {
          label: e.title.slice(0, 10),
          subLabel: e.title,
          value: pct,
          color: seriesPalette[idx % seriesPalette.length],
        };
      });
  }, [exams, seriesPalette]);

  const revisionSummary = useMemo(
    () => buildRevisionProgressSummary(revisions, todayStr),
    [revisions, todayStr]
  );

  const saveWeeklyGoal = () => {
    const parsed = Number(goalInput);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
      updateProfile({ weeklyGoalHours: parsed });
      setEditingGoal(false);
    }
  };

  const monthlyTargetHours = Math.max(4, profile.weeklyGoalHours * 4);
  const monthlyPercent = Math.min(100, Math.round((monthlyMinutes / (monthlyTargetHours * 60)) * 100));

  const completedExamsCount = useMemo(
    () => exams.reduce((acc, ex) => acc + ex.attempts.length, 0),
    [exams]
  );
  const solvedDsaCount = useMemo(
    () => dsaProgress.reduce((acc, mod) => acc + (mod.solvedExercises?.length || 0), 0),
    [dsaProgress]
  );
  const totalXp = useMemo(() => {
    const logXp = studyLogs.reduce((acc, l) => acc + Math.max(10, Math.round(l.minutes * 0.5)), 0);
    const focusXp = focusSessions.filter((f) => f.mode === 'focus').length * 25;
    const examXp = completedExamsCount * 60 + dailyQuizAttempts.length * 35;
    const dsaXp = solvedDsaCount * 30;
    return logXp + focusXp + examXp + dsaXp;
  }, [studyLogs, focusSessions, completedExamsCount, dailyQuizAttempts.length, solvedDsaCount]);
  const scholarLevel = Math.max(1, Math.floor(totalXp / 250) + 1);

  const hourNow = new Date().getHours();
  const timeGreeting =
    hourNow < 12
      ? t.header.greetings.morning
      : hourNow < 17
      ? t.header.greetings.afternoon
      : t.header.greetings.evening;
  const displayName = (profile.preferredName || profile.name || 'Student').trim();
  const focusSubjectLabel = profile.subjectToImprove || profile.mostDifficultSubject || profile.weakSubjects[0] || '';

  const dailyTargetMinutes = Math.max(30, Math.round((profile.dailyAvailableHours || 2) * 60));
  const todayGoalPct = Math.min(100, Math.round((todayMinutes / dailyTargetMinutes) * 100));

  const xpLevelProgressPct = Math.round(((totalXp % 250) / 250) * 100);

  const intelligenceReport = useMemo(
    () =>
      buildStudyIntelligenceReport({
        profile,
        subjects,
        studyLogs,
        revisions,
        plannerTasks,
        exams,
        focusSessions,
      }),
    [profile, subjects, studyLogs, revisions, plannerTasks, exams, focusSessions]
  );

  return (
    <div className="space-y-6 ss-enter">
      {/* 1. Primary Hero Card — Personalized Greeting + Integrated Weekly Goal Ring */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="ss-card relative overflow-hidden rounded-2xl p-6 sm:p-8"
      >
        {/* Subtle Academic Geometric Accent */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 280"
          className="pointer-events-none absolute -right-10 -top-8 h-[280px] w-[380px] opacity-[0.07] dark:opacity-[0.1]"
          fill="none"
        >
          <circle cx="290" cy="140" r="155" stroke="var(--accent-primary)" strokeWidth="1" />
          <circle cx="290" cy="140" r="110" stroke="var(--accent-primary)" strokeWidth="0.9" strokeDasharray="4 6" />
          <circle cx="290" cy="140" r="68" stroke="var(--accent-primary)" strokeWidth="0.8" />
        </svg>

        <div className="relative z-10 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center">
          {/* Identity & Actions */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-start sm:items-center gap-4 sm:gap-5 min-w-0">
              <button
                type="button"
                onClick={() => setActiveSection('profile')}
                title={t.dashboard.editProfile}
                className="shrink-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-0.5 transition-colors hover:border-[var(--accent-primary)]/40 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <StudentAvatar
                  config={profile.avatarConfig}
                  imageUrl={profile.avatarDataUrl}
                  name={displayName}
                  size={64}
                />
              </button>

              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="ss-eyebrow">{t.dashboard.heroEyebrow}</span>
                  <span aria-hidden="true" className="text-[var(--text-muted)] opacity-40">/</span>
                  <button
                    type="button"
                    onClick={() => setActiveSection('achievements')}
                    className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tabular-nums text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <span>
                      LVL {scholarLevel} · {totalXp} XP
                    </span>
                    <span className="hidden sm:inline-block h-1 w-14 overflow-hidden rounded-full bg-[var(--border-hairline)]">
                      <span
                        className="block h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500"
                        style={{ width: `${xpLevelProgressPct}%` }}
                      />
                    </span>
                  </button>
                </div>

                <h2 className="font-editorial text-[30px] sm:text-[40px] lg:text-[44px] font-normal tracking-[-0.03em] leading-[1.06] text-[var(--text-primary)]">
                  {timeGreeting}, <span className="italic">{displayName}</span>
                </h2>
              </div>
            </div>

            <p className="max-w-2xl text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              {profile.academicGoals ? profile.academicGoals : t.dashboard.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[var(--text-muted)]">
              <span className="font-medium text-[var(--text-secondary)]">
                {t.common.classLabel} {profile.studentClass} · {profile.board}
              </span>
              {profile.favouriteSubject && (
                <>
                  <span aria-hidden="true" className="opacity-40">·</span>
                  <span>
                    {t.dashboard.favouriteSubject}:{' '}
                    <span className="text-[var(--text-secondary)]">{profile.favouriteSubject}</span>
                  </span>
                </>
              )}
              {focusSubjectLabel && (
                <>
                  <span aria-hidden="true" className="opacity-40">·</span>
                  <span className="text-amber-700 dark:text-amber-300">
                    {t.dashboard.focusPriority}: {focusSubjectLabel}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="opacity-40">·</span>
              <span>
                {t.languageLabel}: {profile.language}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={openAddEntryModal}
                className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.header.logStudy}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('daily-quiz')}
                className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <span>{t.dashboard.dailyQuizCta}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('assistant')}
                className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
              >
                <Bot className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                <span>{t.dashboard.openAssistantCta}</span>
              </button>
            </div>
          </div>

          {/* Integrated Weekly Learning Goal Bezel */}
          <div className="lg:col-span-4">
            <div className="flex flex-col sm:flex-row lg:flex-col items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-5">
              <PremiumProgressRing
                percentage={weeklyProgress.percentage}
                size={120}
                strokeWidth={8}
                label={`${weeklyProgress.percentage}%`}
                subLabel="7-day goal"
              />
              <div className="w-full space-y-2 text-center sm:text-left lg:text-center">
                <div className="flex items-center justify-center sm:justify-between lg:justify-center gap-2">
                  <p className="ss-eyebrow">{t.dashboard.weeklyGoal}</p>
                  {!editingGoal && (
                    <button
                      type="button"
                      onClick={() => {
                        setGoalInput(String(profile.weeklyGoalHours));
                        setEditingGoal(true);
                      }}
                      className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] underline-offset-2 hover:underline"
                    >
                      Edit
                    </button>
                  )}
                </div>
                <p className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                  {weeklyProgress.completedHours.toFixed(1)}h / {weeklyProgress.targetHours.toFixed(1)}h
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {weeklyProgress.isGoalMet
                    ? t.dashboard.goalCompleted
                    : `${weeklyProgress.remainingHours.toFixed(1)}h remaining this rolling week`}
                </p>
                {editingGoal && (
                  <div className="flex items-center justify-center gap-1.5 pt-1">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={goalInput}
                      onChange={(e) => setGoalInput(e.target.value)}
                      aria-label="Weekly goal hours"
                      className="ss-input w-20 rounded-xl px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={saveWeeklyGoal}
                      className="ss-btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      {t.common.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingGoal(false)}
                      aria-label="Cancel editing goal"
                      className="ss-btn-secondary rounded-xl p-1.5"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Optional Non-Blocking Student Setup Checklist */}
      {!profile.onboardingCompleted && !setupChecklistHidden && (
        <section className="ss-card rounded-2xl border border-[var(--accent-primary)]/25 bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--accent-primary)]">Optional Setup</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--text-muted)]">Saved locally in your browser</span>
            </div>
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Personalize StudySprint when you’re ready
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Customize your class, board, language, avatar, or weekly study target anytime without interrupting your workflow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="ss-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              Quick Guided Setup
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('profile')}
              className="ss-btn-secondary rounded-xl px-3 py-2 text-xs font-semibold"
            >
              {t.nav.profile}
            </button>
            <button
              type="button"
              onClick={() => {
                updateProfile({ onboardingCompleted: true });
                setSetupChecklistHidden(true);
              }}
              className="rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Mark Complete
            </button>
          </div>
        </section>
      )}

      {/* Clear Sample Data Identification Bar (never mixes silently or overwrites real entries) */}
      {hasSampleData && (
        <section className="flex flex-col gap-3 rounded-2xl border border-amber-300/60 dark:border-amber-500/35 bg-amber-50/60 dark:bg-amber-950/25 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-2.5">
            <Info className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0" />
            <p className="text-[var(--text-secondary)]">
              <strong className="font-semibold text-[var(--text-primary)]">Sample Week Active:</strong>{' '}
              Demonstration entries are marked as <em>Sample</em>. Any real study sessions you log are saved separately and preserved.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAddEntryModal}
              className="ss-btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              {t.header.logStudy}
            </button>
            <button
              type="button"
              onClick={clearSampleDemoData}
              className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              Clear Sample Data
            </button>
          </div>
        </section>
      )}

      {/* Polished Empty State Panel when no sessions exist */}
      {studyLogs.length === 0 && (
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="ss-card rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start sm:items-center gap-4">
            <div className="hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <BookOpen className="h-6 w-6 stroke-[1.7]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-editorial text-xl sm:text-2xl font-medium text-[var(--text-primary)]">
                Ready to start your learning journey?
              </h2>
              <p className="max-w-xl text-sm text-[var(--text-secondary)]">
                Log your first study session to activate your study analytics and personalized insights.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openAddEntryModal}
              className="ss-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log First Study Entry</span>
            </button>
            <button
              type="button"
              onClick={loadSampleDemoWeek}
              className="ss-btn-secondary inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              Load Sample Week
            </button>
          </div>
        </motion.section>
      )}

      {/* 2. Study Overview Bento */}
      <section aria-label="Study statistics overview" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Anchor Feature Card (5 cols): Today's Study Time + 7-day Spark Bars */}
        <button
          type="button"
          onClick={openAddEntryModal}
          aria-label="Log today's study session"
          className="ss-card group lg:col-span-5 flex flex-col justify-between gap-6 rounded-2xl p-6 text-left transition-colors hover:border-[var(--accent-primary)]/40"
        >
          {!hydrated ? (
            <div className="h-44 w-full animate-pulse rounded-2xl bg-[var(--bg-secondary)]" />
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <Clock className="h-[18px] w-[18px]" />
                  </span>
                  <div>
                    <p className="ss-eyebrow">{t.dashboard.todayStudy}</p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      Daily target {profile.dailyAvailableHours}h
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
                  {todayDeltaPct === null
                    ? `${todayGoalPct}%`
                    : `${todayDeltaPct >= 0 ? '+' : ''}${todayDeltaPct}%`}
                  <ArrowUpRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[40px] sm:text-[46px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-[var(--text-primary)]">
                    <AnimatedNumber value={todayMinutes} formatter={(v) => formatMinutes(Math.round(v))} />
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {yesterdayMinutes > 0
                      ? `vs ${formatMinutes(yesterdayMinutes)} yesterday`
                      : 'logged today'}
                  </span>
                </div>
                <AnimatedProgressBar percent={todayGoalPct} heightClass="h-1.5" />
              </div>

              {/* 7-day bar sparkline */}
              <div className="flex h-20 items-end justify-between gap-2 pt-2">
                {weeklyBarData.map((bar, idx) => {
                  const pct = bar.value > 0 ? Math.max(12, Math.round((bar.value / weeklyMiniMax) * 100)) : 5;
                  return (
                    <div
                      key={bar.date}
                      title={`${bar.label}: ${formatMinutes(bar.value)}`}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <div className="flex h-14 w-full items-end">
                        <motion.div
                          initial={prefersReducedMotion ? false : { scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.45,
                            delay: prefersReducedMotion ? 0 : idx * 0.04,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="w-full origin-bottom rounded-t-md"
                          style={{
                            height: `${pct}%`,
                            backgroundColor: bar.isToday
                              ? 'var(--accent-primary)'
                              : bar.value > 0
                              ? 'var(--accent-soft)'
                              : 'var(--border-hairline)',
                            border: bar.value > 0 && !bar.isToday ? '1px solid var(--border-hairline)' : undefined,
                          }}
                        />
                      </div>
                      <span
                        className={`font-mono text-[9.5px] ${
                          bar.isToday ? 'font-bold text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {bar.label.split(' ')[1] || bar.label.slice(0, 3)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </button>

        {/* Center Stack (4 cols): Weekly Hours + Monthly Pace */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <button
            type="button"
            onClick={() => setActiveSection('history')}
            aria-label="View weekly study history"
            className="ss-card group flex flex-col justify-between gap-4 rounded-2xl p-5 text-left transition-colors hover:border-[var(--accent-primary)]/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <BarChart3 className="h-4 w-4" />
                </span>
                <div>
                  <p className="ss-eyebrow">{t.common.thisWeek}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {weeklyProgress.weeklyLogs.length} session{weeklyProgress.weeklyLogs.length === 1 ? '' : 's'} · 7d
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
                {weeklyDeltaPct !== null ? `${weeklyDeltaPct >= 0 ? '+' : ''}${weeklyDeltaPct}%` : '7-day'}
              </span>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-3xl font-semibold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
                  <AnimatedNumber value={weeklyProgress.completedHours} decimals={1} />
                  <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">hrs</span>
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Target {weeklyProgress.targetHours.toFixed(1)}h · {weeklyProgress.percentage}% met
                </p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)]" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('analytics')}
            aria-label="Open monthly analytics"
            className="ss-card group flex flex-col justify-between gap-4 rounded-2xl p-5 text-left transition-colors hover:border-[var(--accent-primary)]/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <div>
                  <p className="ss-eyebrow">{t.common.thisMonth}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {monthlyPercent}% of {monthlyTargetHours}h pace
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
                {monthlyPercent}%
              </span>
            </div>

            <div className="flex items-end justify-between gap-4">
              <p className="font-mono text-3xl font-semibold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
                {formatHoursDecimal(monthlyMinutes)}
                <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">hrs</span>
              </p>
              <div className="flex h-9 items-end gap-1.5">
                {monthlyWeekBars.map((w) => {
                  const pct = w.value > 0 ? Math.max(18, Math.round((w.value / monthlyMiniMax) * 100)) : 12;
                  return (
                    <div key={w.label} title={w.tooltip} className="flex flex-col items-center gap-0.5">
                      <div
                        className="w-3 rounded-t-sm transition-all"
                        style={{
                          height: `${Math.round((pct / 100) * 28)}px`,
                          backgroundColor: w.value > 0 ? 'var(--accent-primary)' : 'var(--border-hairline)',
                          opacity: w.value > 0 ? 0.85 : 1,
                        }}
                      />
                      <span className="font-mono text-[8.5px] text-[var(--text-muted)]">{w.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </button>
        </div>

        {/* Right Stack (3 cols): Strongest Subject + Needs Support */}
        <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <button
            type="button"
            onClick={() => setActiveSection('subjects')}
            aria-label="Inspect strongest subject"
            className="ss-card group flex flex-col justify-between gap-3 rounded-2xl p-5 text-left transition-colors hover:border-[var(--accent-primary)]/40"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="ss-eyebrow">Strongest</span>
              <Award className="h-4 w-4 text-[var(--color-success)]" />
            </div>
            {strongestSubject ? (
              <div className="space-y-1.5">
                <p className="font-editorial text-[22px] font-medium leading-tight text-[var(--text-primary)] truncate">
                  {strongestSubject.subject.name}
                </p>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                  <span>{formatMinutes(strongestSubject.totalMinutes)} logged</span>
                  <span className="font-semibold text-[var(--color-success)]">
                    {strongestSubject.averageConfidence}/5
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Log sessions with confidence ratings to rank your top subject.
              </p>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('subjects')}
            aria-label="Review subjects needing focus"
            className="ss-card group flex flex-col justify-between gap-3 rounded-2xl p-5 text-left transition-colors hover:border-[var(--accent-primary)]/40"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="ss-eyebrow">{t.dashboard.weakestSubject}</span>
              <Target
                className={`h-4 w-4 ${
                  weakestSubjects.sufficientData
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[var(--text-muted)]'
                }`}
              />
            </div>
            {weakestSubjects.sufficientData ? (
              <div className="space-y-1.5">
                <p className="font-editorial text-[22px] font-medium leading-tight text-[var(--text-primary)] truncate">
                  {weakestSubjects.tiedSubjects[0]?.subject.name || '—'}
                </p>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                  <span>Needs support</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    {weakestSubjects.lowestConfidence}/5
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                {studyLogs.length === 0
                  ? 'Log sessions across 2+ subjects to spot gaps.'
                  : 'Need 2+ subjects logged to compare.'}
              </p>
            )}
          </button>
        </div>
      </section>

      {/* Horizon Quick Action Dock */}
      <section aria-label="Quick workspace panels" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveSection('history')}
          className="ss-card ss-card-interactive group flex items-center justify-between gap-3 rounded-2xl p-4 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Flame className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">{t.dashboard.studyStreak}</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)] truncate">
                {studyStreak} day{studyStreak === 1 ? '' : 's'} · {studyLogs.length} logs
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('homework')}
          className="ss-card ss-card-interactive group flex items-center justify-between gap-3 rounded-2xl p-4 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <ClipboardList className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Homework Queue</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)] truncate">
                {pendingHomework.length} pending
                {pendingHomework[0] ? ` · ${pendingHomework[0].subjectName}` : ''}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('exams')}
          className="ss-card ss-card-interactive group flex items-center justify-between gap-3 rounded-2xl p-4 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <CalendarClock className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Next Exam Preparation</p>
              <p className="truncate font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {nextExamCountdown
                  ? `${nextExamCountdown.ex.examName} (${nextExamCountdown.days}d)`
                  : 'No exam scheduled'}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('planner')}
          className="ss-card ss-card-interactive group flex items-center justify-between gap-3 rounded-2xl p-4 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">AI Study Planner</p>
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {todayTasksPending > 0 ? `${todayTasksPending} task(s) due today` : 'Build Schedule'}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]" />
        </button>
      </section>

      {/* Study Intelligence Engine Snapshot (Transparent Rule-Based Analysis) */}
      <section aria-label="Study intelligence insights" className="ss-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="min-w-0">
            <p className="ss-eyebrow">
              {aiStatus.configured && profile.aiEnabled
                ? 'Smart Analysis · Local Rules + AI Ready'
                : intelligenceReport.engineLabel}
            </p>
            <h2 className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
              Study Intelligence Snapshot
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {intelligenceReport.weeklyComparison.summary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('assistant')}
            className="ss-btn-secondary inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Bot className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>Open Assistant</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {intelligenceReport.suggestions.slice(0, 3).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.targetSection)}
              className="group rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-left transition-colors hover:border-[var(--accent-border)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-primary)]">
                  {item.category}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
              </div>
              <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                {item.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                {item.detail}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Weekly Study Activity & Subject Distribution Insights */}
      <section aria-label="Weekly study activity and distribution" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Study Activity + Range Insights */}
        <div className="ss-card rounded-2xl p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between gap-4 overflow-visible">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-editorial text-[20px] sm:text-[22px] font-medium leading-snug text-[var(--text-primary)]">
                Study Activity
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Daily study duration over the last {activityRangeDays} days
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5">
                {([7, 14, 30] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setActivityRangeDays(days)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      activityRangeDays === days
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {days}D
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5">
                {(['area', 'bars'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setActivityChartMode(mode)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                      activityChartMode === mode
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="w-full">
            {activityChartMode === 'area' ? (
              <PremiumAreaChart
                points={dailyStudySeries}
                min={0}
                max={dailyStudyMax}
                unit="m"
                color="var(--accent-primary)"
                emptyMessage={`Log study sessions to visualize your ${activityRangeDays}-day activity curve.`}
                ariaLabel={`${activityRangeDays}-day study activity area chart`}
              />
            ) : (
              <PremiumBarChart
                data={dailyStudyBarData}
                unit="m"
                emptyMessage={`Log study sessions to visualize your ${activityRangeDays}-day activity.`}
                ariaLabel={`${activityRangeDays}-day study activity bar chart`}
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 border-t border-[var(--border-hairline)] pt-3.5">
            {(() => {
              const totalWindowMins = dailyStudySeries.reduce((sum, pt) => sum + pt.value, 0);
              const activeDaysCount = dailyStudySeries.filter((pt) => pt.value > 0).length;
              const avgWindowMins = Math.round(totalWindowMins / Math.max(1, dailyStudySeries.length));
              const peakDayMins = Math.max(0, ...dailyStudySeries.map((pt) => pt.value));
              return (
                <>
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/70 px-3 py-2">
                    <p className="text-[10.5px] text-[var(--text-muted)]">{activityRangeDays}-Day Total</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatMinutes(totalWindowMins)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/70 px-3 py-2">
                    <p className="text-[10.5px] text-[var(--text-muted)]">Daily Avg · Active</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatMinutes(avgWindowMins)} · {activeDaysCount}d
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/70 px-3 py-2">
                    <p className="text-[10.5px] text-[var(--text-muted)]">Peak Day</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatMinutes(peakDayMins)}
                    </p>
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Subject Distribution */}
        <div className="ss-card rounded-2xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-[19px] sm:text-[21px] font-medium leading-snug text-[var(--text-primary)]">
                {t.dashboard.subjectDistribution}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Study time share across configured subjects
              </p>
            </div>
            <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5">
              {[
                { id: 'allTime', label: 'All-Time' },
                { id: 'weekly', label: '7 Days' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDistributionScope(opt.id as 'allTime' | 'weekly')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    distributionScope === opt.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <PremiumDonutChart
            slices={subjectDonutSlices}
            centerLabel={`${formatHoursDecimal(distributionTotalMinutes)}h`}
            centerSub={distributionScope === 'weekly' ? 'Last 7d' : 'All-time'}
            emptyMessage={
              distributionScope === 'weekly'
                ? 'No study sessions logged in the last 7 days.'
                : 'No subject distribution data yet.'
            }
          />

          {underAttendedSubjects.length > 0 && (
            <div className="rounded-2xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 p-3 text-xs">
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                Receiving less attention this week:
              </p>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                {underAttendedSubjects
                  .map((u) => `${u.subject.name} (${formatMinutes(u.weeklyMinutes)})`)
                  .join(' · ')}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4. Subject-Wise Progress */}
      <section className="ss-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-[19px] sm:text-[21px] font-medium leading-snug text-[var(--text-primary)]">
              Subject-Wise Progress
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Weekly pace, total study time, and mean confidence across your active subjects
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('subjects')}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>Manage Subjects</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {activeSubjectStats.map((st) => {
            const targetPerSubjectMins = Math.max(
              60,
              Math.round((profile.weeklyGoalHours * 60) / Math.max(1, activeSubjectStats.length))
            );
            const pct = Math.min(100, Math.round((st.weeklyMinutes / targetPerSubjectMins) * 100));
            return (
              <div
                key={st.subject.id}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3 transition-all hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: st.subject.color }}
                    />
                    <span className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                      {st.subject.name}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                    {pct}%
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: st.subject.color,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="tabular-nums">
                    {formatMinutes(st.weeklyMinutes)} week · {formatMinutes(st.totalMinutes)} total
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                    {st.averageConfidence !== null ? `${st.averageConfidence}/5 conf` : 'No logs'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Study Insights: Subject Performance + Smart Rule Alerts & Balance */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Subject Performance Ranking + Explanation */}
        <div className="ss-card rounded-2xl p-5 sm:p-6 lg:col-span-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial text-[19px] sm:text-[21px] font-medium leading-snug text-[var(--text-primary)]">
                Subject Performance & Rankings
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Confidence averages, total study hours, and strongest vs weakest comparison
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('analytics')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              {t.nav.analytics}
            </button>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {rankedSubjectPerformance.map((st, idx) => {
              const isStrongest = strongestSubject?.subject.id === st.subject.id;
              const isWeakest =
                weakestSubjects.sufficientData &&
                weakestSubjects.tiedSubjects.some((w) => w.subject.id === st.subject.id);
              return (
                <div
                  key={st.subject.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs transition-colors hover:bg-[var(--bg-elevated)]/50 px-1.5 rounded-lg"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--text-muted)] w-4">
                      {idx + 1}.
                    </span>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: st.subject.color }} />
                    <span className="truncate font-semibold text-[var(--text-primary)]">
                      {st.subject.name}
                    </span>
                    {isStrongest && (
                      <span className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                        · Strongest
                      </span>
                    )}
                    {isWeakest && !isStrongest && (
                      <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                        · Needs focus
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
                    <span className="text-[var(--text-secondary)]">{formatHoursDecimal(st.totalMinutes)}h</span>
                    <span className="w-10 text-right font-semibold text-[var(--text-primary)]">
                      {st.averageConfidence !== null ? `${st.averageConfidence}/5` : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
            <strong className="font-semibold text-[var(--text-secondary)]">How rankings are calculated:</strong>{' '}
            Subjects are ranked by mean self-rated confidence (1–5) from saved Study Logs and tie-broken by total study minutes. Identifying the weakest subject requires at least 2 active subjects with logged sessions.
          </div>
        </div>

        {/* Smart Rule-Based Alerts & Balance */}
        <div className="ss-card rounded-3xl p-5 sm:p-6 lg:col-span-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-[19px] sm:text-[21px] font-medium leading-snug text-[var(--text-primary)]">
                Smart Alerts & Study Balance
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Live checks across study gaps, overdue revisions, homework, and exam deadlines
              </p>
            </div>
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
              {activeAlerts.length} active
            </span>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {activeAlerts.length === 0 ? (
              <div className="flex h-28 items-center justify-center rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)]">
                No active alerts right now. Keep up your steady rhythm.
              </div>
            ) : (
              activeAlerts.map((alert) => {
                const icon =
                  alert.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#37D99A] mt-0.5" />
                  ) : alert.type === 'info' ? (
                    <Info className="h-4 w-4 shrink-0 text-[var(--text-secondary)] mt-0.5" />
                  ) : (
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        alert.type === 'danger' ? 'text-[#FF647C]' : 'text-[#F5B95C]'
                      }`}
                    />
                  );
                return (
                  <div
                    key={alert.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {icon}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)]">{alert.message}</p>
                          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{alert.ruleExplanation}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {alert.targetSection && (
                          <button
                            type="button"
                            onClick={() =>
                              alert.targetSection === 'dashboard'
                                ? openAddEntryModal()
                                : setActiveSection(alert.targetSection!)
                            }
                            className="ss-btn-secondary rounded-xl px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
                          >
                            {alert.actionLabel || 'Open'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => dismissAlert(alert.id)}
                          aria-label="Dismiss alert"
                          className="rounded-xl p-1 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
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

          {balanceObservations.length > 0 && (
            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
              {balanceObservations.slice(0, 2).map((obs, idx) => (
                <div key={idx} className="rounded-2xl bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs">
                  <p className="font-semibold text-[var(--text-primary)]">{obs.title}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{obs.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AI Academic Insights */}
      <section className="ss-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2.5 font-editorial text-[19px] sm:text-[21px] font-medium leading-snug text-[var(--text-primary)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)]">
                <Bot className="h-4 w-4" />
              </span>
              <span>{t.dashboard.aiRecommendations}</span>
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Analyzes your recorded sessions, confidence ratings, exams, and pending revisions while separating facts from AI interpretations.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('assistant')}
              className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              {t.dashboard.openAssistantCta}
            </button>
            <button
              type="button"
              onClick={runAIPerformanceAnalysis}
              disabled={aiPerformanceLoading || !profile.aiEnabled || !aiStatus.configured}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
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
          <p className="text-xs text-[#F5B95C]">AI insights unavailable: {aiStatus.message}</p>
        ) : aiPerformanceError ? (
          <div className="rounded-2xl border border-amber-300/60 dark:border-amber-500/35 bg-amber-50/40 dark:bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
            {aiPerformanceError}
          </div>
        ) : aiPerformanceAnalysis ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <p className="font-semibold text-[var(--text-primary)]">Recorded Factual Data</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                  {aiPerformanceAnalysis.recordedFacts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-[var(--border-luminous)] bg-[var(--accent-soft)] p-4">
                <p className="font-semibold text-[var(--accent-primary)]">AI-Generated Interpretations</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                  {aiPerformanceAnalysis.aiInterpretations.map((interp, idx) => (
                    <li key={idx}>{interp}</li>
                  ))}
                </ul>
                {aiPerformanceAnalysis.neglectedSubjects.length > 0 && (
                  <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    Neglected subjects flagged: {aiPerformanceAnalysis.neglectedSubjects.join(', ')}
                  </p>
                )}
              </div>
            </div>

            {aiPerformanceAnalysis.nextStepRecommendations.length > 0 && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {aiPerformanceAnalysis.nextStepRecommendations.map((rec, idx) => {
                  if (dismissedAiRecs.includes(idx)) return null;
                  const isAccepted = acceptedAiRecs.includes(idx);
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-[var(--text-primary)]">{rec.recommendation}</p>
                        <button
                          type="button"
                          onClick={() => setDismissedAiRecs((p) => [...p, idx])}
                          aria-label="Dismiss recommendation"
                          className="rounded-xl p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-[var(--text-secondary)]">{rec.why}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Data basis: {rec.dataBasis}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <p className="text-[11px] font-semibold text-[var(--accent-primary)]">
                          Next step: {rec.nextAction}
                        </p>
                        <button
                          type="button"
                          disabled={isAccepted}
                          onClick={() => {
                            const fallbackSub = subjects[0];
                            addPlannerTask({
                              title: rec.nextAction || rec.recommendation,
                              subjectId: fallbackSub?.id || '',
                              topic: rec.recommendation.slice(0, 60),
                              dueDate: todayStr,
                              priority: 'high',
                              plannedMinutes: 45,
                            });
                            setAcceptedAiRecs((p) => [...p, idx]);
                            pushToast('success', 'Added AI recommendation to Study Planner');
                          }}
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${
                            isAccepted ? 'bg-emerald-500/15 text-[#37D99A]' : 'ss-btn-primary'
                          }`}
                        >
                          {isAccepted ? 'Scheduled ✓' : 'Accept → Planner'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-muted)]">
            Click &ldquo;Analyze My Progress with AI&rdquo; to generate personalized study recommendations backed by your real study logs.
          </div>
        )}
      </section>

      {/* Saved Study History Table */}
      <section id="study-history-section" className="ss-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-[19px] sm:text-[21px] font-medium leading-snug text-[var(--text-primary)]">
              {t.dashboard.recentSessions}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Newest entries first · Stored locally · {filteredLogs.length} of {studyLogs.length} shown
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveSection('history')}
              className="ss-btn-secondary rounded-xl px-3 py-2 text-xs font-medium"
            >
              {t.nav.history}
            </button>
            <button
              type="button"
              onClick={openAddEntryModal}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.header.logStudy}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={t.header.searchPlaceholder}
              aria-label="Search saved study history"
              className="ss-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="all">{t.notes.allSubjects}</option>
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
            className="ss-input rounded-xl px-3 py-2 text-xs"
          />

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                title="Clear all filters"
                className="ss-btn-secondary inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>{t.common.clear}</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          {filteredLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-10 px-4 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {studyLogs.length === 0
                  ? t.dashboard.noSessionsYet
                  : 'No study entries match your current filters'}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-medium"
                  >
                    {t.common.clear}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openAddEntryModal}
                    className="ss-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    {t.header.logStudy}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4 font-semibold">Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Subject</th>
                  <th className="py-2.5 pr-4 font-semibold">Topic</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Duration</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">{t.common.confidence}</th>
                  <th className="py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredLogs.slice(0, 12).map((entry) => {
                  const sub = subjects.find((s) => s.id === entry.subjectId);
                  return (
                    <tr key={entry.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                      <td className="py-3 pr-4 font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: sub?.color || 'var(--accent-primary)' }}
                          />
                          {entry.subjectName}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-[var(--text-primary)]">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{entry.topic}</span>
                          {entry.isSample && (
                            <span className="rounded-lg bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                              Sample
                            </span>
                          )}
                        </div>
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
                              className="rounded-xl bg-[#FF647C] px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              {t.common.delete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="ss-btn-secondary rounded-xl px-2.5 py-1 text-[11px]"
                            >
                              {t.common.cancel}
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditEntryModal(entry)}
                              aria-label={`Edit ${entry.topic}`}
                              className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              aria-label={`Delete ${entry.topic}`}
                              className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-red-500/15 hover:text-[#FF647C]"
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

      {/* Deep Visual Analytics Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartContainer
          title="Confidence Trend"
          subtitle="Daily mean confidence rating (1 to 5)"
          legend={
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" /> Avg Confidence
            </span>
          }
        >
          <PremiumAreaChart
            points={confidenceLinePoints}
            min={1}
            max={5}
            unit="/5"
            color="var(--accent-primary)"
            emptyMessage="Log study sessions with confidence ratings to view your trend."
            ariaLabel="Confidence trend area chart"
          />
        </ChartContainer>

        <ChartContainer
          title="28-Day Activity Heatmap"
          subtitle="Daily study volume over the past 4 weeks"
        >
          <ActivityHeatmapSVG days={last28DaysHeatmap} />
        </ChartContainer>

        <ChartContainer
          title="Subject Attention Radar (7 Days)"
          subtitle="Relative weekly attention across active subjects"
        >
          <SubjectRadarSVG axes={radarAxes} />
        </ChartContainer>

        <ChartContainer
          title="Study Consistency (14 Days)"
          subtitle="Sessions completed per day"
        >
          <PremiumBarChart
            data={last14Consistency}
            unit=" sess"
            emptyMessage="Log sessions to view 14-day consistency."
            ariaLabel="14-day study consistency bar chart"
          />
        </ChartContainer>

        <ChartContainer
          title="Academic Marks Comparison"
          subtitle="Percentage scores from submitted Test Center exams"
        >
          <PremiumBarChart
            data={examComparisonBars}
            unit="%"
            emptyMessage="Submit an exam in Test Center to compare marks."
            ariaLabel="Academic marks comparison bar chart"
          />
        </ChartContainer>

        <ChartContainer
          title="Revision Status Overview"
          subtitle="Spaced-repetition rounds and queue status"
          actions={
            revisionSummary.totalTopics > 0 ? (
              <span className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--text-primary)]">
                {revisionSummary.completionRatePct}% retained
              </span>
            ) : undefined
          }
        >
          <PremiumBarChart
            data={revisionSummary.bars}
            unit=""
            emptyMessage="Add revision topics in Revision Center to track retention."
            ariaLabel="Revision status overview bar chart"
          />
        </ChartContainer>

        <div className="lg:col-span-2">
          <ChartContainer
            title="Study Horizon Globe"
            subtitle="Interactive wireframe dotted Earth on your chart board · Drag to rotate, scroll to zoom"
            actions={
              <button
                type="button"
                onClick={() => setActiveSection('analytics')}
                className="ss-btn-secondary rounded-xl px-3 py-1 text-[11px] font-semibold"
              >
                Open Analytics
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <RotatingEarth
                  width={720}
                  height={360}
                  mode={theme}
                  accentColor={themePalette.accentHex}
                  surfaceColor={themePalette.canvasHex}
                />
              </div>
              <div className="lg:col-span-4 space-y-3">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="text-[11px] text-[var(--text-muted)]">All-Time Study Time</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                    {formatHoursDecimal(totalMinutesAllTime)}h
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="text-[11px] text-[var(--text-muted)]">Current Study Streak</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                    {studyStreak} day{studyStreak === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="text-[11px] text-[var(--text-muted)]">Weekly Goal Pace</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                    {weeklyProgress.percentage}% · {weeklyProgress.completedHours.toFixed(1)}h
                  </p>
                </div>
              </div>
            </div>
          </ChartContainer>
        </div>
      </section>

      {/* 6. Premium Neural CTA Section (NeuroNoise Shader) */}
      <CTA06
        theme={theme}
        onStartStudying={openAddEntryModal}
        onExploreAI={() => setActiveSection('assistant')}
      />
    </div>
  );
};
