import {
  ExamRecord,
  FocusSessionRecord,
  PlannerTask,
  RevisionItem,
  SmartAlert,
  StudentProfile,
  StudyEntry,
  SubjectItem,
  TimetableSlot,
} from '../types/studysprint';
import { addDays, daysBetween, getLastNDays, getTodayStr, timeToMinutes } from './date';

export interface SubjectStats {
  subject: SubjectItem;
  totalMinutes: number;
  totalSessions: number;
  weeklyMinutes: number;
  averageConfidence: number | null;
  lastStudiedDate: string | null;
  daysSinceLastStudied: number | null;
  revisionCount: number;
  examAveragePercent: number | null;
}

export function computeWeeklyProgress(
  logs: StudyEntry[],
  weeklyGoalHours: number,
  todayStr: string = getTodayStr()
) {
  const last7Days = new Set(getLastNDays(7, todayStr));
  const weeklyLogs = logs.filter((l) => last7Days.has(l.date));
  const completedMinutes = weeklyLogs.reduce((acc, l) => acc + l.minutes, 0);
  const goalHours = Number(weeklyGoalHours);
  const targetMinutes = Number.isFinite(goalHours) && goalHours > 0 ? Math.max(1, Math.round(goalHours * 60)) : 60;
  const remainingMinutes = Math.max(0, targetMinutes - completedMinutes);
  const percentage = Math.min(100, Math.round((completedMinutes / targetMinutes) * 100));
  return {
    weeklyLogs,
    completedMinutes,
    completedHours: completedMinutes / 60,
    targetHours: targetMinutes / 60,
    remainingMinutes,
    remainingHours: remainingMinutes / 60,
    percentage,
    isGoalMet: completedMinutes >= targetMinutes,
  };
}

