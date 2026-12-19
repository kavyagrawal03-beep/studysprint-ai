import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Calendar, CheckCircle2, Layers, Loader2, Plus, RefreshCw, RotateCw, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { addDays, formatDateShort, getTodayStr } from '../utils/date';
import { coachRevisionsWithAI } from '../services/aiClient';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import { SubjectMotif } from '../components/SubjectMotif';
import { AETHER_EASE, AnimatedProgressBar } from '../components/MotionPrimitives';
import { playStudySound } from '../utils/soundEngine';

export const RevisionCenterPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    subjects,
    studyLogs,
    revisions,
    revisionStreak,
    addRevisionItem,
    completeRevisionRound,
    deleteRevisionItem,
    flashcards,
    addFlashcards,
    deleteFlashcard,
    aiStatus,
    pushToast,
  } = useStudy();

  const today = getTodayStr();
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [topic, setTopic] = useState('');
  const [firstDue, setFirstDue] = useState(today);
  const [intervalsInput, setIntervalsInput] = useState(
    profile.defaultRevisionIntervals.join(', ')
  );
  const [tab, setTab] = useState<'due' | 'upcoming' | 'completed' | 'flashcards'>('due');
  const [confidencePick, setConfidencePick] = useState<Record<string, number>>({});
  const [flippedCardIds, setFlippedCardIds] = useState<Record<string, boolean>>({});
  const [newCardFront, setNewCardFront] = useState('');
  const [newCardBack, setNewCardBack] = useState('');
  const [newCardTopic, setNewCardTopic] = useState('');
  const [recentRevisionDone, setRecentRevisionDone] = useState<string | null>(null);

  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachData, setCoachData] = useState<{
    recommendations: {
      topic: string;
      priority: string;
      masteryEstimate: string;
      uncertaintyNote: string;
      reason: string;
    }[];
    flashcards: { front: string; back: string }[];
  } | null>(null);

  const parsedIntervals = useMemo(() => {
    const arr = intervalsInput
      .split(',')
      .map((n) => parseInt(n.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    return arr.length > 0 ? arr : [1, 3, 7, 14, 30];
  }, [intervalsInput]);

  const overdueItems = revisions.filter((r) => !r.completed && r.nextDueDate < today);
  const dueTodayItems = revisions.filter((r) => !r.completed && r.nextDueDate === today);
  const upcomingItems = revisions.filter((r) => !r.completed && r.nextDueDate > today);
  const completedItems = revisions.filter((r) => r.completed || r.history.length > 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !subjectId) return;
    addRevisionItem(subjectId, topic, parsedIntervals, firstDue);
    updateProfile({ defaultRevisionIntervals: parsedIntervals });
    setTopic('');
    pushToast('success', 'Topic added to spaced-repetition schedule');
  };

  const handleRunRevisionCoach = async () => {
    if (!profile.aiEnabled) {
      setCoachError('AI assistance is disabled in Settings.');
      return;
    }
    setCoachLoading(true);
    setCoachError(null);
    const sub = subjects.find((s) => s.id === subjectId);
    try {
      const res = await coachRevisionsWithAI({
        studentClass: profile.studentClass,
        subjectName: sub?.name || 'General',
        topicForCards: topic.trim() || revisions[0]?.topic || 'Core Concepts',
        model: profile.aiModel,
        revisionSnapshot: {
          overdue: overdueItems.map((r) => ({ topic: r.topic, nextDueDate: r.nextDueDate })),
          dueToday: dueTodayItems.map((r) => ({ topic: r.topic, stage: r.stageIndex })),
          recentStudyTopics: studyLogs.slice(0, 12).map((l) => ({
            subject: l.subjectName,
            topic: l.topic,
            confidence: l.confidence,
            date: l.date,
          })),
        },
      });
      setCoachData(res);
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Unable to reach AI Revision Coach.');
    } finally {
      setCoachLoading(false);
    }
  };

  const visibleList =
    tab === 'due'
      ? [...overdueItems, ...dueTodayItems]
      : tab === 'upcoming'
      ? upcomingItems
      : completedItems;

  return (
    <div className="space-y-6 ss-enter">
      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Overdue</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-red-500">
            {overdueItems.length}
          </p>
        </div>
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Due Today</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-500">
            {dueTodayItems.length}
          </p>
        </div>
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Upcoming</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-500">
            {upcomingItems.length}
          </p>
        </div>
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Revision Streak</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--color-success)]">
            {revisionStreak}d
          </p>
        </div>
      </div>

      {/* Upcoming 7-day Revision Timeline */}
      <div className="ss-card rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Calendar className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Upcoming Revision Timeline (Next 7 Days)
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            {overdueItems.length + dueTodayItems.length + upcomingItems.length} scheduled
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(today, i);
            const count = revisions.filter((r) => !r.completed && r.nextDueDate === d).length;
            const isToday = i === 0;
            return (
              <div
                key={d}
                className={`rounded-xl border px-2 py-2.5 text-center transition-colors ${
                  isToday
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : count > 0
                      ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-secondary)]'
                }`}
              >
                <p className="text-[10px] font-medium text-[var(--text-muted)]">
                  {isToday ? 'Today' : formatDateShort(d).split(' ')[0]}
                </p>
                <p className="mt-0.5 text-[11px] font-mono font-bold tabular-nums text-[var(--text-primary)]">
                  {d.slice(8)}
                </p>
                <p className={`mt-1 text-[10px] font-mono tabular-nums ${count > 0 ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-muted)]'}`}>
                  {count > 0 ? `${count} due` : '—'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Revision Completion Banner */}
      <AnimatePresence>
        {recentRevisionDone && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.26, ease: AETHER_EASE }}
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-success)]/35 bg-[var(--color-success)]/12 px-4 py-2.5 text-xs font-semibold text-[var(--color-success)]"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Revision round completed for “{recentRevisionDone}” — next interval scheduled.
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add Revision Form */}
        <form onSubmit={handleAdd} className="ss-card rounded-2xl p-5 lg:col-span-4 space-y-4 h-fit">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Schedule Spaced Revision
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Configurable intervals (default: Day 1, 3, 7, 14, 30)
            </p>
          </div>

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
              placeholder="e.g., Chemical Equilibrium"
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              First Revision Date
            </label>
            <input
              type="date"
              value={firstDue}
              onChange={(e) => setFirstDue(e.target.value)}
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Spaced Repetition Intervals (Days)
            </label>
            <input
              type="text"
              value={intervalsInput}
              onChange={(e) => setIntervalsInput(e.target.value)}
              className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Revision Topic</span>
          </button>
        </form>

        {/* Revision Queue & AI Coach */}
        <div className="ss-card rounded-2xl p-5 lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)] overflow-x-auto">
              {[
                { id: 'due', label: `Due & Overdue (${overdueItems.length + dueTodayItems.length})` },
                { id: 'upcoming', label: `Upcoming (${upcomingItems.length})` },
                { id: 'completed', label: `History (${completedItems.length})` },
                { id: 'flashcards', label: `Flashcards (${flashcards.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as 'due' | 'upcoming' | 'completed' | 'flashcards')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    tab === t.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRunRevisionCoach}
              disabled={coachLoading || !profile.aiEnabled || !aiStatus.configured}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] disabled:opacity-45"
            >
              {coachLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
              <span>AI Revision Coach</span>
            </button>
          </div>

          {coachError && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
              {coachError}
            </div>
          )}

          {coachData && (
            <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] p-4 text-xs space-y-3">
              <p className="font-semibold text-[var(--accent-primary)]">
                AI Revision Coach Suggestions (Mastery estimates note uncertainty)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {coachData.recommendations.map((rec, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-1"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">
                      {rec.topic} · {rec.priority} priority
                    </p>
                    <p className="text-[11px] text-[var(--accent-secondary)]">
                      Estimate: {rec.masteryEstimate}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">{rec.reason}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Uncertainty: {rec.uncertaintyNote}</p>
                  </div>
                ))}
              </div>
              {coachData.flashcards.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    addFlashcards(
                      coachData.flashcards.map((fc) => ({
                        subjectId,
                        topic: topic.trim() || 'AI Revision',
                        front: fc.front,
                        back: fc.back,
                        aiGenerated: true,
                      }))
                    );
                    setTab('flashcards');
                    pushToast('success', `Saved ${coachData.flashcards.length} AI flashcards`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Save {coachData.flashcards.length} Generated Flashcards</span>
                </button>
              )}
            </div>
          )}

          {tab === 'flashcards' ? (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCardFront.trim() || !newCardBack.trim()) return;
                  addFlashcards([
                    {
                      subjectId,
                      topic: newCardTopic.trim() || 'General',
                      front: newCardFront.trim(),
                      back: newCardBack.trim(),
                      aiGenerated: false,
                    },
                  ]);
                  setNewCardFront('');
                  setNewCardBack('');
                  pushToast('success', 'Flashcard added');
                }}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3"
              >
                <input
                  type="text"
                  value={newCardTopic}
                  onChange={(e) => setNewCardTopic(e.target.value)}
                  placeholder="Topic"
                  className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={newCardFront}
                  onChange={(e) => setNewCardFront(e.target.value)}
                  placeholder="Front (Question / Prompt)"
                  className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
                  required
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCardBack}
                    onChange={(e) => setNewCardBack(e.target.value)}
                    placeholder="Back (Answer)"
                    className="ss-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                    required
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] shrink-0"
                  >
                    Add
                  </button>
                </div>
              </form>

              {flashcards.length === 0 ? (
                <EmptyStateIllustration
                  variant="book"
                  title="Your flashcard deck is waiting to open"
                  description="Add a question and answer above, or save cards from Notes Studio and the AI Revision Coach for active recall practice."
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {flashcards.map((fc) => {
                    const flipped = Boolean(flippedCardIds[fc.id]);
                    const sub = subjects.find((s) => s.id === fc.subjectId);
                    return (
                      <div key={fc.id} className="ss-flashcard-scene">
                        <div className={`ss-flashcard-inner ${flipped ? 'is-flipped' : ''}`}>
                          {/* Front Face (Question) */}
                          <div className="ss-flashcard-face rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 flex flex-col justify-between gap-3 shadow-sm">
                            <button
                              type="button"
                              onClick={() =>
                                setFlippedCardIds((p) => ({ ...p, [fc.id]: true }))
                              }
                              className="flex-1 text-left space-y-2"
                            >
                              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                                  <SubjectMotif subjectName={sub?.name || fc.topic} color={sub?.color} size={18} animated={false} />
                                  {fc.topic}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <RotateCw className="h-3 w-3" />
                                  Flip
                                </span>
                              </div>
                              <p className="text-sm font-semibold leading-snug text-[var(--text-primary)] line-clamp-3">
                                {fc.front}
                              </p>
                            </button>
                            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 text-[11px]">
                              <span className="text-[var(--text-muted)]">
                                Prompt · {fc.aiGenerated ? 'AI' : 'Manual'}
                              </span>
                              <button
                                type="button"
                                onClick={() => deleteFlashcard(fc.id)}
                                aria-label="Delete flashcard"
                                className="text-[var(--text-muted)] hover:text-red-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Back Face (Answer) */}
                          <div className="ss-flashcard-face ss-flashcard-back rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3 shadow-sm">
                            <button
                              type="button"
                              onClick={() =>
                                setFlippedCardIds((p) => ({ ...p, [fc.id]: false }))
                              }
                              className="flex-1 text-left space-y-2"
                            >
                              <div className="flex items-center justify-between text-[11px] text-[var(--accent-primary)]">
                                <span className="font-semibold">Answer</span>
                                <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                                  <RotateCw className="h-3 w-3" />
                                  Question
                                </span>
                              </div>
                              <p className="text-sm font-medium leading-snug text-[var(--text-primary)] line-clamp-4">
                                {fc.back}
                              </p>
                            </button>
                            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 text-[11px]">
                              <span className="text-[var(--text-muted)]">{fc.topic}</span>
                              <button
                                type="button"
                                onClick={() => deleteFlashcard(fc.id)}
                                aria-label="Delete flashcard"
                                className="text-[var(--text-muted)] hover:text-red-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : visibleList.length === 0 ? (
            <EmptyStateIllustration
              variant="book"
              title={
                tab === 'due'
                  ? 'All caught up on revisions'
                  : tab === 'upcoming'
                    ? 'No upcoming revisions scheduled'
                    : 'No completed revision rounds yet'
              }
              description={
                tab === 'due'
                  ? 'Add a topic you just studied on the left to schedule automatic Day 1, 3, 7, 14, and 30 recall checkpoints.'
                  : 'Complete a revision session or add new topics to populate your spaced-repetition timeline.'
              }
            />
          ) : (
            <div className="space-y-3">
              {visibleList.map((item) => {
                const sub = subjects.find((s) => s.id === item.subjectId);
                const isOverdue = !item.completed && item.nextDueDate < today;
                const conf = confidencePick[item.id] ?? 4;
                const stagePct = Math.min(
                  100,
                  Math.round(
                    ((item.completed ? item.intervals.length : item.stageIndex) /
                      Math.max(1, item.intervals.length)) *
                      100
                  )
                );
                const lastConf =
                  item.history.length > 0 ? item.history[item.history.length - 1].confidence : null;
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: AETHER_EASE }}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                        <SubjectMotif subjectName={sub?.name || item.topic} color={sub?.color} size={22} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {sub?.name || 'Subject'}
                          </span>
                          <span>·</span>
                          <span>
                            Stage {Math.min(item.stageIndex + 1, item.intervals.length)} / {item.intervals.length}
                          </span>
                          <span>·</span>
                          <span className={isOverdue ? 'text-red-500 font-semibold' : ''}>
                            {item.completed
                              ? 'All intervals completed'
                              : isOverdue
                              ? `Overdue (${item.nextDueDate})`
                              : `Due ${item.nextDueDate}`}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{item.topic}</p>
                        <div className="mt-2 max-w-xs space-y-1">
                          <AnimatedProgressBar
                            percent={stagePct}
                            color={item.completed ? 'var(--color-success)' : sub?.color || 'var(--accent-primary)'}
                            heightClass="h-1.5"
                          />
                          <p className="text-[11px] text-[var(--text-muted)]">
                            Mastery {stagePct}%
                            {lastConf !== null ? ` · Last confidence ${lastConf}/5` : ''}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!item.completed && (
                        <>
                          <select
                            value={conf}
                            onChange={(e) =>
                              setConfidencePick((p) => ({ ...p, [item.id]: Number(e.target.value) }))
                            }
                            aria-label="Revision confidence"
                            className="ss-input rounded-lg px-2 py-1.5 text-xs"
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                Conf {n}/5
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              completeRevisionRound(item.id, conf);
                              playStudySound('taskComplete', profile.soundEffectsEnabled);
                              setRecentRevisionDone(item.topic);
                              setTimeout(() => setRecentRevisionDone(null), 4000);
                              pushToast('success', `Revision logged for ${item.topic}`);
                            }}
                            className="ss-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Complete</span>
                          </button>
                        </>
                      )}
                      {item.completed && <RefreshCw className="h-4 w-4 text-[var(--color-success)]" />}
                      <button
                        type="button"
                        onClick={() => deleteRevisionItem(item.id)}
                        aria-label={`Delete ${item.topic}`}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
