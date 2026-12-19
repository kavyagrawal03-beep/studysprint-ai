import {
  DailyQuizAttempt,
  ExamRecord,
  FocusSessionRecord,
  RevisionItem,
  StudyEntry,
} from '../types/studysprint';
import { SubjectStats } from './analytics';
import { addDays, formatDateShort, getLastNDays, getTodayStr } from './date';

export interface TimeSeriesPoint {
  id: string;
  label: string;
  fullLabel: string;
  value: number;
  previousValue?: number;
  comparisonText?: string;
}

export interface BarChartDatum {
  id?: string;
  label: string;
  subLabel?: string;
  value: number;
  previousValue?: number;
  comparisonText?: string;
  color?: string;
}

export interface DonutChartSlice {
  id?: string;
  label: string;
  value: number;
  color: string;
  subText?: string;
}

export interface ChartCoord {
  x: number;
  y: number;
}

/**
 * Generates a smooth, overshoot-free monotone cubic Bezier SVG path through data coordinates.
 * Clamps control point Y values strictly inside [minY, maxY] so curves never dip below 0 or distort values.
 */
export function buildSmoothBezierPath(
  coords: ChartCoord[],
  minY: number,
  maxY: number,
  tension = 0.22
): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) {
    return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  }
  if (coords.length === 2) {
    return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)} L ${coords[1].x.toFixed(2)} ${coords[1].y.toFixed(2)}`;
  }

  const clampY = (val: number) => Math.max(minY, Math.min(maxY, val));
  let path = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;

  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    // Detect flat segments or local extrema to avoid artificial wave overshoot
    const d1 = p1.y - p0.y;
    const d2 = p2.y - p1.y;
    const slope1 = d1 * d2 <= 0 ? 0 : (p2.y - p0.y) * tension;
    const d3 = p3.y - p2.y;
    const slope2 = d2 * d3 <= 0 ? 0 : (p3.y - p1.y) * tension;

    const dx = p2.x - p1.x;
    const cp1x = p1.x + dx * 0.34;
    const cp1y = clampY(p1.y + slope1);
    const cp2x = p2.x - dx * 0.34;
    const cp2y = clampY(p2.y - slope2);

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  return path;
}

export function buildDailyStudySeries(params: {
  logs: StudyEntry[];
  days: number;
  todayStr?: string;
  subjectId?: string;
}): TimeSeriesPoint[] {
  const { logs, days, subjectId } = params;
  const todayStr = params.todayStr || getTodayStr();
  const safeDays = Math.max(1, Math.min(60, days));
  const windowDates = getLastNDays(safeDays, todayStr);
  const filtered =
    subjectId && subjectId !== 'all'
      ? logs.filter((l) => l.subjectId === subjectId)
      : logs;

  const byDate = new Map<string, number>();
  filtered.forEach((l) => {
    const mins = Number.isFinite(l.minutes) && l.minutes > 0 ? l.minutes : 0;
    byDate.set(l.date, (byDate.get(l.date) || 0) + mins);
  });

  return windowDates.map((dateStr) => {
    const val = byDate.get(dateStr) || 0;
    const prevDate = addDays(dateStr, -safeDays);
    const prevVal = byDate.get(prevDate);
    let comparisonText: string | undefined;
    if (prevVal !== undefined && prevVal > 0) {
      const deltaPct = Math.round(((val - prevVal) / prevVal) * 100);
      comparisonText = `${deltaPct >= 0 ? '+' : ''}${deltaPct}% vs prior ${safeDays}d`;
    }
    return {
      id: dateStr,
      label: formatDateShort(dateStr),
      fullLabel: dateStr === todayStr ? `Today (${formatDateShort(dateStr)})` : formatDateShort(dateStr),
      value: val,
      previousValue: prevVal,
      comparisonText,
    };
  });
}

export function buildWeeklyComparisonBars(params: {
  logs: StudyEntry[];
  todayStr?: string;
  subjectId?: string;
}): {
  bars: BarChartDatum[];
  thisWeekMinutes: number;
  prevWeekMinutes: number;
  deltaPct: number | null;
} {
  const { logs, subjectId } = params;
  const todayStr = params.todayStr || getTodayStr();
  const filtered =
    subjectId && subjectId !== 'all'
      ? logs.filter((l) => l.subjectId === subjectId)
      : logs;

  const thisWeekSet = new Set(getLastNDays(7, todayStr));
  const prevWeekSet = new Set(getLastNDays(7, addDays(todayStr, -7)));

  let thisWeekMinutes = 0;
  let prevWeekMinutes = 0;

  filtered.forEach((l) => {
    const mins = Number.isFinite(l.minutes) && l.minutes > 0 ? l.minutes : 0;
    if (thisWeekSet.has(l.date)) thisWeekMinutes += mins;
    else if (prevWeekSet.has(l.date)) prevWeekMinutes += mins;
  });

  const deltaPct =
    prevWeekMinutes > 0
      ? Math.round(((thisWeekMinutes - prevWeekMinutes) / prevWeekMinutes) * 100)
      : null;

  const bars: BarChartDatum[] = [
    {
      id: 'prev-week',
      label: 'Prev 7d',
      subLabel: 'Previous 7 days',
      value: Number((prevWeekMinutes / 60).toFixed(1)),
      color: '#64748B',
    },
    {
      id: 'this-week',
      label: 'This 7d',
      subLabel: 'Current rolling 7 days',
      value: Number((thisWeekMinutes / 60).toFixed(1)),
      previousValue: Number((prevWeekMinutes / 60).toFixed(1)),
      comparisonText:
        deltaPct !== null ? `${deltaPct >= 0 ? '+' : ''}${deltaPct}% vs previous 7 days` : undefined,
      color: 'var(--accent-primary)',
    },
  ];

  return { bars, thisWeekMinutes, prevWeekMinutes, deltaPct };
}

export function buildConfidenceTrendSeries(params: {
  logs: StudyEntry[];
  limit?: number;
  subjectId?: string;
}): TimeSeriesPoint[] {
  const { logs, limit = 14, subjectId } = params;
  const filtered =
    subjectId && subjectId !== 'all'
      ? logs.filter((l) => l.subjectId === subjectId)
      : logs;

  const byDate = new Map<string, { sum: number; count: number }>();
  filtered.forEach((l) => {
    if (!Number.isFinite(l.confidence) || l.confidence < 1 || l.confidence > 5) return;
    const curr = byDate.get(l.date) || { sum: 0, count: 0 };
    byDate.set(l.date, { sum: curr.sum + l.confidence, count: curr.count + 1 });
  });

  const sorted = Array.from(byDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-limit);

  return sorted.map(([dateStr, agg], idx) => {
    const avg = Number((agg.sum / agg.count).toFixed(1));
    const prev = idx > 0 ? Number((sorted[idx - 1][1].sum / sorted[idx - 1][1].count).toFixed(1)) : undefined;
    const diff = prev !== undefined ? Number((avg - prev).toFixed(1)) : null;
    return {
      id: dateStr,
      label: formatDateShort(dateStr),
      fullLabel: `${formatDateShort(dateStr)} (${agg.count} session${agg.count === 1 ? '' : 's'})`,
      value: avg,
      previousValue: prev,
      comparisonText:
        diff !== null ? `${diff >= 0 ? '+' : ''}${diff} vs prior day` : undefined,
    };
  });
}

export function buildSubjectDistributionSlices(
  subjectStats: SubjectStats[],
  scope: 'allTime' | 'weekly' = 'allTime'
): DonutChartSlice[] {
  return subjectStats
    .map((s) => ({
      id: s.subject.id,
      label: s.subject.name,
      value: scope === 'weekly' ? s.weeklyMinutes : s.totalMinutes,
      color: s.subject.color,
      subText: s.averageConfidence !== null ? `${s.averageConfidence}/5 conf.` : undefined,
    }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
}

export function buildCategoryBreakdownSlices(params: {
  studyLogs: StudyEntry[];
  focusSessions: FocusSessionRecord[];
  exams: ExamRecord[];
  dailyQuizAttempts: DailyQuizAttempt[];
}): DonutChartSlice[] {
  const { studyLogs, focusSessions, exams, dailyQuizAttempts } = params;
  let manualStudyMins = 0;
  let practiceMins = 0;
  let focusLoggedMins = 0;

  studyLogs.forEach((l) => {
    const mins = Number.isFinite(l.minutes) && l.minutes > 0 ? l.minutes : 0;
    if (l.source === 'focus') focusLoggedMins += mins;
    else if (l.activityType === 'practice') practiceMins += mins;
    else manualStudyMins += mins;
  });

  const standaloneFocusMins = focusSessions
    .filter((f) => f.mode === 'focus')
    .reduce((acc, f) => acc + (Number.isFinite(f.durationMinutes) ? f.durationMinutes : 0), 0);
  const focusMins = Math.max(focusLoggedMins, standaloneFocusMins);

  const testSec =
    exams.reduce(
      (acc, ex) => acc + ex.attempts.reduce((s, a) => s + (a.timeSpentSeconds || 0), 0),
      0
    ) +
    dailyQuizAttempts.reduce((acc, dq) => acc + (dq.timeSpentSeconds || 0), 0);
  const testMins = Math.round(testSec / 60);

  return [
    { id: 'cat-study', label: 'Core Study', value: manualStudyMins, color: 'var(--accent-primary)' },
    { id: 'cat-practice', label: 'Practice & Problems', value: practiceMins, color: '#9CA3AF' },
    { id: 'cat-focus', label: 'Timed Focus', value: focusMins, color: '#6B7280' },
    { id: 'cat-tests', label: 'Tests & Quizzes', value: testMins, color: '#10B981' },
  ].filter((s) => s.value > 0);
}

export function buildRevisionProgressSummary(
  revisions: RevisionItem[],
  todayStr: string = getTodayStr()
): {
  totalTopics: number;
  masteredOrDoneRounds: number;
  dueToday: number;
  overdue: number;
  upcoming: number;
  completionRatePct: number;
  bars: BarChartDatum[];
} {
  const masteredOrDoneRounds = revisions.reduce((a, r) => a + r.history.length, 0);
  const completedTopics = revisions.filter((r) => r.completed).length;
  const dueToday = revisions.filter((r) => !r.completed && r.nextDueDate === todayStr).length;
  const overdue = revisions.filter((r) => !r.completed && r.nextDueDate < todayStr).length;
  const upcoming = revisions.filter((r) => !r.completed && r.nextDueDate > todayStr).length;
  const totalTopics = revisions.length;
  const completionRatePct =
    totalTopics > 0
      ? Math.round(((completedTopics + revisions.filter((r) => !r.completed && r.history.length > 0).length * 0.5) / totalTopics) * 100)
      : 0;

  return {
    totalTopics,
    masteredOrDoneRounds,
    dueToday,
    overdue,
    upcoming,
    completionRatePct: Math.min(100, completionRatePct),
    bars: [
      { label: 'Done Rounds', subLabel: 'Completed rounds', value: masteredOrDoneRounds, color: '#10B981' },
      { label: 'Due Today', subLabel: 'Topics due today', value: dueToday, color: '#F59E0B' },
      { label: 'Overdue', subLabel: 'Overdue topics', value: overdue, color: '#EF4444' },
      { label: 'Upcoming', subLabel: 'Upcoming topics', value: upcoming, color: 'var(--accent-secondary)' },
    ],
  };
}
