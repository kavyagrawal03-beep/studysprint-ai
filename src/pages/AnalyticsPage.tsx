import React, { useMemo, useState } from 'react';
import { Award, Bot, Download, Loader2, Printer, RefreshCw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import RotatingEarth from '@/components/ui/wireframe-dotted-globe';
import { KnowledgeJourneyMap } from '../components/KnowledgeJourneyMap';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import {
  ChartContainer,
  PremiumAreaChart,
  PremiumBarChart,
  PremiumDonutChart,
  PremiumProgressRing,
} from '../components/charts/Charts';
import {
  buildCategoryBreakdownSlices,
  buildConfidenceTrendSeries,
  buildDailyStudySeries,
  buildRevisionProgressSummary,
  buildSubjectDistributionSlices,
  buildWeeklyComparisonBars,
} from '../utils/chartData';
import {
  addDays,
  formatHoursDecimal,
  formatMinutes,
  getLastNDays,
  getTodayStr,
} from '../utils/date';

import { useTranslation } from '../i18n/translations';

export const AnalyticsPage: React.FC = () => {
  const {
    theme,
    themePalette,
    profile,
    subjects,
    studyLogs,
    focusSessions,
    revisions,
    exams,
    dailyQuizAttempts,
    dsaProgress,
    plannerTasks,
    subjectStats,
    weeklyProgress,
    studyStreak,
    revisionStreak,
    balanceObservations,
    badges,
    exportStudyLogsCsv,
    exportBackupJson,
    aiStatus,
    aiPerformanceAnalysis,
    aiPerformanceLoading,
    aiPerformanceError,
    runAIPerformanceAnalysis,
    openAddEntryModal,
  } = useStudy();
  const { t } = useTranslation();

  const [tab, setTab] = useState<'overview' | 'marksheet' | 'activity'>('overview');
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(30);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [distScope, setDistScope] = useState<'allTime' | 'weekly'>('allTime');

  const today = getTodayStr();
  const last7Days = getLastNDays(7, today);
  const prev7Days = new Set(Array.from({ length: 7 }, (_, i) => addDays(today, -7 - i)));

  const currentWeekMins = weeklyProgress.completedMinutes;
  const previousWeekMins = useMemo(
    () => studyLogs.filter((l) => prev7Days.has(l.date)).reduce((a, b) => a + b.minutes, 0),
    [studyLogs, prev7Days]
  );

  const manualMins = useMemo(
    () => studyLogs.filter((l) => l.source === 'manual').reduce((a, b) => a + b.minutes, 0),
    [studyLogs]
  );
  const timerLoggedMins = useMemo(
    () => studyLogs.filter((l) => l.source === 'focus').reduce((a, b) => a + b.minutes, 0),
    [studyLogs]
  );
  const focusOnlyMins = useMemo(
    () => focusSessions.filter((f) => f.mode === 'focus').reduce((a, b) => a + b.durationMinutes, 0),
    [focusSessions]
  );

  const totalHoursAll = (manualMins + timerLoggedMins) / 60;
  const totalXp = useMemo(() => {
    const logXp = studyLogs.reduce((acc, l) => acc + Math.max(10, Math.round(l.minutes * 0.5)), 0);
    const focusXp = focusSessions.filter((f) => f.mode === 'focus' && Boolean(f.completedAt)).length * 25;
    const completedExams = exams.reduce((acc, ex) => acc + ex.attempts.length, 0);
    const examXp = completedExams * 60 + dailyQuizAttempts.length * 35;
    const solvedDsa = dsaProgress.reduce((acc, mod) => acc + (mod.solvedExercises?.length || 0), 0);
    return logXp + focusXp + examXp + solvedDsa * 30;
  }, [studyLogs, focusSessions, exams, dailyQuizAttempts.length, dsaProgress]);
  const studentLevel = Math.max(1, Math.floor(totalXp / 250) + 1);
  const xpProgressToNext = totalXp % 250;

  const trendPoints = useMemo(
    () => buildDailyStudySeries({ logs: studyLogs, days: rangeDays, todayStr: today, subjectId: subjectFilter }),
    [studyLogs, rangeDays, today, subjectFilter]
  );

  const trendMax = useMemo(
    () => Math.max(...trendPoints.map((d) => d.value), 60),
    [trendPoints]
  );

  const weeklyComparison = useMemo(
    () => buildWeeklyComparisonBars({ logs: studyLogs, todayStr: today, subjectId: subjectFilter }),
    [studyLogs, today, subjectFilter]
  );

  const subjectDonutSlices = useMemo(
    () => buildSubjectDistributionSlices(subjectStats, distScope),
    [subjectStats, distScope]
  );

  const categorySlices = useMemo(
    () => buildCategoryBreakdownSlices({ studyLogs, focusSessions, exams, dailyQuizAttempts }),
    [studyLogs, focusSessions, exams, dailyQuizAttempts]
  );

  const totalCategoryMins = useMemo(
    () => categorySlices.reduce((s, c) => s + c.value, 0),
    [categorySlices]
  );

  const confidenceTrend = useMemo(
    () => buildConfidenceTrendSeries({ logs: studyLogs, limit: 14, subjectId: subjectFilter }),
    [studyLogs, subjectFilter]
  );

  const revisionSummary = useMemo(
    () => buildRevisionProgressSummary(revisions, today),
    [revisions, today]
  );

  const distTotalHours = useMemo(
    () =>
      distScope === 'weekly'
        ? weeklyProgress.completedMinutes / 60
        : totalHoursAll,
    [distScope, weeklyProgress.completedMinutes, totalHoursAll]
  );

  const completedExams = exams.filter((e) => e.attempts.length > 0);
  const sundayMarksSummary = useMemo(() => {
    let totalAwarded = 0;
    let totalMax = 0;
    completedExams.forEach((e) => {
      const latest = e.attempts[e.attempts.length - 1];
      totalAwarded += latest.totalMarksAwarded;
      totalMax += latest.maxMarks;
    });
    const pct = totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : null;
    return { totalAwarded, totalMax, pct };
  }, [completedExams]);

  return (
    <div className="space-y-6 ss-enter">
      {/* Header & Tabs */}
      <div className="no-print ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)]">
          {[
            { id: 'overview', label: t.analytics.overviewTab },
            { id: 'marksheet', label: t.analytics.marksheetTab },
            { id: 'activity', label: t.analytics.achievementsTab },
          ].map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => setTab(tabItem.id as 'overview' | 'marksheet' | 'activity')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                tab === tabItem.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportStudyLogsCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={exportBackupJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.common.backupJson}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{t.common.printPdf}</span>
          </button>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="print-only-area space-y-6">
          {/* Interactive Learning Journey Map (always real data) */}
          <KnowledgeJourneyMap
            subjects={subjects}
            subjectStats={subjectStats}
            studyLogs={studyLogs}
            revisions={revisions}
            exams={exams}
            plannerTasks={plannerTasks}
            studyStreak={studyStreak}
            weeklyGoalPercent={weeklyProgress.percentage}
          />

          {studyLogs.length === 0 && (
            <EmptyStateIllustration
              variant="analytics"
              title="How your analytics come alive"
              description="As soon as you log study sessions or complete Focus sprints, StudySprint plots your daily rhythm, subject balance, confidence growth, and weekly comparisons automatically — all computed locally from your real records."
              actionLabel="Log Your First Session"
              onAction={openAddEntryModal}
              className="no-print"
            />
          )}

          {/* Interactive Analytics Filter Strip */}
          <div className="no-print ss-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Window:</span>
              <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5">
                {([7, 14, 30] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setRangeDays(days)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      rangeDays === days
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {days}D
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="analytics-subject-filter" className="text-xs font-semibold text-[var(--text-muted)]">
                Subject:
              </label>
              <select
                id="analytics-subject-filter"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="ss-input rounded-xl px-3 py-1.5 text-xs font-medium"
              >
                <option value="all">All Subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartContainer
              title={rangeDays === 30 ? t.analytics.trend30Day : `${rangeDays}-Day Study Trend`}
              subtitle={`Daily tracked minutes over the last ${rangeDays} calendar days`}
            >
              <PremiumAreaChart
                points={trendPoints}
                min={0}
                max={trendMax}
                unit="m"
                color="#8B7CFF"
                emptyMessage="Log study sessions to visualize your study trend."
                ariaLabel={`${rangeDays}-day study trend area chart`}
              />
            </ChartContainer>

            <ChartContainer
              title={t.analytics.subjectDistribution}
              subtitle={distScope === 'weekly' ? 'Rolling 7-day minutes per subject' : 'All-time logged minutes per subject'}
              actions={
                <div className="no-print flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5">
                  {[
                    { id: 'allTime', label: 'All-Time' },
                    { id: 'weekly', label: '7D' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDistScope(opt.id as 'allTime' | 'weekly')}
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                        distScope === opt.id
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              }
            >
              <PremiumDonutChart
                slices={subjectDonutSlices}
                centerLabel={`${distTotalHours.toFixed(1)}h`}
                centerSub={distScope === 'weekly' ? '7 Days' : 'Total'}
                emptyMessage={
                  distScope === 'weekly'
                    ? 'No sessions logged in the last 7 days.'
                    : 'No subject distribution data yet.'
                }
              />
            </ChartContainer>

            <ChartContainer
              title="Week-over-Week Comparison"
              subtitle="Rolling 7-day study hours vs previous 7-day window"
              actions={
                weeklyComparison.deltaPct !== null ? (
                  <span
                    className={`rounded-xl px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums ${
                      weeklyComparison.deltaPct >= 0
                        ? 'bg-emerald-500/15 text-[#37D99A]'
                        : 'bg-amber-500/15 text-[#F5B95C]'
                    }`}
                  >
                    {weeklyComparison.deltaPct >= 0 ? '+' : ''}
                    {weeklyComparison.deltaPct}% WoW
                  </span>
                ) : undefined
              }
            >
              <PremiumBarChart
                data={weeklyComparison.bars}
                unit="h"
                emptyMessage="Log sessions in the last 14 days to compare week-over-week hours."
                ariaLabel="Week over week study comparison bar chart"
              />
            </ChartContainer>

            <ChartContainer
              title="Study Category Breakdown"
              subtitle="Allocation across core study, practice, focus sprints & exams"
            >
              <PremiumDonutChart
                slices={categorySlices}
                centerLabel={`${(totalCategoryMins / 60).toFixed(1)}h`}
                centerSub="Tracked"
                emptyMessage="Log study sessions, focus sprints, or exams to break down study modes."
              />
            </ChartContainer>

            <ChartContainer
              title="Confidence Trajectory"
              subtitle="Daily mean self-rated confidence (1 to 5)"
            >
              <PremiumAreaChart
                points={confidenceTrend}
                min={1}
                max={5}
                unit="/5"
                color="#42C8FF"
                emptyMessage="Log sessions with confidence scores to track your trajectory."
                ariaLabel="Confidence trajectory chart"
              />
            </ChartContainer>

            <ChartContainer
              title="Goal & Retention Progress"
              subtitle="7-day study target and spaced-repetition mastery"
            >
              <div className="flex flex-wrap items-center justify-around gap-6 py-3">
                <div className="flex flex-col items-center gap-2">
                  <PremiumProgressRing
                    percentage={weeklyProgress.percentage}
                    size={122}
                    label={`${weeklyProgress.percentage}%`}
                    subLabel="Weekly goal"
                  />
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {weeklyProgress.completedHours.toFixed(1)}h / {weeklyProgress.targetHours.toFixed(1)}h
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <PremiumProgressRing
                    percentage={revisionSummary.completionRatePct}
                    size={122}
                    label={`${revisionSummary.completionRatePct}%`}
                    subLabel="Retention"
                    colorStart="#10B981"
                    colorEnd="#42C8FF"
                  />
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {revisionSummary.masteredOrDoneRounds} rounds · {revisionSummary.overdue} overdue
                  </span>
                </div>
              </div>
            </ChartContainer>

            <div className="lg:col-span-2">
              <ChartContainer
                title="Interactive Study Globe"
                subtitle="Explore your learning footprint in monochrome wireframe · Drag to rotate, scroll to zoom"
                actions={
                  <span className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--text-primary)]">
                    {studyLogs.length} session{studyLogs.length === 1 ? '' : 's'} · {totalHoursAll.toFixed(1)}h
                  </span>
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
                      <p className="text-[11px] text-[var(--text-muted)]">Total Tracked Hours</p>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                        {totalHoursAll.toFixed(1)}h
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                      <p className="text-[11px] text-[var(--text-muted)]">Active Study Streak</p>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                        {studyStreak} day{studyStreak === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                      <p className="text-[11px] text-[var(--text-muted)]">Revision Streak &amp; Level</p>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                        {revisionStreak}d · Lv.{studentLevel}
                      </p>
                    </div>
                  </div>
                </div>
              </ChartContainer>
            </div>
          </div>

          {/* Subject Performance Table */}
          <div className="ss-card rounded-2xl p-5 overflow-x-auto">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] mb-3">
              {t.analytics.growthReport}
            </h3>
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Subject</th>
                  <th className="py-2 pr-4 font-medium text-right">Weekly</th>
                  <th className="py-2 pr-4 font-medium text-right">All-Time</th>
                  <th className="py-2 pr-4 font-medium text-right">Sessions</th>
                  <th className="py-2 pr-4 font-medium text-right">Avg Confidence</th>
                  <th className="py-2 font-medium text-right">Latest Exam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {subjectStats.map((st) => (
                  <tr key={st.subject.id}>
                    <td className="py-3 pr-4 font-medium text-[var(--text-primary)]">{st.subject.name}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums">
                      {formatMinutes(st.weeklyMinutes)}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums">
                      {formatMinutes(st.totalMinutes)}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums">{st.totalSessions}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums">
                      {st.averageConfidence !== null ? `${st.averageConfidence}/5` : '—'}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums">
                      {st.examAveragePercent !== null ? `${st.examAveragePercent}%` : 'No exam'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Study Balance Analyser */}
          <div className="ss-card rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              {t.analytics.studyBalance}
            </h3>
            {balanceObservations.map((o, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs"
              >
                <p className="font-semibold text-[var(--text-primary)]">{o.title}</p>
                <p className="mt-1 text-[var(--text-secondary)]">{o.detail}</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">Rule basis: {o.basis}</p>
              </div>
            ))}
          </div>

          {/* AI Performance Analysis */}
          <div className="no-print ss-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
                  <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>{t.analytics.aiAnalyserTitle}</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Distinguishes recorded quantitative facts from AI-generated interpretations. Confidence ratings alone do not prove academic mastery.
                </p>
              </div>
              <button
                type="button"
                onClick={runAIPerformanceAnalysis}
                disabled={aiPerformanceLoading || !profile.aiEnabled || !aiStatus.configured}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-50"
              >
                {aiPerformanceLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{aiPerformanceAnalysis ? t.analytics.refreshAiAnalysis : t.analytics.runAiAnalysis}</span>
              </button>
            </div>

            {aiPerformanceError && (
              <p className="text-xs text-amber-500">{aiPerformanceError}</p>
            )}

            {aiPerformanceAnalysis && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="font-semibold text-[var(--text-primary)]">Recorded Facts</p>
                  <ul className="mt-1.5 list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
                    {aiPerformanceAnalysis.recordedFacts.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="font-semibold text-[var(--accent-secondary)]">AI Interpretations</p>
                  <ul className="mt-1.5 list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
                    {aiPerformanceAnalysis.aiInterpretations.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUNDAY MARKSHEET TAB */}
      {tab === 'marksheet' && (
        <div className="print-only-area ss-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
            <div>
              <p className="text-xs font-semibold text-[var(--accent-secondary)]">
                StudySprint · Sunday Academic Report
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
                {profile.name} — Class {profile.studentClass} ({profile.board})
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Reporting Window: {last7Days[0]} to {last7Days[6]} · Generated from verified local records
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-right">
              <p className="text-[11px] text-[var(--text-muted)]">Cumulative Exam Score</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {sundayMarksSummary.pct !== null ? `${sundayMarksSummary.pct}%` : 'No Exams Yet'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
              <p className="text-xs text-[var(--text-muted)]">This Week Study</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                {formatHoursDecimal(currentWeekMins)}h
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
              <p className="text-xs text-[var(--text-muted)]">Previous Week</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                {formatHoursDecimal(previousWeekMins)}h
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
              <p className="text-xs text-[var(--text-muted)]">Revisions Completed</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                {revisions.reduce((s, r) => s + r.history.length, 0)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
              <p className="text-xs text-[var(--text-muted)]">Week-over-Week Change</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                {currentWeekMins - previousWeekMins >= 0 ? '+' : ''}
                {formatMinutes(currentWeekMins - previousWeekMins)}
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)] mb-3">
              Subject-Wise Marksheet & Weekly Preparation
            </h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Subject</th>
                  <th className="py-2 pr-4 font-medium text-right">Weekly Study</th>
                  <th className="py-2 pr-4 font-medium text-right">Confidence</th>
                  <th className="py-2 font-medium text-right">Exam Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {subjectStats.map((st) => (
                  <tr key={st.subject.id}>
                    <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)]">{st.subject.name}</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                      {formatMinutes(st.weeklyMinutes)}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                      {st.averageConfidence ? `${st.averageConfidence}/5` : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold">
                      {st.examAveragePercent !== null ? `${st.examAveragePercent}%` : 'No attempt'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {completedExams.length > 0 && (
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)] mb-2">
                Examination History
              </h3>
              <div className="space-y-2">
                {completedExams.map((ex) => {
                  const latest = ex.attempts[ex.attempts.length - 1];
                  return (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs"
                    >
                      <span>
                        {ex.date} · {ex.title}
                      </span>
                      <span className="font-mono font-bold">
                        {latest.totalMarksAwarded} / {latest.maxMarks}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ACTIVITY & BADGES TAB */}
      {tab === 'activity' && (
        <div className="space-y-6">
          <div className="ss-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {t.analytics.xpSystemTitle}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  StudySprint measures only sessions, focus sprints, quizzes, exams, and DSA exercises genuinely completed in this app.
                </p>
              </div>
              <span className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-[#37D99A]">
                {t.analytics.levelLabel} {studentLevel} · {totalXp} {t.analytics.xpLabel} ({xpProgressToNext}/250)
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
                <p className="text-xs text-[var(--text-muted)]">Manual Logged Time</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">{formatMinutes(manualMins)}</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
                <p className="text-xs text-[var(--text-muted)]">Timer-Recorded Study</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {formatMinutes(Math.max(timerLoggedMins, focusOnlyMins))}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
                <p className="text-xs text-[var(--text-muted)]">Planner Tasks Completed</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {plannerTasks.filter((t) => t.completed).length}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-hairline)]">
                <p className="text-xs text-[var(--text-muted)]">Current Level &amp; Streaks</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {t.analytics.levelLabel} {studentLevel} · {studyStreak}d / {revisionStreak}d
                </p>
              </div>
            </div>
          </div>

          <div className="ss-card rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] mb-4">
              {t.analytics.badgesTitle} ({badges.filter((b) => b.unlocked).length}/{badges.length} {t.analytics.unlockedLabel})
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-xl border p-4 ${
                    b.unlocked
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {b.title}
                    </span>
                    <Award className={`h-4 w-4 ${b.unlocked ? 'text-emerald-500' : 'text-[var(--text-muted)]'}`} />
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{b.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
                    {b.unlocked ? t.analytics.unlockedLabel : t.analytics.lockedLabel}: {b.progressText}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
