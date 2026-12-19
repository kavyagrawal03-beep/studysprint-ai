import {
  ExamRecord,
  FocusSessionRecord,
  PlannerTask,
  RevisionItem,
  StudentProfile,
  StudyEntry,
  SubjectItem,
} from '../types/studysprint';
import {
  computeStudyStreak,
  computeSubjectStats,
  computeWeeklyProgress,
} from './analytics';
import { addDays, formatMinutes, getTodayStr } from './date';

export interface IntelligenceSuggestion {
  id: string;
  category: 'Weak Subject' | 'Revision' | 'Habit' | 'Goal' | 'Topic' | 'Consistency';
  priority: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  actionLabel: string;
  targetSection:
    | 'dashboard'
    | 'history'
    | 'planner'
    | 'focus'
    | 'revisions'
    | 'analytics'
    | 'subjects'
    | 'achievements';
}

export interface StudyIntelligenceReport {
  engineLabel: string;
  generatedForDate: string;
  hasData: boolean;
  weakSubjects: {
    subjectId: string;
    name: string;
    color: string;
    avgConfidence: number | null;
    daysSinceLastStudied: number | null;
    weeklyMinutes: number;
    reason: string;
  }[];
  strongestSubjectName: string | null;
  weeklyComparison: {
    currentMinutes: number;
    previousMinutes: number;
    deltaMinutes: number;
    deltaPercent: number | null;
    targetMinutes: number;
    dailyPaceNeededMinutes: number;
    summary: string;
  };
  consistency: {
    streakDays: number;
    activeDaysLast14: number;
    avgSessionMinutes: number;
    rating: 'Getting Started' | 'Building' | 'Steady' | 'Strong';
    note: string;
  };
  habits: {
    preferredDurationMinutes: number;
    topSubjectSharePercent: number;
    focusLoggedCount: number;
    avgConfidence: number | null;
    summary: string;
  };
  topicImprovements: {
    subjectName: string;
    topic: string;
    avgConfidence: number;
    sessions: number;
  }[];
  revisionRecommendations: {
    id: string;
    subjectName: string;
    topic: string;
    nextDueDate: string;
    urgency: 'overdue' | 'due-today' | 'upcoming';
  }[];
  suggestions: IntelligenceSuggestion[];
}

export interface IntelligenceInput {
  profile: StudentProfile;
  subjects: SubjectItem[];
  studyLogs: StudyEntry[];
  revisions: RevisionItem[];
  plannerTasks: PlannerTask[];
  exams: ExamRecord[];
  focusSessions: FocusSessionRecord[];
  todayStr?: string;
}

/**
 * Deterministic, transparent rule-based local intelligence engine.
 * Computes every insight exclusively from real user records saved in the browser.
 * Never fabricates numbers or pretends to call an external LLM.
 */
