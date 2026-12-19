import {
  AssessmentQuestion,
  DailyQuizAttempt,
  DailyScheduleSession,
  ExamAttempt,
  ExamPrepPlan,
  ExamRecord,
  FocusSessionRecord,
  GradeBand,
  HomeworkItem,
  PlannerTask,
  RevisionItem,
  SmartAlert,
  StudentProfile,
  StudyEntry,
  SubjectItem,
  TimetableSlot,
} from '../types/studysprint';
import { addDays, daysBetween, getLastNDays, getTodayStr, timeToMinutes } from './date';
import { DEFAULT_GRADING_SCALE } from './storage';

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

export function computeTodayMinutes(logs: StudyEntry[], todayStr: string = getTodayStr()): number {
  return logs.filter((l) => l.date === todayStr).reduce((acc, l) => acc + l.minutes, 0);
}

export function computeMonthlyMinutes(logs: StudyEntry[], todayStr: string = getTodayStr()): number {
  const monthPrefix = todayStr.slice(0, 7); // YYYY-MM
  return logs.filter((l) => l.date.startsWith(monthPrefix)).reduce((acc, l) => acc + l.minutes, 0);
}

export function computeWeeklyProgress(
  logs: StudyEntry[],
  weeklyGoalHours: number,
  todayStr: string = getTodayStr()
) {
  const last7Days = new Set(getLastNDays(7, todayStr));
  const weeklyLogs = logs.filter((l) => last7Days.has(l.date));
  const completedMinutes = weeklyLogs.reduce((acc, l) => acc + l.minutes, 0);
  const targetMinutes = Math.max(60, Math.round((weeklyGoalHours || 1) * 60));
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

    const subjectPercentages: number[] = [];
    exams.forEach((exam) => {
      const subQuestions = exam.questions.filter((q) => q.subjectId === subject.id);
      const subMax = subQuestions.reduce((acc, q) => acc + q.marks, 0);
      if (subMax <= 0 || exam.attempts.length === 0) return;
      const latest = exam.attempts[exam.attempts.length - 1];
      let awarded = 0;
      subQuestions.forEach((q) => {
        const res = evaluateQuestionAttempt(q, latest.answers[q.id], latest.manualMarks[q.id]);
        awarded += res.marksAwarded;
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

export function computeStrongestSubject(subjectStats: SubjectStats[]): SubjectStats | null {
  const activeWithData = subjectStats.filter(
    (s) => !s.subject.archived && s.averageConfidence !== null && s.totalSessions >= 1
  );
  if (activeWithData.length === 0) return null;
  return [...activeWithData].sort((a, b) => {
    const confDiff = (b.averageConfidence || 0) - (a.averageConfidence || 0);
    if (Math.abs(confDiff) > 0.01) return confDiff;
    return b.totalMinutes - a.totalMinutes;
  })[0];
}

export interface ScheduleValidationResult {
  valid: boolean;
  overlappingPairs: number;
  dailyLoadWarnings: { date: string; plannedMinutes: number; capacityMinutes: number }[];
  warnings: string[];
}

export function validateGeneratedSchedule(
  sessions: Omit<DailyScheduleSession, 'id'>[],
  dailyAvailableHours: number
): ScheduleValidationResult {
  const byDate = new Map<string, Omit<DailyScheduleSession, 'id'>[]>();
  sessions.forEach((s) => {
    const list = byDate.get(s.date) || [];
    list.push(s);
    byDate.set(s.date, list);
  });

  let overlappingPairs = 0;
  const dailyLoadWarnings: { date: string; plannedMinutes: number; capacityMinutes: number }[] = [];
  const warnings: string[] = [];
  const capacityMinutes = Math.max(30, Math.round((dailyAvailableHours || 2) * 60));

  byDate.forEach((daySessions, date) => {
    let studyMinutes = 0;
    for (let i = 0; i < daySessions.length; i++) {
      const a = daySessions[i];
      if (!a.isBreak) studyMinutes += a.durationMinutes;
      for (let j = i + 1; j < daySessions.length; j++) {
        const b = daySessions[j];
        const aS = timeToMinutes(a.startTime);
        const aE = timeToMinutes(a.endTime);
        const bS = timeToMinutes(b.startTime);
        const bE = timeToMinutes(b.endTime);
        if (aS < bE && bS < aE) {
          overlappingPairs += 1;
        }
      }
    }
    if (studyMinutes > capacityMinutes + 30) {
      dailyLoadWarnings.push({ date, plannedMinutes: studyMinutes, capacityMinutes });
      warnings.push(
        `${date}: Planned ${Math.round(studyMinutes / 60 * 10) / 10} hrs exceeds your ${dailyAvailableHours} hr daily capacity.`
      );
    }
  });

  if (overlappingPairs > 0) {
    warnings.unshift(`Detected ${overlappingPairs} overlapping schedule block(s). Review start/end times before saving.`);
  }

  return {
    valid: overlappingPairs === 0 && dailyLoadWarnings.length === 0,
    overlappingPairs,
    dailyLoadWarnings,
    warnings,
  };
}

export function generateSmartAlerts(params: {
  profile: StudentProfile;
  subjects: SubjectItem[];
  studyLogs: StudyEntry[];
  revisions: RevisionItem[];
  plannerTasks: PlannerTask[];
  exams: ExamRecord[];
  homeworkItems?: HomeworkItem[];
  examPrepPlans?: ExamPrepPlan[];
  todayStr?: string;
}): SmartAlert[] {
  const {
    profile,
    subjects,
    studyLogs,
    revisions,
    plannerTasks,
    exams,
    homeworkItems = [],
    examPrepPlans = [],
  } = params;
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
      actionLabel: 'Open Revision Centre',
      targetSection: 'revisions',
    });
  }

  // 4. Homework deadlines (overdue or due within 2 days)
  const overdueHw = homeworkItems.filter((h) => !h.completed && h.dueDate < todayStr);
  const soonHw = homeworkItems.filter(
    (h) => !h.completed && h.dueDate >= todayStr && h.dueDate <= addDays(todayStr, 2)
  );
  if (overdueHw.length > 0) {
    alerts.push({
      id: `hw-overdue-${overdueHw.length}-${todayStr}`,
      type: 'danger',
      title: 'Overdue homework',
      message: `${overdueHw.length} homework assignment${overdueHw.length > 1 ? 's are' : ' is'} past due (${overdueHw[0].title}).`,
      ruleExplanation: `Rule: Incomplete homework item has dueDate < ${todayStr}.`,
      actionLabel: 'Open Homework',
      targetSection: 'homework',
    });
  } else if (soonHw.length > 0) {
    alerts.push({
      id: `hw-soon-${soonHw.length}-${todayStr}`,
      type: 'warning',
      title: 'Upcoming homework deadline',
      message: `${soonHw.length} homework item${soonHw.length > 1 ? 's are' : ' is'} due soon (${soonHw[0].title} on ${soonHw[0].dueDate}).`,
      ruleExplanation: `Rule: Incomplete homework item due within 48 hours of ${todayStr}.`,
      actionLabel: 'View Homework',
      targetSection: 'homework',
    });
  }

  // 5. Upcoming Exam Prep countdown alert (within 14 days)
  const upcomingExamPreps = examPrepPlans
    .map((ex) => ({
      ex,
      daysLeft: daysBetween(todayStr, ex.examDate),
      pendingChapters: ex.chapters.filter((c) => !c.completed).length,
    }))
    .filter((x) => x.daysLeft >= 0 && x.daysLeft <= 14)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (upcomingExamPreps.length > 0) {
    const nextEx = upcomingExamPreps[0];
    alerts.push({
      id: `exam-countdown-${nextEx.ex.id}-${nextEx.daysLeft}`,
      type: nextEx.daysLeft <= 3 ? 'danger' : 'warning',
      title: `${nextEx.ex.examName} in ${nextEx.daysLeft} day${nextEx.daysLeft === 1 ? '' : 's'}`,
      message: `${nextEx.ex.subjectName} exam on ${nextEx.ex.examDate} (${nextEx.pendingChapters} syllabus chapter${nextEx.pendingChapters === 1 ? '' : 's'} pending).`,
      ruleExplanation: `Rule: Upcoming exam roadmap scheduled within 14 days of ${todayStr}.`,
      actionLabel: 'Open Exams Centre',
      targetSection: 'exams',
    });
  }

  // 6. Subject attention balance alert (7-day window)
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

  // 7. Overdue planner tasks alert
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

  // 8. Low-confidence subject alert (avg confidence < 3.0 across logged sessions)
  const lowConfidence = stats
    .filter((s) => s.totalSessions > 0 && s.averageConfidence !== null && s.averageConfidence < 3)
    .sort((a, b) => (a.averageConfidence ?? 5) - (b.averageConfidence ?? 5));
  if (lowConfidence.length > 0) {
    const weakest = lowConfidence[0];
    alerts.push({
      id: `low-conf-${weakest.subject.id}-${(weakest.averageConfidence ?? 0).toFixed(1)}`,
      type: 'warning',
      title: `Low confidence in ${weakest.subject.name}`,
      message: `Average confidence is ${(weakest.averageConfidence ?? 0).toFixed(1)}/5 across ${weakest.totalSessions} session${weakest.totalSessions === 1 ? '' : 's'}. Schedule a focused revision block.`,
      ruleExplanation: `Rule: Triggered when a studied subject's mean session confidence drops below 3.0 / 5.0.`,
      actionLabel: 'Schedule Revision',
      targetSection: 'revisions',
    });
  }

  // 9. Study streak reminder (studied yesterday / streak active, 0 minutes logged today)
  const todayMins = computeTodayMinutes(studyLogs, todayStr);
  const yesterdayStr = addDays(todayStr, -1);
  const studiedYesterday = studyLogs.some((l) => l.date === yesterdayStr && l.minutes > 0);
  const currentStreak = computeStudyStreak(studyLogs, todayStr);
  if (todayMins === 0 && studiedYesterday) {
    alerts.push({
      id: `streak-reminder-${todayStr}-${currentStreak}`,
      type: 'info',
      title: 'Keep your study streak alive',
      message:
        currentStreak >= 2
          ? `You're on a ${currentStreak}-day streak, with 0 minutes logged today. A quick 15-minute session keeps your momentum going.`
          : `You studied yesterday — log a short session today to build a 2-day streak.`,
      ruleExplanation: `Rule: Triggered when you logged study time on ${yesterdayStr} but have 0 minutes logged on ${todayStr}.`,
      actionLabel: 'Start Focus Timer',
      targetSection: 'focus',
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
  category?: 'Consistency' | 'Volume' | 'Mastery' | 'Focus' | 'Planning';
  currentValue?: number;
  targetValue?: number;
}

export function computeBadges(params: {
  studyLogs: StudyEntry[];
  focusSessions: FocusSessionRecord[];
  revisions: RevisionItem[];
  exams: ExamRecord[];
  plannerTasks: PlannerTask[];
  weeklyGoalHours: number;
  todayStr?: string;
}): AchievementBadge[] {
  const { studyLogs, focusSessions, revisions, exams, plannerTasks, weeklyGoalHours } = params;
  const todayStr = params.todayStr || getTodayStr();
  const totalMinutes = studyLogs.reduce((a, b) => a + b.minutes, 0);
  const streak = computeStudyStreak(studyLogs, todayStr);
  const revCompletedCount = revisions.reduce((a, r) => a + r.history.length, 0);
  const completedFocus = focusSessions.filter((f) => f.mode === 'focus').length;
  const completedTasks = plannerTasks.filter((t) => t.completed).length;
  const completedExams = exams.filter((e) => e.attempts.length > 0).length;
  const weekly = computeWeeklyProgress(studyLogs, weeklyGoalHours, todayStr);

  // Active unique calendar days in the last 14 days (including today)
  const last14Start = addDays(todayStr, -13);
  const activeDaysLast14 = new Set(
    studyLogs.filter((l) => l.minutes > 0 && l.date >= last14Start && l.date <= todayStr).map((l) => l.date)
  ).size;

  const mathSessions = studyLogs.filter((l) => /math|algebra|geometry|calculus|trig|stat/i.test(l.subjectName)).length;

  return [
    {
      id: 'badge-first-log',
      title: 'First Step',
      description: 'Log your very first study session in StudySprint.',
      unlocked: studyLogs.length >= 1,
      progressText: `${Math.min(1, studyLogs.length)} / 1 session`,
      category: 'Consistency',
      currentValue: Math.min(1, studyLogs.length),
      targetValue: 1,
    },
    {
      id: 'badge-knowledge-seeker',
      title: 'Knowledge Seeker',
      description: 'Complete 10 logged study sessions across any subjects.',
      unlocked: studyLogs.length >= 10,
      progressText: `${Math.min(10, studyLogs.length)} / 10 sessions`,
      category: 'Volume',
      currentValue: Math.min(10, studyLogs.length),
      targetValue: 10,
    },
    {
      id: 'badge-math-explorer',
      title: 'Math Explorer',
      description: 'Complete 3 Mathematics study sessions to build problem-solving depth.',
      unlocked: mathSessions >= 3,
      progressText: `${Math.min(3, mathSessions)} / 3 sessions`,
      category: 'Mastery',
      currentValue: Math.min(3, mathSessions),
      targetValue: 3,
    },
    {
      id: 'badge-streak-5',
      title: '5-Day Study Streak',
      description: 'Study on 5 consecutive calendar days without breaking momentum.',
      unlocked: streak >= 5,
      progressText: `${Math.min(5, streak)} / 5 days`,
      category: 'Consistency',
      currentValue: Math.min(5, streak),
      targetValue: 5,
    },
    {
      id: 'badge-weekly-goal',
      title: 'Goal Crusher',
      description: 'Complete 100% of your configured weekly study-hour target.',
      unlocked: weekly.isGoalMet && studyLogs.length > 0,
      progressText: `${weekly.percentage}% of ${weekly.targetHours.toFixed(1)}h target`,
      category: 'Volume',
      currentValue: Math.min(100, weekly.percentage),
      targetValue: 100,
    },
    {
      id: 'badge-consistency-champion',
      title: 'Consistency Builder',
      description: 'Log active study sessions on at least 10 of the last 14 calendar days.',
      unlocked: activeDaysLast14 >= 10,
      progressText: `${Math.min(10, activeDaysLast14)} / 10 active days`,
      category: 'Consistency',
      currentValue: Math.min(10, activeDaysLast14),
      targetValue: 10,
    },
    {
      id: 'badge-rev-5',
      title: 'Revision Master',
      description: 'Complete 5 spaced-repetition revision rounds.',
      unlocked: revCompletedCount >= 5,
      progressText: `${Math.min(5, revCompletedCount)} / 5 revisions`,
      category: 'Mastery',
      currentValue: Math.min(5, revCompletedCount),
      targetValue: 5,
    },
    {
      id: 'badge-focus-5',
      title: 'Focus Champion',
      description: 'Complete 5 timed Focus Mode Pomodoro sessions.',
      unlocked: completedFocus >= 5,
      progressText: `${Math.min(5, completedFocus)} / 5 sessions`,
      category: 'Focus',
      currentValue: Math.min(5, completedFocus),
      targetValue: 5,
    },
    {
      id: 'badge-streak-7',
      title: '7-Day Momentum',
      description: 'Maintain a 7-day consecutive study streak.',
      unlocked: streak >= 7,
      progressText: `${Math.min(7, streak)} / 7 days`,
      category: 'Consistency',
      currentValue: Math.min(7, streak),
      targetValue: 7,
    },
    {
      id: 'badge-10-hours',
      title: '10-Hour Scholar',
      description: 'Accumulate 10 total hours of logged study.',
      unlocked: totalMinutes >= 600,
      progressText: `${(totalMinutes / 60).toFixed(1)} / 10.0 hrs`,
      category: 'Volume',
      currentValue: Math.min(600, totalMinutes),
      targetValue: 600,
    },
    {
      id: 'badge-planner-10',
      title: 'Plan Finisher',
      description: 'Complete 10 planned tasks in Study Planner.',
      unlocked: completedTasks >= 10,
      progressText: `${Math.min(10, completedTasks)} / 10 tasks`,
      category: 'Planning',
      currentValue: Math.min(10, completedTasks),
      targetValue: 10,
    },
    {
      id: 'badge-exam-1',
      title: 'Exam Ready',
      description: 'Submit an assessment attempt in Test Center.',
      unlocked: completedExams >= 1,
      progressText: `${Math.min(1, completedExams)} / 1 test`,
      category: 'Mastery',
      currentValue: Math.min(1, completedExams),
      targetValue: 1,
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
      tokens.push({ type: 'op', value: 'u%' });
      i++;
      continue;
    }
    if (['+', '-', '*', '/', '^'].includes(ch)) {
      const prev = tokens[tokens.length - 1];
      if (ch === '-' && (!prev || prev.type === 'op' || prev.type === 'lparen')) {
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

export interface QuestionEvalResult {
  answered: boolean;
  isAutoGradable: boolean;
  isCorrect: boolean | null;
  marksAwarded: number;
  status: 'correct' | 'incorrect' | 'unattempted' | 'manual';
}

export function evaluateQuestionAttempt(
  q: AssessmentQuestion,
  rawAnswer: string | number | undefined,
  manualMark?: number
): QuestionEvalResult {
  if (q.type === 'mcq' || q.type === 'true_false') {
    const answered = typeof rawAnswer === 'number' && Number.isInteger(rawAnswer);
    if (!answered) {
      return { answered: false, isAutoGradable: true, isCorrect: false, marksAwarded: 0, status: 'unattempted' };
    }
    const ok = typeof q.correctIndex === 'number' && rawAnswer === q.correctIndex;
    return {
      answered: true,
      isAutoGradable: true,
      isCorrect: ok,
      marksAwarded: ok ? q.marks : 0,
      status: ok ? 'correct' : 'incorrect',
    };
  }

  const textAns = rawAnswer !== undefined && rawAnswer !== null ? String(rawAnswer).trim() : '';
  const answered = textAns.length > 0;

  if (q.type === 'fill_blank') {
    if (!answered) {
      return { answered: false, isAutoGradable: true, isCorrect: false, marksAwarded: 0, status: 'unattempted' };
    }
    const normalized = textAns.toLowerCase().replace(/\s+/g, ' ');
    const validKeys = String(q.answerKey || '')
      .split('|')
      .map((k) => k.trim().toLowerCase().replace(/\s+/g, ' '))
      .filter(Boolean);
    const ok = validKeys.includes(normalized);
    return {
      answered: true,
      isAutoGradable: true,
      isCorrect: ok,
      marksAwarded: ok ? q.marks : 0,
      status: ok ? 'correct' : 'incorrect',
    };
  }

  if (q.type === 'numerical') {
    if (!answered) {
      return { answered: false, isAutoGradable: true, isCorrect: false, marksAwarded: 0, status: 'unattempted' };
    }
    const parseNum = (s: string) => {
      const m = s.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
      return m ? Number(m[0]) : NaN;
    };
    const stuVal = parseNum(textAns);
    const keyVal = parseNum(String(q.answerKey || ''));
    const tol = typeof q.numericTolerance === 'number' ? q.numericTolerance : 0.01;
    const ok = Number.isFinite(stuVal) && Number.isFinite(keyVal) && Math.abs(stuVal - keyVal) <= tol;
    return {
      answered: true,
      isAutoGradable: true,
      isCorrect: ok,
      marksAwarded: ok ? q.marks : 0,
      status: ok ? 'correct' : 'incorrect',
    };
  }

  if (q.type === 'short') {
    if (!answered) {
      return { answered: false, isAutoGradable: true, isCorrect: false, marksAwarded: 0, status: 'unattempted' };
    }
    if (q.answerKey && q.answerKey.trim()) {
      const normalized = textAns.toLowerCase();
      const validKeys = q.answerKey
        .split('|')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      const ok = validKeys.some((k) => normalized === k || normalized.includes(k));
      return {
        answered: true,
        isAutoGradable: true,
        isCorrect: ok,
        marksAwarded: ok ? q.marks : 0,
        status: ok ? 'correct' : 'incorrect',
      };
    }
    const awarded = Math.max(0, Math.min(q.marks, manualMark ?? 0));
    return { answered: true, isAutoGradable: false, isCorrect: null, marksAwarded: awarded, status: 'manual' };
  }

  // long answer
  const awarded = Math.max(0, Math.min(q.marks, manualMark ?? 0));
  return {
    answered,
    isAutoGradable: false,
    isCorrect: null,
    marksAwarded: answered ? awarded : 0,
    status: answered ? 'manual' : 'unattempted',
  };
}

export function gradeExamAttempt(
  questions: AssessmentQuestion[],
  answers: Record<string, string | number>,
  existingManualMarks: Record<string, number> = {}
) {
  let autoMarks = 0;
  const manualMarks: Record<string, number> = {};
  let maxMarks = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;
  let manualQuestionCount = 0;

  questions.forEach((q) => {
    maxMarks += q.marks;
    const res = evaluateQuestionAttempt(q, answers[q.id], existingManualMarks[q.id]);
    if (res.isAutoGradable) {
      autoMarks += res.marksAwarded;
      if (res.status === 'correct') correctCount += 1;
      else if (res.status === 'incorrect') wrongCount += 1;
      else unattemptedCount += 1;
    } else {
      manualQuestionCount += 1;
      manualMarks[q.id] = res.marksAwarded;
      if (!res.answered) unattemptedCount += 1;
    }
  });

  const manualSum = Object.values(manualMarks).reduce((s, v) => s + v, 0);
  const totalMarksAwarded = Math.min(maxMarks, autoMarks + manualSum);

  return {
    autoMarks,
    manualMarks,
    totalMarksAwarded,
    maxMarks,
    correctCount,
    wrongCount,
    unattemptedCount,
    manualQuestionCount,
  };
}

export function computeGradeFromPercent(
  percent: number,
  gradingScale: GradeBand[] = DEFAULT_GRADING_SCALE
): GradeBand {
  const scale = gradingScale.length > 0 ? [...gradingScale].sort((a, b) => b.minPercent - a.minPercent) : DEFAULT_GRADING_SCALE;
  const found = scale.find((band) => percent >= band.minPercent);
  return found || scale[scale.length - 1];
}

export interface MarksheetSubjectRow {
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  maxMarks: number;
  marksObtained: number | null;
  percentage: number | null;
  grade: string;
  gradeColor: string;
  status: 'Evaluated' | 'Unattempted' | 'Absent / Not Tested';
  questionCount: number;
  correctCount: number;
  wrongCount: number;
}

export interface ComputedMarksheet {
  examId: string;
  attemptId: string;
  examTitle: string;
  examDate: string;
  schoolName: string;
  studentName: string;
  studentClass: string;
  section: string;
  rollNumber: string;
  academicSession: string;
  subjectRows: MarksheetSubjectRow[];
  totalMaxMarks: number;
  totalMarksObtained: number;
  overallPercent: number;
  overallGrade: GradeBand;
  resultStatus: 'PASS' | 'NEEDS IMPROVEMENT';
  hasPendingManualQuestions: boolean;
  highestSubject: MarksheetSubjectRow | null;
  weakestSubject: MarksheetSubjectRow | null;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  timeSpentSeconds: number;
  coveredChapters: string[];
  excludedChapters: string[];
  gradingScaleUsed: GradeBand[];
}

export function buildMarksheetData(params: {
  exam: ExamRecord;
  attempt: ExamAttempt;
  profile: StudentProfile;
  subjects: SubjectItem[];
}): ComputedMarksheet {
  const { exam, attempt, profile, subjects } = params;
  const scale = profile.gradingScale && profile.gradingScale.length > 0 ? profile.gradingScale : DEFAULT_GRADING_SCALE;

  // Determine subject IDs actually represented in this exam (allocations + questions)
  const subjectIdOrder: string[] = [];
  exam.subjectAllocations.forEach((a) => {
    if (a.subjectId && !subjectIdOrder.includes(a.subjectId)) subjectIdOrder.push(a.subjectId);
  });
  exam.questions.forEach((q) => {
    if (q.subjectId && !subjectIdOrder.includes(q.subjectId)) subjectIdOrder.push(q.subjectId);
  });

  let totalCorrect = 0;
  let totalWrong = 0;
  let totalUnattempted = 0;
  let hasPendingManualQuestions = false;

  const subjectRows: MarksheetSubjectRow[] = subjectIdOrder.map((subId) => {
    const subObj = subjects.find((s) => s.id === subId);
    const subQs = exam.questions.filter((q) => q.subjectId === subId);
    const alloc = exam.subjectAllocations.find((a) => a.subjectId === subId);
    const qMax = subQs.reduce((s, q) => s + q.marks, 0);
    const maxMarks = qMax > 0 ? qMax : alloc?.maxMarks || 0;

    if (subQs.length === 0) {
      return {
        subjectId: subId,
        subjectName: subObj?.name || 'Subject',
        subjectColor: subObj?.color || '#6366F1',
        maxMarks,
        marksObtained: null,
        percentage: null,
        grade: '—',
        gradeColor: '#64748B',
        status: 'Absent / Not Tested',
        questionCount: 0,
        correctCount: 0,
        wrongCount: 0,
      };
    }

    let obtained = 0;
    let answeredInSub = 0;
    let cCount = 0;
    let wCount = 0;

    subQs.forEach((q) => {
      const res = evaluateQuestionAttempt(q, attempt.answers[q.id], attempt.manualMarks[q.id]);
      obtained += res.marksAwarded;
      if (res.answered) answeredInSub += 1;
      else totalUnattempted += 1;

      if (res.status === 'correct') {
        cCount += 1;
        totalCorrect += 1;
      } else if (res.status === 'incorrect') {
        wCount += 1;
        totalWrong += 1;
      } else if (res.status === 'manual') {
        if (attempt.manualMarks[q.id] === undefined) {
          hasPendingManualQuestions = true;
        }
      }
    });

    if (answeredInSub === 0) {
      return {
        subjectId: subId,
        subjectName: subObj?.name || 'Subject',
        subjectColor: subObj?.color || '#6366F1',
        maxMarks,
        marksObtained: 0,
        percentage: 0,
        grade: computeGradeFromPercent(0, scale).label,
        gradeColor: '#EF4444',
        status: 'Unattempted',
        questionCount: subQs.length,
        correctCount: 0,
        wrongCount: 0,
      };
    }

    const pct = maxMarks > 0 ? Math.round((obtained / maxMarks) * 100) : 0;
    const band = computeGradeFromPercent(pct, scale);
    return {
      subjectId: subId,
      subjectName: subObj?.name || 'Subject',
      subjectColor: subObj?.color || '#6366F1',
      maxMarks,
      marksObtained: obtained,
      percentage: pct,
      grade: band.label,
      gradeColor: band.colorHex,
      status: 'Evaluated',
      questionCount: subQs.length,
      correctCount: cCount,
      wrongCount: wCount,
    };
  });

  const evaluatedRows = subjectRows.filter((r) => r.marksObtained !== null && r.percentage !== null);
  const sortedByPct = [...evaluatedRows].sort((a, b) => (b.percentage || 0) - (a.percentage || 0));
  const highestSubject = sortedByPct[0] || null;
  const weakestSubject = sortedByPct.length > 1 ? sortedByPct[sortedByPct.length - 1] : null;

  const totalMaxMarks = attempt.maxMarks;
  const totalMarksObtained = attempt.totalMarksAwarded;
  const overallPercent = totalMaxMarks > 0 ? Math.round((totalMarksObtained / totalMaxMarks) * 100) : 0;
  const overallGrade = computeGradeFromPercent(overallPercent, scale);
  const passThreshold = Math.min(...scale.filter((b) => b.label !== 'E').map((b) => b.minPercent), 33);

  const chapterSet = new Set<string>(exam.coveredChapters || []);
  exam.questions.forEach((q) => {
    if (q.chapter && q.chapter.trim()) chapterSet.add(q.chapter.trim());
  });

  return {
    examId: exam.id,
    attemptId: attempt.id,
    examTitle: exam.title,
    examDate: exam.date,
    schoolName: profile.schoolName?.trim() || profile.school?.trim() || 'StudySprint Academy (Configurable)',
    studentName: profile.name || 'Student',
    studentClass: profile.studentClass,
    section: profile.section?.trim() || '—',
    rollNumber: profile.rollNumber?.trim() || '—',
    academicSession: profile.academicSession?.trim() || '2026–27',
    subjectRows,
    totalMaxMarks,
    totalMarksObtained,
    overallPercent,
    overallGrade,
    resultStatus: overallPercent >= passThreshold ? 'PASS' : 'NEEDS IMPROVEMENT',
    hasPendingManualQuestions,
    highestSubject,
    weakestSubject,
    correctCount: totalCorrect,
    wrongCount: totalWrong,
    unattemptedCount: totalUnattempted,
    timeSpentSeconds: attempt.timeSpentSeconds,
    coveredChapters: Array.from(chapterSet),
    excludedChapters: exam.excludedChapters || [],
    gradingScaleUsed: [...scale].sort((a, b) => b.minPercent - a.minPercent),
  };
}

export function computeDailyQuizStreak(
  attempts: DailyQuizAttempt[],
  todayStr: string = getTodayStr()
): number {
  if (attempts.length === 0) return 0;
  const dates = new Set(attempts.map((a) => a.date));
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

export interface LearningTimelineItem {
  id: string;
  date: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  chapter: string;
  topic: string;
  startTime?: string;
  endTime?: string;
  minutes: number;
  confidence?: number;
  category: 'study' | 'practice' | 'test' | 'daily_quiz';
  notes?: string;
}

export interface SubjectTimeBreakdown {
  subject: SubjectItem;
  studyMinutes: number;
  practiceMinutes: number;
  testMinutes: number;
  quizMinutes: number;
  totalMinutes: number;
  chapters: { chapter: string; minutes: number; lastDate: string }[];
}

export function computeSubjectLearningTimeBreakdown(params: {
  subjects: SubjectItem[];
  studyLogs: StudyEntry[];
  exams: ExamRecord[];
  dailyQuizAttempts: DailyQuizAttempt[];
}): {
  bySubject: SubjectTimeBreakdown[];
  timeline: LearningTimelineItem[];
} {
  const { subjects, studyLogs, exams, dailyQuizAttempts } = params;
  const subMap = new Map<string, SubjectItem>();
  subjects.forEach((s) => subMap.set(s.id, s));

  const timeline: LearningTimelineItem[] = [];
  const agg = new Map<
    string,
    {
      studyMinutes: number;
      practiceMinutes: number;
      testMinutes: number;
      quizMinutes: number;
      chapters: Map<string, { minutes: number; lastDate: string }>;
    }
  >();

  const ensureSub = (id: string) => {
    if (!agg.has(id)) {
      agg.set(id, {
        studyMinutes: 0,
        practiceMinutes: 0,
        testMinutes: 0,
        quizMinutes: 0,
        chapters: new Map(),
      });
    }
    return agg.get(id)!;
  };

  studyLogs.forEach((log) => {
    const bucket = ensureSub(log.subjectId);
    const cat = log.activityType === 'practice' ? 'practice' : 'study';
    if (cat === 'practice') bucket.practiceMinutes += log.minutes;
    else bucket.studyMinutes += log.minutes;

    const chap = log.chapter?.trim() || log.topic;
    const prevChap = bucket.chapters.get(chap);
    bucket.chapters.set(chap, {
      minutes: (prevChap?.minutes || 0) + log.minutes,
      lastDate: !prevChap || log.date > prevChap.lastDate ? log.date : prevChap.lastDate,
    });

    const sub = subMap.get(log.subjectId);
    timeline.push({
      id: log.id,
      date: log.date,
      subjectId: log.subjectId,
      subjectName: sub?.name || log.subjectName,
      subjectColor: sub?.color || '#6366F1',
      chapter: log.chapter?.trim() || 'General',
      topic: log.topic,
      startTime: log.startTime,
      endTime: log.endTime,
      minutes: log.minutes,
      confidence: log.confidence,
      category: cat,
      notes: log.notes,
    });
  });

  exams.forEach((exam) => {
    exam.attempts.forEach((att) => {
      const attDate = new Date(att.submittedAt).toISOString().slice(0, 10);
      const mins = Math.max(1, Math.round(att.timeSpentSeconds / 60));
      const subCounts = new Map<string, number>();
      exam.questions.forEach((q) => {
        subCounts.set(q.subjectId, (subCounts.get(q.subjectId) || 0) + 1);
      });
      const totalQ = Math.max(1, exam.questions.length);
      subCounts.forEach((count, sId) => {
        const shareMins = Math.max(1, Math.round((mins * count) / totalQ));
        const bucket = ensureSub(sId);
        bucket.testMinutes += shareMins;
        const sub = subMap.get(sId);
        timeline.push({
          id: `${att.id}-${sId}`,
          date: attDate,
          subjectId: sId,
          subjectName: sub?.name || 'Subject',
          subjectColor: sub?.color || '#6366F1',
          chapter: exam.coveredChapters?.[0] || 'Assessment',
          topic: exam.title,
          minutes: shareMins,
          category: 'test',
        });
      });
    });
  });

  dailyQuizAttempts.forEach((dq) => {
    const mins = Math.max(1, Math.round(dq.timeSpentSeconds / 60));
    const bucket = ensureSub(dq.subjectId);
    bucket.quizMinutes += mins;
    const sub = subMap.get(dq.subjectId);
    timeline.push({
      id: dq.id,
      date: dq.date,
      subjectId: dq.subjectId,
      subjectName: sub?.name || dq.subjectName,
      subjectColor: sub?.color || '#06B6D4',
      chapter: dq.topic || 'Daily Quiz',
      topic: `Daily Quiz (${dq.mode})`,
      minutes: mins,
      category: 'daily_quiz',
    });
  });

  const bySubject: SubjectTimeBreakdown[] = subjects.map((sub) => {
    const b = agg.get(sub.id);
    const studyMinutes = b?.studyMinutes || 0;
    const practiceMinutes = b?.practiceMinutes || 0;
    const testMinutes = b?.testMinutes || 0;
    const quizMinutes = b?.quizMinutes || 0;
    const chapters = b
      ? Array.from(b.chapters.entries())
          .map(([chapter, info]) => ({ chapter, ...info }))
          .sort((a, c) => c.minutes - a.minutes)
      : [];
    return {
      subject: sub,
      studyMinutes,
      practiceMinutes,
      testMinutes,
      quizMinutes,
      totalMinutes: studyMinutes + practiceMinutes + testMinutes + quizMinutes,
      chapters,
    };
  });

  timeline.sort((a, b) => b.date.localeCompare(a.date));
  return { bySubject, timeline };
}