export function computeStudyStreak(logs: StudyEntry[], todayStr: string = getTodayStr()): number {
  if (logs.length === 0) return 0;
  const uniqueDates = new Set(logs.map((l) => l.date));
  let cursor = todayStr;
  if (!uniqueDates.has(cursor)) {
    const yesterday = addDays(todayStr, -1);
    if (!uniqueDates.has(yesterday)) return 0;
    cursor = yesterday;
  }
  let streak = 0;
  while (uniqueDates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function computeRevisionStreak(revisions: RevisionItem[], todayStr: string = getTodayStr()): number {
  const dates = new Set<string>();
  revisions.forEach((r) => r.history.forEach((h) => dates.add(h.date)));
  if (dates.size === 0) return 0;
  let cursor = todayStr;
  if (!dates.has(cursor)) {
    const yesterday = addDays(todayStr, -1);
    if (!dates.has(yesterday)) return 0;
    cursor = yesterday;
  }
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function computeSubjectStats(
  subjects: SubjectItem[],
  logs: StudyEntry[],
  revisions: RevisionItem[],
  exams: ExamRecord[],
  todayStr: string = getTodayStr()
): SubjectStats[] {
  const last7Set = new Set(getLastNDays(7, todayStr));

  return subjects.map((subject) => {
    const subLogs = logs.filter((l) => l.subjectId === subject.id);
    const totalMinutes = subLogs.reduce((s, l) => s + l.minutes, 0);
    const totalSessions = subLogs.length;
    const weeklyMinutes = subLogs
      .filter((l) => last7Set.has(l.date))
      .reduce((s, l) => s + l.minutes, 0);
    const averageConfidence =
      totalSessions > 0
        ? Number((subLogs.reduce((s, l) => s + l.confidence, 0) / totalSessions).toFixed(2))
        : null;

    let lastStudiedDate: string | null = null;
    subLogs.forEach((l) => {
      if (!lastStudiedDate || l.date > lastStudiedDate) {
        lastStudiedDate = l.date;
      }
    });
    const daysSinceLastStudied = lastStudiedDate ? daysBetween(lastStudiedDate, todayStr) : null;
    const revisionCount = revisions.filter((r) => r.subjectId === subject.id).length;

    // Calculate average exam percentage for this subject across completed attempts
    const subjectPercentages: number[] = [];
    exams.forEach((exam) => {
      const subQuestions = exam.questions.filter((q) => q.subjectId === subject.id);
      const subMax = subQuestions.reduce((acc, q) => acc + q.marks, 0);
      if (subMax <= 0 || exam.attempts.length === 0) return;
      const latest = exam.attempts[exam.attempts.length - 1];
      let awarded = 0;
      subQuestions.forEach((q) => {
        if (q.type === 'mcq' && typeof q.correctIndex === 'number') {
          if (latest.answers[q.id] === q.correctIndex) awarded += q.marks;
        } else if (q.type === 'short' && q.answerKey) {
          const userAns = String(latest.answers[q.id] || '').trim().toLowerCase();
          const key = q.answerKey.trim().toLowerCase();
          // Substring matches only for keys long enough not to match by accident.
          if (userAns && (userAns === key || (key.length >= 4 && userAns.includes(key)))) awarded += q.marks;
        } else if (typeof latest.manualMarks[q.id] === 'number') {
          awarded += latest.manualMarks[q.id];
        }
      });
      subjectPercentages.push(Math.round((awarded / subMax) * 100));
    });

    const examAveragePercent =
      subjectPercentages.length > 0
        ? Math.round(subjectPercentages.reduce((a, b) => a + b, 0) / subjectPercentages.length)
        : null;

    return {
      subject,
      totalMinutes,
      totalSessions,
      weeklyMinutes,
      averageConfidence,
      lastStudiedDate,
      daysSinceLastStudied,
      revisionCount,
      examAveragePercent,
    };
  });
}

export interface WeakestSubjectResult {
  sufficientData: boolean;
  reason?: string;
  tiedSubjects: SubjectStats[];
  lowestConfidence: number | null;
}

export function computeWeakestSubjects(subjectStats: SubjectStats[]): WeakestSubjectResult {
  const activeWithData = subjectStats.filter(
    (s) => !s.subject.archived && s.averageConfidence !== null && s.totalSessions >= 1
  );

  if (activeWithData.length < 2) {
    return {
      sufficientData: false,
      reason:
        activeWithData.length === 0
          ? 'Log study sessions with confidence ratings to identify which subject needs extra support.'
          : 'Log sessions in at least two active subjects for a reliable confidence comparison.',
      tiedSubjects: [],
      lowestConfidence: activeWithData[0]?.averageConfidence ?? null,
    };
  }

  const minConf = Math.min(...activeWithData.map((s) => s.averageConfidence as number));
  const tied = activeWithData.filter((s) => Math.abs((s.averageConfidence as number) - minConf) < 0.001);

  return {
    sufficientData: true,
    tiedSubjects: tied,
    lowestConfidence: minConf,
  };
}

export function generateSmartAlerts(params: {
  profile: StudentProfile;
  subjects: SubjectItem[];
  studyLogs: StudyEntry[];
  revisions: RevisionItem[];
  plannerTasks: PlannerTask[];
  exams: ExamRecord[];
  todayStr?: string;
}): SmartAlert[] {
  const { profile, subjects, studyLogs, revisions, plannerTasks, exams } = params;
  const todayStr = params.todayStr || getTodayStr();
  const alerts: SmartAlert[] = [];
  const activeSubjects = subjects.filter((s) => !s.archived);
  const stats = computeSubjectStats(activeSubjects, studyLogs, revisions, exams, todayStr);

  // 1. Date-based inactivity alert (>= 3 days since last study)
  const inactiveSubjects = stats
    .filter((s) => s.daysSinceLastStudied !== null && s.daysSinceLastStudied >= 3)
    .sort((a, b) => (b.daysSinceLastStudied || 0) - (a.daysSinceLastStudied || 0));

  if (inactiveSubjects.length > 0) {
    const top = inactiveSubjects[0];
    alerts.push({
      id: `inactive-${top.subject.id}-${top.daysSinceLastStudied}`,
      type: 'warning',
      title: `${top.subject.name} gap detected`,
      message: `You haven't studied ${top.subject.name} for ${top.daysSinceLastStudied} days.`,
      ruleExplanation: `Rule: Triggered when an active subject has no recorded entry in the past 3 or more calendar days (last logged ${top.lastStudiedDate}).`,
      actionLabel: 'Log Session',
      targetSection: 'dashboard',
    });
  } else if (studyLogs.length > 0) {
    const neverStudied = stats.filter((s) => s.totalSessions === 0);
    if (neverStudied.length > 0) {
      alerts.push({
        id: `unstarted-${neverStudied[0].subject.id}`,
        type: 'info',
        title: `${neverStudied[0].subject.name} has 0 sessions`,
        message: `You haven't logged any study session for ${neverStudied[0].subject.name} yet.`,
        ruleExplanation: `Rule: Active subject has 0 recorded study logs while other subjects have activity.`,
        actionLabel: 'Add Entry',
        targetSection: 'dashboard',
      });
    }
  }

  // 2. Weekly goal shortfall / achievement alert (F5 window: today + previous 6 days)
  const weekly = computeWeeklyProgress(studyLogs, profile.weeklyGoalHours, todayStr);
  if (!weekly.isGoalMet) {
    const shortHrs = weekly.remainingHours.toFixed(1);
    alerts.push({
      id: `goal-short-${weekly.completedMinutes}-${weekly.targetHours}`,
      type: weekly.percentage < 40 ? 'warning' : 'info',
      title: 'Weekly study goal progress',
      message: `You're ${shortHrs} hours short of your ${weekly.targetHours.toFixed(1)} hr weekly goal (${weekly.percentage}% complete).`,
      ruleExplanation: `Rule: Compares total study minutes across today and the previous 6 calendar days (${weekly.completedHours.toFixed(1)} hrs) against your ${weekly.targetHours.toFixed(1)} hr target.`,
      actionLabel: 'Open Focus Timer',
      targetSection: 'focus',
    });
  } else if (studyLogs.length > 0) {
    alerts.push({
      id: `goal-met-${weekly.completedMinutes}`,
      type: 'success',
      title: 'Weekly goal achieved',
      message: `You completed ${weekly.completedHours.toFixed(1)} hours in the last 7 days, exceeding your ${weekly.targetHours.toFixed(1)} hr target.`,
      ruleExplanation: `Rule: 7-day rolling sum >= configured weekly target.`,
      actionLabel: 'View Analytics',
      targetSection: 'analytics',
    });
  }

  // 3. Revision due / overdue date-based alert
  const overdueRevs = revisions.filter((r) => !r.completed && r.nextDueDate < todayStr);
  const dueTodayRevs = revisions.filter((r) => !r.completed && r.nextDueDate === todayStr);
  if (overdueRevs.length > 0) {
    alerts.push({
      id: `rev-overdue-${overdueRevs.length}-${todayStr}`,
      type: 'danger',
      title: 'Overdue revisions',
      message: `${overdueRevs.length} revision topic${overdueRevs.length > 1 ? 's are' : ' is'} overdue (earliest due ${overdueRevs[0].nextDueDate}).`,
      ruleExplanation: `Rule: Active spaced-repetition item has nextDueDate earlier than ${todayStr}.`,
      actionLabel: 'Revise Now',
      targetSection: 'revisions',
    });
  } else if (dueTodayRevs.length > 0) {
    alerts.push({
      id: `rev-due-${dueTodayRevs.length}-${todayStr}`,
      type: 'warning',
      title: 'Revision due today',
      message: `${dueTodayRevs.length} revision topic${dueTodayRevs.length > 1 ? 's are' : ' is'} scheduled for today (${dueTodayRevs[0].topic}).`,
      ruleExplanation: `Rule: Active spaced-repetition item has nextDueDate equal to today (${todayStr}).`,
      actionLabel: 'Open Revision Center',
      targetSection: 'revisions',
    });
  }

  // 4. Subject attention balance alert (7-day window)
  const totalWeeklyMins = stats.reduce((s, x) => s + x.weeklyMinutes, 0);
  if (totalWeeklyMins > 0 && activeSubjects.length >= 2) {
    const avgShare = 100 / activeSubjects.length;
    const underStudied = stats
      .map((s) => ({
        stat: s,
        share: (s.weeklyMinutes / totalWeeklyMins) * 100,
      }))
      .filter((x) => x.share < avgShare * 0.45)
      .sort((a, b) => a.share - b.share);

    if (underStudied.length > 0) {
      const lowest = underStudied[0];
      alerts.push({
        id: `balance-${lowest.stat.subject.id}-${Math.round(lowest.share)}`,
        type: 'info',
        title: `${lowest.stat.subject.name} needs attention`,
        message: `${lowest.stat.subject.name} has received ${Math.round(lowest.share)}% of your study time this week (below the ${Math.round(avgShare)}% equal-share baseline).`,
        ruleExplanation: `Rule: Flags active subjects receiving less than 45% of an equal share across active subjects in the last 7 days.`,
        actionLabel: 'Plan Session',
        targetSection: 'planner',
      });
    }
  }

  // 5. Low-confidence subject alert (needs at least 2 rated sessions to avoid one-off noise)
  const lowConfidence = stats
    .filter((s) => s.averageConfidence !== null && s.averageConfidence <= 2.5 && s.totalSessions >= 2)
    .sort((a, b) => (a.averageConfidence as number) - (b.averageConfidence as number));
  if (lowConfidence.length > 0) {
    const weakest = lowConfidence[0];
    alerts.push({
      id: `low-conf-${weakest.subject.id}-${weakest.averageConfidence}`,
      type: 'warning',
      title: `Low confidence in ${weakest.subject.name}`,
      message: `Your average confidence in ${weakest.subject.name} is ${(weakest.averageConfidence as number).toFixed(1)}/5 across ${weakest.totalSessions} sessions.`,
      ruleExplanation: `Rule: Active subject with 2+ sessions and an average confidence rating of 2.5 or lower.`,
      actionLabel: 'Schedule Revision',
      targetSection: 'revisions',
    });
  }

  // 6. Overdue planner tasks alert
  const overdueTasks = plannerTasks.filter((t) => !t.completed && t.dueDate < todayStr);
  if (overdueTasks.length > 0) {
    alerts.push({
      id: `tasks-overdue-${overdueTasks.length}-${todayStr}`,
      type: 'warning',
      title: 'Overdue planner tasks',
      message: `${overdueTasks.length} planned task${overdueTasks.length > 1 ? 's have' : ' has'} passed the due date.`,
      ruleExplanation: `Rule: Uncompleted task with dueDate < ${todayStr}.`,
      actionLabel: 'Review Planner',
      targetSection: 'planner',
    });
  }

  return alerts;
}

export function generateStudyBalanceObservations(
  stats: SubjectStats[],
  weeklyTargetHours: number
): { title: string; detail: string; basis: string }[] {
  const active = stats.filter((s) => !s.subject.archived);
  if (active.length === 0) return [];
  const totalWeeklyMins = active.reduce((acc, s) => acc + s.weeklyMinutes, 0);
  const observations: { title: string; detail: string; basis: string }[] = [];

  if (totalWeeklyMins === 0) {
    observations.push({
      title: 'No study sessions recorded in the last 7 days',
      detail: `Log sessions to unlock subject attention ratios against your ${weeklyTargetHours} hr weekly target.`,
      basis: 'Calculated over today and the previous 6 calendar days.',
    });
    return observations;
  }

  const sortedByWeek = [...active].sort((a, b) => b.weeklyMinutes - a.weeklyMinutes);
  const top = sortedByWeek[0];
  const bottom = sortedByWeek[sortedByWeek.length - 1];
  const topPct = Math.round((top.weeklyMinutes / totalWeeklyMins) * 100);
  const bottomPct = Math.round((bottom.weeklyMinutes / totalWeeklyMins) * 100);

  if (active.length >= 2 && top.subject.id !== bottom.subject.id) {
    observations.push({
      title: `${bottom.subject.name} has received less attention than your other subjects this week`,
      detail: `${bottom.subject.name} accounts for ${bottomPct}% (${bottom.weeklyMinutes}m) of this week's ${totalWeeklyMins}m total, compared to ${top.subject.name} at ${topPct}% (${top.weeklyMinutes}m).`,
      basis: 'Direct ratio of weekly study minutes per active subject.',
    });
  }

  const lowConfidence = active
    .filter((s) => s.averageConfidence !== null && s.averageConfidence < 3)
    .sort((a, b) => (a.averageConfidence || 5) - (b.averageConfidence || 5));

  if (lowConfidence.length > 0) {
    observations.push({
      title: `Lower self-reported confidence in ${lowConfidence[0].subject.name}`,
      detail: `Average confidence is ${lowConfidence[0].averageConfidence}/5 across ${lowConfidence[0].totalSessions} session(s). Note: confidence reflects self-rating, not verified exam marks.`,
      basis: 'Mean of 1–5 confidence ratings recorded in Study Logs.',
    });
  }

  const highPriorityLowTime = active.filter(
    (s) => s.subject.priority === 'high' && (s.weeklyMinutes / totalWeeklyMins) * 100 < 15
  );
  if (highPriorityLowTime.length > 0) {
    observations.push({
      title: `High-priority subject under-allocated: ${highPriorityLowTime[0].subject.name}`,
      detail: `${highPriorityLowTime[0].subject.name} is marked High Priority but received under 15% of weekly study time.`,
      basis: 'Compares subject priority tag against 7-day time share.',
    });
  }

  return observations;
}

export function detectTimetableConflicts(slots: TimetableSlot[]): Set<string> {
  const conflicts = new Set<string>();
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if (a.dayOfWeek !== b.dayOfWeek) continue;
      const aStart = timeToMinutes(a.startTime);
      const aEnd = timeToMinutes(a.endTime);
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      if (aStart < bEnd && bStart < aEnd) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return conflicts;
}

export function buildRuleBasedTimetableSuggestion(params: {
  subjects: SubjectItem[];
  subjectStats: SubjectStats[];
  startHour: number;
  sessionsPerDay: number;
  sessionMinutes: number;
  breakMinutes: number;
}): Omit<TimetableSlot, 'id'>[] {
  const active = params.subjects.filter((s) => !s.archived);
  if (active.length === 0) return [];

  // Deterministic scoring: higher weight for high priority + lower confidence + lower weekly minutes
  const scored = active.map((sub) => {
    const stat = params.subjectStats.find((x) => x.subject.id === sub.id);
    const priorityScore = sub.priority === 'high' ? 3 : sub.priority === 'medium' ? 2 : 1;
    const confidencePenalty = stat?.averageConfidence ? 5 - stat.averageConfidence : 2;
    const weeklyHours = (stat?.weeklyMinutes || 0) / 60;
    const weight = priorityScore * 2 + confidencePenalty - Math.min(2, weeklyHours * 0.3);
    return { sub, weight };
  });

  scored.sort((a, b) => b.weight - a.weight);

  const suggestions: Omit<TimetableSlot, 'id'>[] = [];
  let cursorIdx = 0;

  for (let day = 0; day < 6; day++) {
    // Mon-Sat study blocks
    let minuteCursor = params.startHour * 60;
    for (let s = 0; s < params.sessionsPerDay; s++) {
      const picked = scored[cursorIdx % scored.length].sub;
      cursorIdx++;
      const startH = String(Math.floor(minuteCursor / 60)).padStart(2, '0');
      const startM = String(minuteCursor % 60).padStart(2, '0');
      const endMin = minuteCursor + params.sessionMinutes;
      const endH = String(Math.floor(endMin / 60)).padStart(2, '0');
      const endM = String(endMin % 60).padStart(2, '0');

      const topic = picked.topics[day % Math.max(1, picked.topics.length)] || 'Core Practice';
      suggestions.push({
        dayOfWeek: day,
        startTime: `${startH}:${startM}`,
        endTime: `${endH}:${endM}`,
        subjectId: picked.id,
        topic,
        isBreak: false,
        notes: 'Rule-based priority & balance slot',
      });

      minuteCursor = endMin;
      if (params.breakMinutes > 0 && s < params.sessionsPerDay - 1) {
        const bStartH = String(Math.floor(minuteCursor / 60)).padStart(2, '0');
        const bStartM = String(minuteCursor % 60).padStart(2, '0');
        const bEndMin = minuteCursor + params.breakMinutes;
        const bEndH = String(Math.floor(bEndMin / 60)).padStart(2, '0');
        const bEndM = String(bEndMin % 60).padStart(2, '0');
        suggestions.push({
          dayOfWeek: day,
          startTime: `${bStartH}:${bStartM}`,
          endTime: `${bEndH}:${bEndM}`,
          subjectId: '',
          topic: 'Short Break',
          isBreak: true,
          notes: 'Rest & hydration',
        });
        minuteCursor = bEndMin;
      }
    }
  }

  return suggestions;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
}

export function computeBadges(params: {
  studyLogs: StudyEntry[];
  focusSessions: FocusSessionRecord[];
  revisions: RevisionItem[];
  exams: ExamRecord[];
  plannerTasks: PlannerTask[];
  weeklyGoalHours: number;
}): AchievementBadge[] {
  const { studyLogs, focusSessions, revisions, exams, plannerTasks, weeklyGoalHours } = params;
  const totalMinutes = studyLogs.reduce((a, b) => a + b.minutes, 0);
  const streak = computeStudyStreak(studyLogs);
  const revCompletedCount = revisions.reduce((a, r) => a + r.history.length, 0);
  const completedFocus = focusSessions.filter((f) => f.mode === 'focus').length;
  const completedTasks = plannerTasks.filter((t) => t.completed).length;
  const completedExams = exams.filter((e) => e.attempts.length > 0).length;
  const weekly = computeWeeklyProgress(studyLogs, weeklyGoalHours);

  return [
    {
      id: 'badge-first-log',
      title: 'First Milestone',
      description: 'Log your very first study session in StudySprint.',
      unlocked: studyLogs.length >= 1,
      progressText: `${Math.min(1, studyLogs.length)} / 1 session`,
    },
    {
      id: 'badge-streak-3',
      title: '3-Day Consistency',
      description: 'Study on 3 consecutive calendar days.',
      unlocked: streak >= 3,
      progressText: `${Math.min(3, streak)} / 3 days`,
    },
    {
      id: 'badge-streak-7',
      title: '7-Day Momentum',
      description: 'Maintain a 7-day consecutive study streak.',
      unlocked: streak >= 7,
      progressText: `${Math.min(7, streak)} / 7 days`,
    },
    {
      id: 'badge-10-hours',
      title: '10-Hour Scholar',
      description: 'Accumulate 10 total hours of logged study.',
      unlocked: totalMinutes >= 600,
      progressText: `${(totalMinutes / 60).toFixed(1)} / 10.0 hrs`,
    },
    {
      id: 'badge-weekly-goal',
      title: 'Weekly Target Met',
      description: 'Complete 100% of your configured weekly study-hour goal.',
      unlocked: weekly.isGoalMet && studyLogs.length > 0,
      progressText: `${weekly.percentage}% of weekly target`,
    },
    {
      id: 'badge-focus-5',
      title: 'Deep Focus Builder',
      description: 'Complete 5 timed Focus Center sessions.',
      unlocked: completedFocus >= 5,
      progressText: `${Math.min(5, completedFocus)} / 5 sessions`,
    },
    {
      id: 'badge-rev-5',
      title: 'Spaced Retention',
      description: 'Complete 5 spaced-repetition revision rounds.',
      unlocked: revCompletedCount >= 5,
      progressText: `${Math.min(5, revCompletedCount)} / 5 revisions`,
    },
    {
      id: 'badge-planner-10',
      title: 'Plan Finisher',
      description: 'Complete 10 planned tasks in Study Planner.',
      unlocked: completedTasks >= 10,
      progressText: `${Math.min(10, completedTasks)} / 10 tasks`,
    },
    {
      id: 'badge-exam-1',
      title: 'Exam Ready',
      description: 'Submit an assessment in Test Center.',
      unlocked: completedExams >= 1,
      progressText: `${Math.min(1, completedExams)} / 1 test`,
    },
  ];
}

/**
 * Safe deterministic math expression evaluator (shunting-yard / RPN) — zero eval()
 */
export function evaluateMathExpression(expr: string, angleMode: 'DEG' | 'RAD' = 'DEG'): number {
  const cleaned = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, `(${Math.PI})`)
    .replace(/\be\b/g, `(${Math.E})`)
    .replace(/√\(/g, 'sqrt(')
    .replace(/\s+/g, '');

  if (!cleaned) throw new Error('Empty expression');
  if (/[^0-9a-zA-Z+\-*/^().%]/.test(cleaned)) {
    throw new Error('Unsupported characters');
  }

  type Token =
    | { type: 'num'; value: number }
    | { type: 'op'; value: string }
    | { type: 'fn'; value: string }
    | { type: 'lparen' }
    | { type: 'rparen' };

  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        numStr += cleaned[i++];
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value: val });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let fnName = '';
      while (i < cleaned.length && /[a-zA-Z]/.test(cleaned[i])) {
        fnName += cleaned[i++];
      }
      tokens.push({ type: 'fn', value: fnName.toLowerCase() });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === '%') {
      // treat % as divide by 100 unary postfix
      tokens.push({ type: 'op', value: 'u%' });
      i++;
      continue;
    }
    if (['+', '-', '*', '/', '^'].includes(ch)) {
      const prev = tokens[tokens.length - 1];
      if (
        ch === '-' &&
        (!prev || prev.type === 'op' || prev.type === 'lparen')
      ) {
        tokens.push({ type: 'op', value: 'u-' });
      } else {
        tokens.push({ type: 'op', value: ch });
      }
      i++;
      continue;
    }
    throw new Error(`Unexpected token: ${ch}`);
  }

  const prec: Record<string, number> = {
    '+': 1,
    '-': 1,
    '*': 2,
    '/': 2,
    '^': 3,
    'u-': 4,
    'u%': 5,
  };
  const rightAssoc = new Set(['^', 'u-']);

  const output: Token[] = [];
  const ops: Token[] = [];

  for (const tok of tokens) {
    if (tok.type === 'num') {
      output.push(tok);
    } else if (tok.type === 'fn') {
      ops.push(tok);
    } else if (tok.type === 'op') {
      while (ops.length > 0) {
        const top = ops[ops.length - 1];
        if (
          top.type === 'op' &&
          ((!rightAssoc.has(tok.value) && prec[tok.value] <= prec[top.value]) ||
            (rightAssoc.has(tok.value) && prec[tok.value] < prec[top.value]))
        ) {
          output.push(ops.pop()!);
        } else {
          break;
        }
      }
      ops.push(tok);
    } else if (tok.type === 'lparen') {
      ops.push(tok);
    } else if (tok.type === 'rparen') {
      while (ops.length > 0 && ops[ops.length - 1].type !== 'lparen') {
        output.push(ops.pop()!);
      }
      if (ops.length === 0) throw new Error('Mismatched parentheses');
      ops.pop();
      if (ops.length > 0 && ops[ops.length - 1].type === 'fn') {
        output.push(ops.pop()!);
      }
    }
  }

  while (ops.length > 0) {
    const top = ops.pop()!;
    if (top.type === 'lparen' || top.type === 'rparen') {
      throw new Error('Mismatched parentheses');
    }
    output.push(top);
  }

  const stack: number[] = [];
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  for (const tok of output) {
    if (tok.type === 'num') {
      stack.push(tok.value);
    } else if (tok.type === 'op') {
      if (tok.value === 'u-') {
        if (stack.length < 1) throw new Error('Invalid unary minus');
        stack.push(-stack.pop()!);
      } else if (tok.value === 'u%') {
        if (stack.length < 1) throw new Error('Invalid percentage');
        stack.push(stack.pop()! / 100);
      } else {
        if (stack.length < 2) throw new Error('Invalid operator');
        const b = stack.pop()!;
        const a = stack.pop()!;
        switch (tok.value) {
          case '+':
            stack.push(a + b);
            break;
          case '-':
            stack.push(a - b);
            break;
          case '*':
            stack.push(a * b);
            break;
          case '/':
            if (b === 0) throw new Error('Division by zero');
            stack.push(a / b);
            break;
          case '^':
            stack.push(Math.pow(a, b));
            break;
        }
      }
    } else if (tok.type === 'fn') {
      if (stack.length < 1) throw new Error(`Missing argument for ${tok.value}`);
      const x = stack.pop()!;
      const rad = angleMode === 'DEG' ? toRad(x) : x;
      switch (tok.value) {
        case 'sqrt':
          if (x < 0) throw new Error('Square root of negative number');
          stack.push(Math.sqrt(x));
          break;
        case 'sin':
          stack.push(Math.sin(rad));
          break;
        case 'cos':
          stack.push(Math.cos(rad));
          break;
        case 'tan':
          stack.push(Math.tan(rad));
          break;
        case 'log':
          if (x <= 0) throw new Error('Logarithm domain error');
          stack.push(Math.log10(x));
          break;
        case 'ln':
          if (x <= 0) throw new Error('Natural log domain error');
          stack.push(Math.log(x));
          break;
        case 'abs':
          stack.push(Math.abs(x));
          break;
        default:
          throw new Error(`Unknown function: ${tok.value}`);
      }
    }
  }

  if (stack.length !== 1 || !Number.isFinite(stack[0])) {
    throw new Error('Invalid mathematical expression');
  }
  return Number(stack[0].toFixed(10));
}