export function buildStudyIntelligenceReport(input: IntelligenceInput): StudyIntelligenceReport {
  const { profile, subjects, studyLogs, revisions, plannerTasks, exams, focusSessions } = input;
  const todayStr = input.todayStr || getTodayStr();
  const activeSubjects = subjects.filter((s) => !s.archived);
  const subjectNameMap = new Map(subjects.map((s) => [s.id, s.name]));
  const stats = computeSubjectStats(activeSubjects, studyLogs, revisions, exams, todayStr);
  const weekly = computeWeeklyProgress(studyLogs, profile.weeklyGoalHours, todayStr);
  const streak = computeStudyStreak(studyLogs, todayStr);

  // Rolling 7d vs previous 7d
  const prevStart = addDays(todayStr, -13);
  const prevEnd = addDays(todayStr, -7);
  const previousMinutes = studyLogs
    .filter((l) => l.date >= prevStart && l.date <= prevEnd)
    .reduce((sum, l) => sum + l.minutes, 0);
  const currentMinutes = weekly.completedMinutes;
  const deltaMinutes = currentMinutes - previousMinutes;
  const deltaPercent =
    previousMinutes > 0 ? Math.round((deltaMinutes / previousMinutes) * 100) : null;

  const targetMinutes = Math.round(profile.weeklyGoalHours * 60);
  const remainingMinutes = Math.max(0, targetMinutes - currentMinutes);
  const dailyPaceNeededMinutes = Math.ceil(remainingMinutes / 7);

  // Active days in last 14
  const activeDaysLast14 = new Set(
    studyLogs
      .filter((l) => l.minutes > 0 && l.date >= prevStart && l.date <= todayStr)
      .map((l) => l.date)
  ).size;

  const totalMinutes = studyLogs.reduce((s, l) => s + l.minutes, 0);
  const avgSessionMinutes = studyLogs.length > 0 ? Math.round(totalMinutes / studyLogs.length) : 0;

  let consistencyRating: StudyIntelligenceReport['consistency']['rating'] = 'Getting Started';
  let consistencyNote = 'Log your first few study sessions to unlock habit and rhythm analysis.';
  if (studyLogs.length > 0) {
    if (streak >= 7 || activeDaysLast14 >= 10) {
      consistencyRating = 'Strong';
      consistencyNote = `You studied ${activeDaysLast14} of the last 14 days with a ${streak}-day streak.`;
    } else if (streak >= 3 || activeDaysLast14 >= 6) {
      consistencyRating = 'Steady';
      consistencyNote = `Active on ${activeDaysLast14} of the last 14 days. Keep short daily check-ins going.`;
    } else {
      consistencyRating = 'Building';
      consistencyNote = `Active on ${activeDaysLast14} of the last 14 days. Try short 25-minute blocks to stabilize your routine.`;
    }
  }

  // Weak subjects detection (low confidence, inactivity >= 3d, or low weekly share)
  const totalWeeklyMins = stats.reduce((s, x) => s + x.weeklyMinutes, 0);
  const weakSubjects = stats
    .map((s) => {
      const reasons: string[] = [];
      let score = 0;
      if (s.averageConfidence !== null && s.averageConfidence < 3.2) {
        reasons.push(`avg confidence ${s.averageConfidence.toFixed(1)}/5`);
        score += (3.5 - s.averageConfidence) * 30;
      }
      if (s.daysSinceLastStudied !== null && s.daysSinceLastStudied >= 3) {
        reasons.push(`${s.daysSinceLastStudied}d gap`);
        score += Math.min(40, s.daysSinceLastStudied * 4);
      } else if (s.totalSessions === 0 && studyLogs.length > 0) {
        reasons.push('no sessions logged yet');
        score += 24;
      }
      if (totalWeeklyMins > 0 && activeSubjects.length >= 2) {
        const share = (s.weeklyMinutes / totalWeeklyMins) * 100;
        const equalShare = 100 / activeSubjects.length;
        if (share < equalShare * 0.5) {
          reasons.push(`only ${Math.round(share)}% of weekly time`);
          score += 18;
        }
      }
      return {
        subjectId: s.subject.id,
        name: s.subject.name,
        color: s.subject.color,
        avgConfidence: s.averageConfidence,
        daysSinceLastStudied: s.daysSinceLastStudied,
        weeklyMinutes: s.weeklyMinutes,
        reason: reasons.join(' · '),
        score,
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ score: _score, ...rest }) => rest);

  // Strongest subject by weekly minutes (then avg confidence)
  const strongest = [...stats]
    .filter((s) => s.totalSessions > 0)
    .sort((a, b) => {
      if (b.weeklyMinutes !== a.weeklyMinutes) return b.weeklyMinutes - a.weeklyMinutes;
      return (b.averageConfidence ?? 0) - (a.averageConfidence ?? 0);
    })[0];

  // Topic-level confidence analysis
  const topicBuckets = new Map<
    string,
    { subjectName: string; topic: string; sum: number; count: number }
  >();
  for (const log of studyLogs) {
    const cleanTopic = log.topic.trim();
    if (!cleanTopic || !log.confidence) continue;
    const key = `${log.subjectName.toLowerCase()}::${cleanTopic.toLowerCase()}`;
    const prev = topicBuckets.get(key) || {
      subjectName: log.subjectName,
      topic: cleanTopic,
      sum: 0,
      count: 0,
    };
    prev.sum += log.confidence;
    prev.count += 1;
    topicBuckets.set(key, prev);
  }
  const topicImprovements = Array.from(topicBuckets.values())
    .map((b) => ({
      subjectName: b.subjectName,
      topic: b.topic,
      avgConfidence: b.sum / b.count,
      sessions: b.count,
    }))
    .filter((t) => t.avgConfidence <= 3.0)
    .sort((a, b) => a.avgConfidence - b.avgConfidence)
    .slice(0, 4);

  // Revision recommendations
  const revisionRecommendations = revisions
    .filter((r) => !r.completed)
    .map((r) => {
      const urgency: 'overdue' | 'due-today' | 'upcoming' =
        r.nextDueDate < todayStr
          ? 'overdue'
          : r.nextDueDate === todayStr
            ? 'due-today'
            : 'upcoming';
      return {
        id: r.id,
        subjectName: subjectNameMap.get(r.subjectId) || 'General',
        topic: r.topic,
        nextDueDate: r.nextDueDate,
        urgency,
      };
    })
    .filter((r) => r.urgency !== 'upcoming' || r.nextDueDate <= addDays(todayStr, 3))
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))
    .slice(0, 5);

  // Habits summary
  const confLogs = studyLogs.filter((l) => typeof l.confidence === 'number' && l.confidence > 0);
  const avgConfidence =
    confLogs.length > 0
      ? confLogs.reduce((s, l) => s + l.confidence, 0) / confLogs.length
      : null;
  const focusLoggedCount = focusSessions.filter((f) => f.mode === 'focus').length;
  const topSubjectSharePercent =
    totalWeeklyMins > 0 && strongest ? Math.round((strongest.weeklyMinutes / totalWeeklyMins) * 100) : 0;

  let weeklySummary = 'No study time recorded in the last 7 days yet.';
  if (currentMinutes > 0 || previousMinutes > 0) {
    const dir =
      deltaMinutes > 0
        ? `up ${formatMinutes(deltaMinutes)} vs previous 7 days`
        : deltaMinutes < 0
          ? `down ${formatMinutes(Math.abs(deltaMinutes))} vs previous 7 days`
          : 'matching the previous 7 days';
    weeklySummary = `${formatMinutes(currentMinutes)} logged over the last 7 days (${weekly.percentage}% of ${profile.weeklyGoalHours.toFixed(1)}h goal), ${dir}.`;
  }

  let habitSummary = 'Start logging sessions with confidence ratings to reveal your study patterns.';
  if (studyLogs.length > 0) {
    habitSummary = `Average session is ${avgSessionMinutes}m${avgConfidence !== null ? ` with ${avgConfidence.toFixed(1)}/5 mean confidence` : ''}${focusLoggedCount > 0 ? ` · ${focusLoggedCount} timed focus sessions completed` : ''}.`;
  }

  // Actionable ranked suggestions
  const suggestions: IntelligenceSuggestion[] = [];
  if (studyLogs.length === 0) {
    suggestions.push({
      id: 'start-first-session',
      category: 'Habit',
      priority: 'high',
      title: 'Log your first study session',
      detail: 'Add one real session (even 20 minutes) so StudySprint can track streaks, subject balance, and confidence trends.',
      actionLabel: 'Open Study Tracker',
      targetSection: 'history',
    });
  }
  const overdueRevs = revisionRecommendations.filter((r) => r.urgency === 'overdue');
  if (overdueRevs.length > 0) {
    suggestions.push({
      id: 'overdue-revs',
      category: 'Revision',
      priority: 'high',
      title: `Clear ${overdueRevs.length} overdue revision${overdueRevs.length === 1 ? '' : 's'}`,
      detail: `Start with "${overdueRevs[0].topic}" (${overdueRevs[0].subjectName}) to reinforce memory before the forgetting curve deepens.`,
      actionLabel: 'Open Revision Center',
      targetSection: 'revisions',
    });
  }
  if (weakSubjects.length > 0) {
    const w = weakSubjects[0];
    suggestions.push({
      id: `weak-${w.subjectId}`,
      category: 'Weak Subject',
      priority: 'high',
      title: `Rebalance ${w.name}`,
      detail: `${w.name} needs attention (${w.reason}). Schedule a short active-recall block this week.`,
      actionLabel: 'Plan Session',
      targetSection: 'planner',
    });
  }
  if (topicImprovements.length > 0) {
    const t = topicImprovements[0];
    suggestions.push({
      id: `topic-${t.topic}`,
      category: 'Topic',
      priority: 'medium',
      title: `Review "${t.topic}"`,
      detail: `Your confidence on ${t.topic} (${t.subjectName}) averages ${t.avgConfidence.toFixed(1)}/5 across ${t.sessions} session${t.sessions === 1 ? '' : 's'}.`,
      actionLabel: 'Open Revisions',
      targetSection: 'revisions',
    });
  }
  if (!weekly.isGoalMet && studyLogs.length > 0) {
    suggestions.push({
      id: 'goal-pace',
      category: 'Goal',
      priority: weekly.percentage < 45 ? 'high' : 'medium',
      title: `Target ~${formatMinutes(dailyPaceNeededMinutes)}/day to close the gap`,
      detail: `You need ${weekly.remainingHours.toFixed(1)}h more to hit your ${profile.weeklyGoalHours.toFixed(1)}h weekly goal.`,
      actionLabel: 'Start Focus Timer',
      targetSection: 'focus',
    });
  }
  const overdueTasks = plannerTasks.filter((t) => !t.completed && t.dueDate < todayStr);
  if (overdueTasks.length > 0) {
    suggestions.push({
      id: 'overdue-planner',
      category: 'Consistency',
      priority: 'medium',
      title: `Reschedule or finish ${overdueTasks.length} overdue task${overdueTasks.length === 1 ? '' : 's'}`,
      detail: `Earliest pending: "${overdueTasks[0].title}" (${subjectNameMap.get(overdueTasks[0].subjectId) || 'General'}). Keeping your planner realistic boosts completion.`,
      actionLabel: 'Open Planner',
      targetSection: 'planner',
    });
  }
  if (suggestions.length < 3 && studyLogs.length > 0) {
    suggestions.push({
      id: 'habit-checkin',
      category: 'Habit',
      priority: 'low',
      title: 'Keep your streak & review achievements',
      detail: `Current streak: ${streak} day${streak === 1 ? '' : 's'}. Check your progress toward unlocked badges and XP milestones.`,
      actionLabel: 'View Achievements',
      targetSection: 'achievements',
    });
  }

  return {
    engineLabel: 'Local Rule-Based Intelligence Engine',
    generatedForDate: todayStr,
    hasData: studyLogs.length > 0 || revisions.length > 0 || plannerTasks.length > 0,
    weakSubjects,
    strongestSubjectName: strongest?.subject.name ?? null,
    weeklyComparison: {
      currentMinutes,
      previousMinutes,
      deltaMinutes,
      deltaPercent,
      targetMinutes,
      dailyPaceNeededMinutes,
      summary: weeklySummary,
    },
    consistency: {
      streakDays: streak,
      activeDaysLast14,
      avgSessionMinutes,
      rating: consistencyRating,
      note: consistencyNote,
    },
    habits: {
      preferredDurationMinutes: avgSessionMinutes,
      topSubjectSharePercent,
      focusLoggedCount,
      avgConfidence,
      summary: habitSummary,
    },
    topicImprovements,
    revisionRecommendations,
    suggestions: suggestions.slice(0, 5),
  };
}

