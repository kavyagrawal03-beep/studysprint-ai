import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { getTodayStr } from '../utils/date';

const CONFIDENCE_LABELS: Record<number, string> = {
  1: '1 · Needs Foundation',
  2: '2 · Shaky',
  3: '3 · Fair',
  4: '4 · Good',
  5: '5 · Confident',
};

export const StudyEntryModal: React.FC = () => {
  const {
    entryModalOpen,
    editingEntry,
    closeEntryModal,
    subjects,
    addStudyEntry,
    updateStudyEntry,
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

  useEffect(() => {
    if (!entryModalOpen) return;
    setError(null);
    setDuplicateConfirm(false);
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

  if (!entryModalOpen) return null;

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
    closeEntryModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-entry-modal-title"
    >
      <div className="ss-card ss-enter w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 id="study-entry-modal-title" className="font-display text-lg font-semibold text-[var(--text-primary)]">
              {editingEntry ? 'Edit Study Entry' : 'Add Study Entry'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Every saved record updates your subject time-wise tracker, weekly goal, and alerts.
            </p>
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
              <label htmlFor="entry-date" className="block text-xs font-semibold text-[#172033] mb-1.5">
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
              <label htmlFor="entry-subject" className="block text-xs font-semibold text-[#172033] mb-1.5">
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
              <label htmlFor="entry-chapter" className="block text-xs font-semibold text-[#172033] mb-1.5">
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
              <label htmlFor="entry-topic" className="block text-xs font-semibold text-[#172033] mb-1.5">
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
                  className="rounded-lg border border-[#E8EDF3] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#475569] hover:text-[#172033]"
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="entry-start" className="block text-xs font-semibold text-[#172033] mb-1.5">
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
              <label htmlFor="entry-end" className="block text-xs font-semibold text-[#172033] mb-1.5">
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
              <label htmlFor="entry-minutes" className="block text-xs font-semibold text-[#172033] mb-1.5">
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
                    className="rounded-lg border border-[#E8EDF3] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] text-[#475569] hover:text-[#172033]"
                  >
                    {preset}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#172033] mb-1.5">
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
            <label htmlFor="entry-notes" className="block text-xs font-semibold text-[#172033] mb-1.5">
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

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E8EDF3] pt-4">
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
      </div>
    </div>
  );
};
