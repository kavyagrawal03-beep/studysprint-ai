import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Target,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { computeBadges, computeStudyStreak, computeWeeklyProgress } from '../utils/analytics';
import { AETHER_EASE, AnimatedNumber, AnimatedProgressBar } from '../components/MotionPrimitives';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import { playStudySound } from '../utils/soundEngine';

const SEEN_BADGES_KEY = 'studysprint_seen_badges_v1';

type BadgeFilter = 'all' | 'earned' | 'progress';

const CATEGORY_ICON: Record<string, React.ReactNode> = {
  Consistency: <Flame className="h-4 w-4" />,
  Volume: <Clock className="h-4 w-4" />,
  Mastery: <Award className="h-4 w-4" />,
  Focus: <Zap className="h-4 w-4" />,
  Planning: <Target className="h-4 w-4" />,
};

export const AchievementsPage: React.FC = () => {
  const {
    profile,
    studyLogs,
    focusSessions,
    revisions,
    exams,
    dailyQuizAttempts,
    dsaProgress,
    plannerTasks,
    setActiveSection,
  } = useStudy();

  const [filter, setFilter] = useState<BadgeFilter>('all');
  const [newlyUnlockedTitle, setNewlyUnlockedTitle] = useState<string | null>(null);

  const badges = useMemo(
    () =>
      computeBadges({
        studyLogs,
        focusSessions,
        revisions,
        exams,
        plannerTasks,
        weeklyGoalHours: profile.weeklyGoalHours,
      }),
    [studyLogs, focusSessions, revisions, exams, plannerTasks, profile.weeklyGoalHours]
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SEEN_BADGES_KEY);
      const seen = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
      const unlocked = badges.filter((b) => b.unlocked);
      const fresh = unlocked.filter((b) => !seen.has(b.id));
      if (fresh.length > 0 && raw !== null) {
        setNewlyUnlockedTitle(fresh[0].title);
        playStudySound('achievementUnlock', profile.soundEffectsEnabled);
      }
      if (unlocked.length > 0 || raw === null) {
        const nextSeen = Array.from(new Set([...seen, ...unlocked.map((b) => b.id)]));
        localStorage.setItem(SEEN_BADGES_KEY, JSON.stringify(nextSeen));
      }
    } catch {
      // ignore storage errors
    }
  }, [badges, profile.soundEffectsEnabled]);
  const totalMinutes = useMemo(() => studyLogs.reduce((s, l) => s + l.minutes, 0), [studyLogs]);
  const completedFocus = useMemo(
    () => focusSessions.filter((f) => f.mode === 'focus').length,
    [focusSessions]
  );
  const completedRevisions = useMemo(
    () => revisions.reduce((s, r) => s + r.history.length, 0),
    [revisions]
  );
  const completedTasks = useMemo(
    () => plannerTasks.filter((t) => t.completed).length,
    [plannerTasks]
  );
  const streak = useMemo(() => computeStudyStreak(studyLogs), [studyLogs]);
  const weekly = useMemo(
    () => computeWeeklyProgress(studyLogs, profile.weeklyGoalHours),
    [studyLogs, profile.weeklyGoalHours]
  );

  const completedExamsCount = useMemo(
    () => exams.reduce((acc, e) => acc + e.attempts.length, 0),
    [exams]
  );
  const solvedDsaCount = useMemo(
    () => dsaProgress.reduce((acc, m) => acc + (m.solvedExercises?.length || 0), 0),
    [dsaProgress]
  );
  const logXp = useMemo(
    () => studyLogs.reduce((acc, l) => acc + Math.max(10, Math.round(l.minutes * 0.5)), 0),
    [studyLogs]
  );
  const focusXp = completedFocus * 25;
  const examXp = completedExamsCount * 60 + dailyQuizAttempts.length * 35;
  const dsaXp = solvedDsaCount * 30;
  const totalXP = logXp + focusXp + examXp + dsaXp;

  const xpPerLevel = 250;
  const level = Math.max(1, Math.floor(totalXP / xpPerLevel) + 1);
  const xpIntoLevel = totalXP % xpPerLevel;
  const levelProgressPct = Math.round((xpIntoLevel / xpPerLevel) * 100);

  const levelTitle =
    level >= 15
      ? 'Grand Scholar'
      : level >= 10
        ? 'Aether Strategist'
        : level >= 6
          ? 'Focused Builder'
          : level >= 3
            ? 'Steady Learner'
            : 'Rising Starter';

  const filteredBadges = useMemo(() => {
    if (filter === 'earned') return badges.filter((b) => b.unlocked);
    if (filter === 'progress') return badges.filter((b) => !b.unlocked);
    return badges;
  }, [badges, filter]);

  return (
    <div className="space-y-6 ss-enter">
      <AnimatePresence>
        {newlyUnlockedTitle && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.3, ease: AETHER_EASE }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-xs"
          >
            <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
              <Trophy className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
              <span>
                Achievement unlocked: <strong>{newlyUnlockedTitle}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setNewlyUnlockedTitle(null)}
              aria-label="Dismiss achievement banner"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Level & XP Hero */}
      <section className="ss-hero-spotlight ss-study-pattern rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Trophy className="h-7 w-7" />
            </div>
            <div className="min-w-0">
              <p className="ss-eyebrow">Achievements &amp; Mastery</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Level {level} · {levelTitle}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Every badge and XP point is computed strictly from your real saved sessions, streaks, revisions, focus blocks, and planner completions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0 sm:gap-4">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-center">
              <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                <AnimatedNumber value={totalXP} />
              </p>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Total XP</p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-center">
              <p className="font-mono text-xl font-bold tabular-nums text-[var(--accent-primary)]">
                <AnimatedNumber value={unlockedCount} />/{badges.length}
              </p>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Unlocked</p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-center">
              <p className="font-mono text-xl font-bold tabular-nums text-[var(--color-success)]">
                <AnimatedNumber value={streak} suffix="d" />
              </p>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Streak</p>
            </div>
          </div>
        </div>

        {/* XP progress bar */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-[var(--text-secondary)]">
              Progress to Level {level + 1}
            </span>
            <span className="font-mono tabular-nums text-[var(--text-muted)]">
              {xpIntoLevel} / {xpPerLevel} XP ({levelProgressPct}%)
            </span>
          </div>
          <AnimatedProgressBar
            percent={levelProgressPct}
            heightClass="h-2.5"
            className="border border-[var(--border-hairline)]"
          />
        </div>

        {/* XP breakdown */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
            <span className="text-[var(--text-muted)]">Study Logs ({Math.round(totalMinutes / 60)}h)</span>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--text-primary)]">
              +{logXp} XP
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
            <span className="text-[var(--text-muted)]">Focus Sessions</span>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--text-primary)]">
              +{focusXp} XP
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
            <span className="text-[var(--text-muted)]">Tests &amp; Quizzes</span>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--text-primary)]">
              +{examXp} XP
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
            <span className="text-[var(--text-muted)]">DSA Practice</span>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--text-primary)]">
              +{dsaXp} XP
            </p>
          </div>
        </div>
      </section>

      {/* Filters + Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          {([
            ['all', `All (${badges.length})`],
            ['earned', `Earned (${unlockedCount})`],
            ['progress', `In Progress (${badges.length - unlockedCount})`],
          ] as [BadgeFilter, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === id
                  ? 'text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {filter === id && (
                <motion.span
                  layoutId="badge-filter-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-lg bg-[var(--accent-primary)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <TrendingUp className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>
            Weekly goal: <strong className="font-mono tabular-nums text-[var(--text-primary)]">{weekly.percentage}%</strong>
          </span>
        </div>
      </div>

      {/* Empty filter message */}
      {filteredBadges.length === 0 ? (
        <EmptyStateIllustration
          variant="journey"
          title={filter === 'earned' ? 'Your learning journey starts here' : 'Every badge is unlocked'}
          description={
            filter === 'earned'
              ? 'Log your first study session or complete a focus sprint to unlock your very first academic milestone badge.'
              : 'Incredible consistency — you have completed every milestone currently tracked in StudySprint.'
          }
          actionLabel={filter === 'earned' ? 'Log a Study Session' : undefined}
          onAction={filter === 'earned' ? () => setActiveSection('history') : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBadges.map((badge, idx) => {
            const pct =
              badge.currentValue !== undefined && badge.targetValue
                ? Math.min(100, Math.round((badge.currentValue / badge.targetValue) * 100))
                : badge.unlocked
                  ? 100
                  : 0;
            return (
              <motion.article
                key={badge.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.32,
                  delay: Math.min(0.32, idx * 0.04),
                  ease: AETHER_EASE,
                }}
                className={`ss-card ss-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  badge.unlocked
                    ? 'border-[var(--accent-border)]'
                    : 'opacity-90'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 ${
                        badge.unlocked
                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {CATEGORY_ICON[badge.category || 'Mastery'] || <Award className="h-4 w-4" />}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                        badge.unlocked
                          ? 'bg-[var(--color-success)]/12 text-[var(--color-success)] border border-[var(--color-success)]/25'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-hairline)]'
                      }`}
                    >
                      {badge.unlocked ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Earned</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-base font-bold text-[var(--text-primary)]">
                    {badge.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {badge.description}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {badge.category || 'Milestone'}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--text-muted)]">
                      {badge.progressText}
                    </span>
                  </div>
                  <AnimatedProgressBar
                    percent={pct}
                    delay={Math.min(0.35, idx * 0.045)}
                    color={badge.unlocked ? 'var(--color-success)' : 'var(--accent-primary)'}
                  />
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
};