/**
 * Generates an honest, data-grounded conversational reply using the local
 * rule-based engine when no external Gemini API is connected (or on offline mode).
 */
export function answerWithLocalIntelligence(question: string, input: IntelligenceInput): string {
  const report = buildStudyIntelligenceReport(input);
  const q = question.toLowerCase();

  const header = `> **Local Rule-Based Intelligence Engine** *(offline analysis of your saved browser data — no external AI API call made)*\n\n`;

  if (/weak|struggl|worst|low|focus on|improv|behind/.test(q)) {
    if (report.weakSubjects.length === 0) {
      return (
        header +
        (report.hasData
          ? `Your active subjects look balanced right now with no major confidence gaps or multi-day inactivity flags. Keep logging confidence ratings after each session so weak topics surface early.`
          : `I don't see any study logs yet. Log a few sessions in **Study Tracker** with confidence ratings (1–5) and I'll pinpoint which subjects or topics need priority.`)
      );
    }
    const list = report.weakSubjects
      .map((s) => `- **${s.name}** — ${s.reason} (${formatMinutes(s.weeklyMinutes)} this week)`)
      .join('\n');
    const topics =
      report.topicImprovements.length > 0
        ? `\n\n**Topics with lowest confidence (≤ 3.0/5):**\n${report.topicImprovements
            .map((t) => `- ${t.topic} (*${t.subjectName}*, avg ${t.avgConfidence.toFixed(1)}/5)`)
            .join('\n')}`
        : '';
    return header + `Here are the subjects currently needing the most attention:\n\n${list}${topics}`;
  }

  if (/revis|forget|spaced|due/.test(q)) {
    if (report.revisionRecommendations.length === 0) {
      return (
        header +
        `No overdue or imminent spaced-repetition revisions are due in the next 3 days. Add completed topics to **Revision Center** to schedule automatic recall intervals.`
      );
    }
    return (
      header +
      `Here are your next recommended revisions:\n\n${report.revisionRecommendations
        .map(
          (r) =>
            `- **${r.topic}** (*${r.subjectName}*) — ${
              r.urgency === 'overdue'
                ? `Overdue (was ${r.nextDueDate})`
                : r.urgency === 'due-today'
                  ? 'Due today'
                  : `Upcoming (${r.nextDueDate})`
            }`
        )
        .join('\n')}`
    );
  }

  if (/week|report|progress|goal|summary|analytics|stat/.test(q)) {
    const wc = report.weeklyComparison;
    return (
      header +
      `### Weekly Study Summary (${report.generatedForDate})\n\n` +
      `- **Last 7 days:** ${formatMinutes(wc.currentMinutes)} (${Math.round((wc.currentMinutes / Math.max(1, wc.targetMinutes)) * 100)}% of ${input.profile.weeklyGoalHours.toFixed(1)}h goal)\n` +
      `- **Previous 7 days:** ${formatMinutes(wc.previousMinutes)} (${wc.deltaMinutes >= 0 ? '+' : '−'}${formatMinutes(Math.abs(wc.deltaMinutes))})\n` +
      `- **Streak:** ${report.consistency.streakDays} day${report.consistency.streakDays === 1 ? '' : 's'} · **Active days (14d):** ${report.consistency.activeDaysLast14}/14 (*${report.consistency.rating}*)\n` +
      `- **Daily pace for goal:** ~${formatMinutes(wc.dailyPaceNeededMinutes)}/day\n` +
      (report.strongestSubjectName ? `- **Most studied subject:** ${report.strongestSubjectName}\n` : '') +
      `\n${report.habits.summary}`
    );
  }

  // Default comprehensive study guidance grounded in actual data
  const topSuggestions = report.suggestions
    .slice(0, 3)
    .map((s) => `- **${s.title}:** ${s.detail}`)
    .join('\n');

  return (
    header +
    `Here is a live snapshot based on your saved StudySprint records:\n\n` +
    `- **Weekly progress:** ${report.weeklyComparison.summary}\n` +
    `- **Consistency:** ${report.consistency.rating} (${report.consistency.streakDays}-day streak, ${report.consistency.activeDaysLast14}/14 active days)\n` +
    (report.strongestSubjectName ? `- **Strongest focus area:** ${report.strongestSubjectName}\n` : '') +
    `\n**Recommended next steps:**\n${topSuggestions}\n\n` +
    `*Tip: Ask me about "weak subjects", "revisions due", or "weekly report" for targeted local analysis. Connect a Gemini API key on the server to unlock open-ended tutoring and explanations.*`
  );
}
