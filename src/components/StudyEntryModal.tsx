import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatMinutes, getTodayStr } from '../utils/date';
import { AETHER_EASE, AnimatedProgressBar } from './MotionPrimitives';
import { SubjectMotif } from './SubjectMotif';
import { playStudySound } from '../utils/soundEngine';

const CONFIDENCE_LABELS: Record<number, string> = {
  1: '1 · Needs Foundation',
  2: '2 · Shaky',
  3: '3 · Fair',
  4: '4 · Good',
  5: '5 · Confident',
};

export const StudyEntryModal: React.FC = () => {
  const {
    profile,
    entryModalOpen,
    editingEntry,
    closeEntryModal,
    subjects,
    addStudyEntry,
    updateStudyEntry,
    todayMinutes,
  } = useStudy();

  const activeSubjects = subjects.filter((s) => !s.archived);

  const [date, setDate] = useState(getTodayStr());
  const [subjectId, setSubjectId] = useState('');
  const [chapter, setChapter] = useState('');
  const [topic, setTopic] = useState('');
  const [activityType, setActivityType] = useState<'study' | 'practice'>('study');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [minutes, setMinutes] = useState('45');
  const [confidence, setConfidence] = useState(3);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [duplicateConfirm, setDuplicateConfirm] = useState(false);
  const [completionSummary, setCompletionSummary] = useState<{
    subjectName: string;
    subjectColor: string;
    topic: string;
    minutes: number;
    xpEarned: number;
    updatedTodayMinutes: number;
  } | null>(null);

  useEffect(() => {
    if (!entryModalOpen) return;
    setError(null);
    setDuplicateConfirm(false);
    setCompletionSummary(null);
    if (editingEntry) {
      setDate(editingEntry.date);
      setSubjectId(editingEntry.subjectId);
      setChapter(editingEntry.chapter || '');
      setTopic(editingEntry.topic);
      setActivityType(editingEntry.activityType || 'study');
      setStartTime(editingEntry.startTime || '');
      setEndTime(editingEntry.endTime || '');
      setMinutes(String(editingEntry.minutes));
      setConfidence(editingEntry.confidence);
      setNotes(editingEntry.notes || '');
    } else {
      setDate(getTodayStr());
      setSubjectId(activeSubjects[0]?.id || subjects[0]?.id || '');
      setChapter('');
      setTopic('');
      setActivityType('study');
      setStartTime('');
      setEndTime('');
      setMinutes('45');
      setConfidence(3);
      setNotes('');
    }
  }, [entryModalOpen, editingEntry]);

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const availableChapters = selectedSubject?.chapters?.length
    ? selectedSubject.chapters
    : selectedSubject?.topics || [];

  const syncDurationFromTimes = (sTime: string, eTime: string) => {
    if (!sTime || !eTime) return;
    const [sh, sm] = sTime.split(':').map(Number);
    const [eh, em] = eTime.split(':').map(Number);
    if (Number.isFinite(sh) && Number.isFinite(sm) && Number.isFinite(eh) && Number.isFinite(em)) {
      const diff = eh * 60 + em - (sh * 60 + sm);
      if (diff > 0 && diff <= 1440) {
        setMinutes(String(diff));
      }
    }
  };

  const handleSubmit = (e: React.FormEvent, allowDuplicate = false) => {
    e.preventDefault();
    const parsedMinutes = Number(minutes);

    const payload = {
      date,
      subjectId,
      chapter: chapter.trim() || undefined,
      topic,
      activityType,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      minutes: parsedMinutes,
      confidence,
      notes,
      allowDuplicate,
    };

    const res = editingEntry
      ? updateStudyEntry(editingEntry.id, payload)
      : addStudyEntry(payload);

    if (!res.ok) {
      setError(res.error || 'Please check your input.');
      if ('duplicateWarning' in res && res.duplicateWarning) {
        setDuplicateConfirm(true);
      }
      return;
    }

    if (editingEntry) {
      closeEntryModal();
      return;
    }

    const isToday = date === getTodayStr();
    const xpEarned = Math.max(10, Math.round(parsedMinutes * 0.5));
    playStudySound('taskComplete', profile.soundEffectsEnabled);
    setCompletionSummary({
      subjectName: selectedSubject?.name || 'Study',
      subjectColor: selectedSubject?.color || '#6B8AFD',
      topic: topic.trim() || 'Focused Session',
      minutes: parsedMinutes,
      xpEarned,
      updatedTodayMinutes: isToday ? todayMinutes + parsedMinutes : todayMinutes,
    });
  };

  return (
    <AnimatePresence>
      {entryModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={closeEntryModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="study-entry-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.24, ease: AETHER_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="ss-card ss-book-open w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 shadow-2xl"
          >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
              <SubjectMotif
                subjectName={selectedSubject?.name || 'General'}
                color={selectedSubject?.color}
                size={24}
              />
            </span>
            <div className="min-w-0">
              <h2 id="study-entry-modal-title" className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
                {completionSummary
                  ? 'Study Session Recorded'
                  : editingEntry
                    ? 'Edit Study Entry'
                    : 'Add Study Entry'}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {completionSummary
                  ? 'Your daily progress, streak, and XP have been updated.'
                  : 'Every saved record updates your subject time-wise tracker, weekly goal, and alerts.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeEntryModal}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {completionSummary ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3, ease: AETHER_EASE }}
            className="mt-5 space-y-5 text-center"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-success)]/40 bg-[var(--color-success)]/12 text-[var(--color-success)]">
              <CheckCircle2 className="h-7 w-7" />
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {completionSummary.subjectName}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                {completionSummary.topic}
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
                <p className="font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {formatMinutes(completionSummary.minutes)}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">Time studied</p>
              </div>
              <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3">
                <p className="font-mono text-lg font-bold tabular-nums text-[var(--accent-primary)]">
                  +{completionSummary.xpEarned} XP
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">XP earned</p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
                <p className="font-mono text-lg font-bold tabular-nums text-[var(--color-success)]">
                  {formatMinutes(completionSummary.updatedTodayMinutes)}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">Today total</p>
              </div>
            </div>

            {(() => {
              const dailyTarget = Math.max(30, Math.round((profile.weeklyGoalHours / 7) * 60));
              const pct = Math.min(100, Math.round((completionSummary.updatedTodayMinutes / dailyTarget) * 100));
              return (
                <div className="text-left space-y-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">Updated daily goal progress</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">{pct}%</span>
                  </div>
                  <AnimatedProgressBar percent={pct} color={completionSummary.subjectColor} />
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCompletionSummary(null);
                  setTopic('');
                  setNotes('');
                }}
                className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Log Another
              </button>
              <button
                type="button"
                onClick={closeEntryModal}
                className="ss-btn-primary rounded-xl px-5 py-2 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </motion.div>
        ) : (
        <form onSubmit={(e) => handleSubmit(e, false)} className="mt-4 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 px-3.5 py-2.5 text-xs text-[#EF4444] dark:text-[#FF8599]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p>{error}</p>
                {duplicateConfirm && (
                  <button
                    type="button"
                    onClick={(e) => handleSubmit(e, true)}
                    className="mt-1.5 font-semibold underline hover:no-underline"
                  >
                    Save anyway (intentional separate session)
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="entry-date" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Study Date
              </label>
              <input
                id="entry-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setError(null);
                }}
                className="ss-input w-full rounded-xl px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="entry-subject" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Subject
              </label>
              <select
                id="entry-subject"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setError(null);
                }}
                className="ss-input w-full rounded-xl px-3 py-2 text-sm"
                required
              >
                <option value="">Select subject...</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} {sub.archived ? '(Archived)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">Session Type</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setActivityType('study')}
                  className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                    activityType === 'study'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Study
                </button>
                <button
                  type="button"
                  onClick={() => setActivityType('practice')}
                  className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                    activityType === 'practice'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Practice
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="entry-chapter" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Chapter (Optional)
              </label>
              <input
                id="entry-chapter"
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                list="entry-chapter-list"
                placeholder="e.g., Algebra, Motion"
                className="ss-input w-full rounded-xl px-3 py-2 text-sm"
              />
              <datalist id="entry-chapter-list">
                {availableChapters.map((ch) => (
                  <option key={ch} value={ch} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="entry-topic" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Topic Studied
              </label>
              <input
                id="entry-topic"
                type="text"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setError(null);
                }}
                placeholder="e.g., Quadratic Equations"
                className="ss-input w-full rounded-xl px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          {selectedSubject && selectedSubject.topics.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedSubject.topics.slice(0, 5).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="entry-start" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Start Time (Optional)
              </label>
              <input
                id="entry-start"
                type="time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  syncDurationFromTimes(e.target.value, endTime);
                }}
                className="ss-input w-full rounded-xl px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="entry-end" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                End Time (Optional)
              </label>
              <input
                id="entry-end"
                type="time"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  syncDurationFromTimes(startTime, e.target.value);
                }}
                className="ss-input w-full rounded-xl px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="entry-minutes" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Minutes Studied
              </label>
              <input
                id="entry-minutes"
                type="number"
                min={1}
                max={1440}
                step={1}
                value={minutes}
                onChange={(e) => {
                  setMinutes(e.target.value);
                  setError(null);
                }}
                className="ss-input w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums"
                required
              />
              <div className="mt-1.5 flex gap-1.5">
                {[25, 45, 60, 90].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMinutes(String(preset))}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {preset}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Confidence Rating (1–5)
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setConfidence(val)}
                    aria-pressed={confidence === val}
                    className={`rounded-xl py-2 font-mono text-sm font-bold border transition-colors ${
                      confidence === val
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">{CONFIDENCE_LABELS[confidence]}</p>
            </div>
          </div>

          <div>
            <label htmlFor="entry-notes" className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
              Session Reflection (Optional)
            </label>
            <input
              id="entry-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key takeaway or exercise completed"
              className="ss-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={closeEntryModal}
              className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ss-btn-primary rounded-xl px-5 py-2 text-xs font-semibold"
            >
              {editingEntry ? 'Save Changes' : 'Save Study Entry'}
            </button>
          </div>
        </form>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
