import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Compass, Lock, TrendingUp } from 'lucide-react';
import {
  ExamRecord,
  PlannerTask,
  RevisionItem,
  StudyEntry,
  SubjectItem,
} from '../types/studysprint';
import { SubjectStats } from '../utils/analytics';
import { formatMinutes } from '../utils/date';
import { AETHER_EASE, AnimatedProgressBar } from './MotionPrimitives';
import { SubjectMotif } from './SubjectMotif';

export interface KnowledgeJourneyMapProps {
  subjects: SubjectItem[];
  subjectStats: SubjectStats[];
  studyLogs: StudyEntry[];
  revisions: RevisionItem[];
  exams: ExamRecord[];
  plannerTasks: PlannerTask[];
  studyStreak: number;
  weeklyGoalPercent: number;
}

interface JourneyMilestone {
  id: string;
  label: string;
  caption: string;
  completed: boolean;
}

/**
 * Interactive visual learning journey map powered strictly by real saved browser records.
 * Displays progression milestones, per-subject mastery rings, topics completed vs remaining,
 * and revision / confidence growth.
 */
export const KnowledgeJourneyMap: React.FC<KnowledgeJourneyMapProps> = ({
  subjects,
  subjectStats,
  studyLogs,
  revisions,
  exams,
  plannerTasks,
  studyStreak,
  weeklyGoalPercent,
}) => {
  const activeSubjects = useMemo(() => subjects.filter((s) => !s.archived), [subjects]);
  const completedRevisionsCount = useMemo(
    () => revisions.reduce((sum, r) => sum + r.history.length, 0),
    [revisions]
  );
  const completedExamsCount = useMemo(
    () => exams.reduce((sum, e) => sum + e.attempts.length, 0),
    [exams]
  );
  const completedTasksCount = useMemo(
    () => plannerTasks.filter((t) => t.completed).length,
    [plannerTasks]
  );

  const milestones: JourneyMilestone[] = useMemo(
    () => [
      {
        id: 'ms-first',
        label: 'First Step',
        caption: studyLogs.length >= 1 ? `${studyLogs.length} logged` : 'Log 1 session',
        completed: studyLogs.length >= 1,
      },
      {
        id: 'ms-streak',
        label: '3-Day Rhythm',
        caption: `${Math.min(3, studyStreak)}/3 days`,
        completed: studyStreak >= 3,
      },
      {
        id: 'ms-ten',
        label: '10 Sessions',
        caption: `${Math.min(10, studyLogs.length)}/10 logged`,
        completed: studyLogs.length >= 10,
      },
      {
        id: 'ms-rev',
        label: 'Active Recall',
        caption: `${completedRevisionsCount} round${completedRevisionsCount === 1 ? '' : 's'}`,
        completed: completedRevisionsCount >= 1,
      },
      {
        id: 'ms-goal',
        label: 'Weekly Goal',
        caption: `${weeklyGoalPercent}% reached`,
        completed: weeklyGoalPercent >= 100 && studyLogs.length > 0,
      },
      {
        id: 'ms-exam',
        label: 'Exam Ready',
        caption: completedExamsCount >= 1 ? `${completedExamsCount} attempt` : 'Try a test',
        completed: completedExamsCount >= 1,
      },
    ],
    [studyLogs.length, studyStreak, completedRevisionsCount, weeklyGoalPercent, completedExamsCount]
  );

  const reachedCount = milestones.filter((m) => m.completed).length;
  const journeyPercent = Math.round((reachedCount / milestones.length) * 100);

  // Per-subject topics completed vs remaining (strictly matched from real logs & revisions)
  const subjectProgressRows = useMemo(() => {
    return activeSubjects.map((sub) => {
      const stat = subjectStats.find((s) => s.subject.id === sub.id);
      const syllabus = sub.chapters?.length ? sub.chapters : sub.topics || [];
      const touchedSet = new Set<string>();
      studyLogs
        .filter((l) => l.subjectId === sub.id)
        .forEach((l) => {
          if (l.chapter) touchedSet.add(l.chapter.trim().toLowerCase());
          if (l.topic) touchedSet.add(l.topic.trim().toLowerCase());
        });
      revisions
        .filter((r) => r.subjectId === sub.id && r.history.length > 0)
        .forEach((r) => touchedSet.add(r.topic.trim().toLowerCase()));

      const completedTopics = syllabus.filter((ch) =>
        touchedSet.has(ch.trim().toLowerCase())
      ).length;
      const totalTopics = syllabus.length;
      const topicPct =
        totalTopics > 0
          ? Math.round((completedTopics / totalTopics) * 100)
          : (stat?.totalSessions || 0) > 0
            ? Math.min(100, Math.round(((stat?.totalMinutes || 0) / 180) * 100))
            : 0;
      const confidence = stat?.averageConfidence ?? sub.confidenceRating ?? null;
      const revisedCount = revisions.filter((r) => r.subjectId === sub.id && r.history.length > 0).length;

      return {
        subject: sub,
        totalTopics,
        completedTopics,
        remainingTopics: Math.max(0, totalTopics - completedTopics),
        topicPct,
        weeklyMinutes: stat?.weeklyMinutes || 0,
        totalSessions: stat?.totalSessions || 0,
        confidence,
        revisedCount,
      };
    });
  }, [activeSubjects, subjectStats, studyLogs, revisions]);

  const totalSyllabus = subjectProgressRows.reduce((s, r) => s + r.totalTopics, 0);
  const totalTouched = subjectProgressRows.reduce((s, r) => s + r.completedTopics, 0);

  return (
    <section className="ss-card ss-study-pattern rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <Compass className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Knowledge Journey Map
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Track your real academic milestones, topics covered vs remaining, and confidence growth.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <span className="text-[var(--text-muted)]">Milestones</span>
            <p className="font-mono font-bold tabular-nums text-[var(--text-primary)]">
              {reachedCount}/{milestones.length} ({journeyPercent}%)
            </p>
          </div>
          {totalSyllabus > 0 && (
            <div>
              <span className="text-[var(--text-muted)]">Syllabus Touched</span>
              <p className="font-mono font-bold tabular-nums text-[var(--accent-primary)]">
                {totalTouched}/{totalSyllabus} topics
              </p>
            </div>
          )}
          <div>
            <span className="text-[var(--text-muted)]">Tasks Done</span>
            <p className="font-mono font-bold tabular-nums text-[var(--color-success)]">
              {completedTasksCount}
            </p>
          </div>
        </div>
      </div>

      {/* Connected Academic Milestone Path */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-6 right-6 top-5 h-[2px] rounded-full bg-[var(--border-hairline)]"
        />
        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: journeyPercent / 100 }}
          transition={{ duration: 0.9, ease: AETHER_EASE }}
          className="hidden sm:block absolute left-6 right-6 top-5 h-[2px] origin-left rounded-full bg-gradient-to-r from-[#6B8AFD] via-[#A78BFA] to-[#34D399]"
        />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
          {milestones.map((m, idx) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.055, ease: AETHER_EASE }}
              className="relative flex flex-col items-center text-center"
            >
              <div
                className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                  m.completed
                    ? 'border-[var(--color-success)]/50 bg-[var(--bg-surface)] text-[var(--color-success)] shadow-[0_0_16px_rgba(52,211,153,0.18)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {m.completed ? (
                  <CheckCircle2 className="h-4.5 w-4.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">{m.label}</p>
              <p className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                {m.caption}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Subject Mastery & Confidence Grid */}
      {subjectProgressRows.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-2">
          {subjectProgressRows.map((row, idx) => {
            const radius = 19;
            const circ = 2 * Math.PI * radius;
            const offset = circ * (1 - row.topicPct / 100);
            return (
              <motion.div
                key={row.subject.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: Math.min(0.28, idx * 0.045), ease: AETHER_EASE }}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                    >
                      <SubjectMotif
                        subjectName={row.subject.name}
                        color={row.subject.color}
                        size={24}
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {row.subject.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {row.totalTopics > 0
                          ? `${row.completedTopics} done · ${row.remainingTopics} left`
                          : `${row.totalSessions} session${row.totalSessions === 1 ? '' : 's'} logged`}
                      </p>
                    </div>
                  </div>

                  {/* Animated mini progress ring */}
                  <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 48 48">
                      <circle cx={24} cy={24} r={radius} fill="none" stroke="var(--bg-elevated)" strokeWidth={4} />
                      <motion.circle
                        cx={24}
                        cy={24}
                        r={radius}
                        fill="none"
                        stroke={row.subject.color}
                        strokeWidth={4}
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: offset }}
                        transition={{ duration: 0.75, delay: 0.1 + idx * 0.04, ease: AETHER_EASE }}
                      />
                    </svg>
                    <span className="absolute font-mono text-[10px] font-bold tabular-nums text-[var(--text-primary)]">
                      {row.topicPct}%
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                      <TrendingUp className="h-3 w-3" />
                      Confidence
                    </span>
                    <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                      {row.confidence !== null ? `${row.confidence.toFixed(1)}/5` : 'Not rated'} · {formatMinutes(row.weeklyMinutes)}/wk
                    </span>
                  </div>
                  <AnimatedProgressBar
                    percent={row.confidence !== null ? Math.round((row.confidence / 5) * 100) : 0}
                    color={row.subject.color}
                    delay={idx * 0.04}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
};
