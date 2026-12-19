import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Edit3, Plus, Printer, Sliders, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { TimetableSlot } from '../types/studysprint';
import { buildRuleBasedTimetableSuggestion, detectTimetableConflicts } from '../utils/analytics';
import { timeToMinutes } from '../utils/date';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const TimetablePage: React.FC = () => {
  const {
    subjects,
    subjectStats,
    timetableSlots,
    addTimetableSlot,
    updateTimetableSlot,
    deleteTimetableSlot,
    replaceTimetableSlots,
    pushToast,
  } = useStudy();

  const [viewMode, setViewMode] = useState<'weekly' | 'daily'>('weekly');
  const [selectedDay, setSelectedDay] = useState<number>(0);
  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);

  const [dayOfWeek, setDayOfWeek] = useState(0);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('17:00');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [topic, setTopic] = useState('');
  const [isBreak, setIsBreak] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Rule-based suggestion controls
  const [showSuggester, setShowSuggester] = useState(false);
  const [sugStartHour, setSugStartHour] = useState('16');
  const [sugSessionsPerDay, setSugSessionsPerDay] = useState('3');
  const [sugSessionMins, setSugSessionMins] = useState('50');
  const [sugBreakMins, setSugBreakMins] = useState('10');
  const [proposedSlots, setProposedSlots] = useState<Omit<TimetableSlot, 'id'>[] | null>(null);

  const conflicts = useMemo(() => detectTimetableConflicts(timetableSlots), [timetableSlots]);

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setFormError('End time must be after start time.');
      return;
    }
    if (!isBreak && !subjectId) {
      setFormError('Please choose a subject or mark this slot as a break period.');
      return;
    }

    const payload: Omit<TimetableSlot, 'id'> = {
      dayOfWeek,
      startTime,
      endTime,
      subjectId: isBreak ? '' : subjectId,
      topic: topic.trim() || (isBreak ? 'Break Period' : 'Focused Study'),
      isBreak,
    };

    if (editingSlot) {
      updateTimetableSlot(editingSlot.id, payload);
      setEditingSlot(null);
    } else {
      addTimetableSlot(payload);
    }
    setTopic('');
  };

  const handleGenerateProposal = () => {
    const proposal = buildRuleBasedTimetableSuggestion({
      subjects,
      subjectStats,
      startHour: Number(sugStartHour) || 16,
      sessionsPerDay: Math.max(1, Math.min(6, Number(sugSessionsPerDay) || 3)),
      sessionMinutes: Math.max(20, Math.min(120, Number(sugSessionMins) || 50)),
      breakMinutes: Math.max(0, Math.min(30, Number(sugBreakMins) || 10)),
    });
    setProposedSlots(proposal);
  };

  const applyProposal = () => {
    if (!proposedSlots) return;
    replaceTimetableSlots(proposedSlots);
    setProposedSlots(null);
    setShowSuggester(false);
    pushToast('success', 'Rule-based timetable applied — edit any slot freely');
  };

  const daysToRender = viewMode === 'weekly' ? [0, 1, 2, 3, 4, 5, 6] : [selectedDay];

  return (
    <div className="space-y-6 ss-enter">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'weekly'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Weekly Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'daily'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Daily Schedule
            </button>
          </div>

          {viewMode === 'daily' && (
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="ss-input rounded-lg px-3 py-1.5 text-xs"
            >
              {DAYS.map((d, idx) => (
                <option key={d} value={idx}>
                  {d}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSuggester((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Rule-Based Schedule Suggester</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Timetable</span>
          </button>
        </div>
      </div>

      {/* Conflict Banner */}
      {conflicts.size > 0 && (
        <div className="no-print flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Schedule conflict detected: {conflicts.size} overlapping time slots highlighted below. Adjust start or end times to resolve.
          </span>
        </div>
      )}

      {/* Rule-Based Timetable Suggester */}
      {showSuggester && (
        <div className="no-print ss-card rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Rule-Based Timetable Suggestion Tool
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Uses deterministic rules (subject priority, lowest confidence scores, and weekly hours studied) to propose balanced study blocks. You control whether to apply or edit.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Start Hour (24h)</label>
              <input
                type="number"
                min={5}
                max={21}
                value={sugStartHour}
                onChange={(e) => setSugStartHour(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Sessions / Day</label>
              <input
                type="number"
                min={1}
                max={6}
                value={sugSessionsPerDay}
                onChange={(e) => setSugSessionsPerDay(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Session (mins)</label>
              <input
                type="number"
                min={20}
                max={120}
                value={sugSessionMins}
                onChange={(e) => setSugSessionMins(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Break (mins)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={sugBreakMins}
                onChange={(e) => setSugBreakMins(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerateProposal}
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
            >
              Preview Balanced Schedule
            </button>
            {proposedSlots && (
              <button
                type="button"
                onClick={applyProposal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Apply {proposedSlots.length} Proposed Slots</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add / Edit Slot */}
        <form onSubmit={handleSaveSlot} className="no-print ss-card rounded-2xl p-5 lg:col-span-4 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {editingSlot ? 'Edit Time Slot' : 'Add Timetable Slot'}
            </h2>
            {editingSlot && (
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="text-xs text-[var(--text-muted)]"
              >
                Cancel
              </button>
            )}
          </div>

          {formError && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {formError}
            </p>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Day</label>
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            >
              {DAYS.map((d, idx) => (
                <option key={d} value={idx}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs font-mono"
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={isBreak}
              onChange={(e) => setIsBreak(e.target.checked)}
              className="rounded border-[var(--border-hairline)]"
            />
            <span>Break / Rest Period</span>
          </label>

          {!isBreak && (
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
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              {isBreak ? 'Break Label' : 'Topic / Focus'}
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={isBreak ? 'Snack & stretch' : 'e.g., Electrostatics numericals'}
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{editingSlot ? 'Update Slot' : 'Add to Timetable'}</span>
          </button>
        </form>

        {/* Timetable Schedule Grid */}
        <div className="print-only-area lg:col-span-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {daysToRender.map((dayIdx) => {
            const slots = timetableSlots
              .filter((s) => s.dayOfWeek === dayIdx)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            return (
              <div key={dayIdx} className="ss-card rounded-2xl p-4">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">{DAYS[dayIdx]}</h3>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {slots.length} slot{slots.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {slots.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--text-muted)]">No blocks scheduled</p>
                  ) : (
                    slots.map((slot) => {
                      const sub = subjects.find((s) => s.id === slot.subjectId);
                      const hasConflict = conflicts.has(slot.id);
                      return (
                        <div
                          key={slot.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                            hasConflict
                              ? 'border-amber-500/60 bg-amber-500/10'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm"
                              style={{ backgroundColor: slot.isBreak ? '#64748b' : sub?.color || '#6366f1' }}
                            />
                            <div className="min-w-0">
                              <p className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
                                {slot.startTime} – {slot.endTime}
                                {hasConflict && (
                                  <span className="ml-2 text-amber-500 font-sans">· Overlap conflict</span>
                                )}
                              </p>
                              <p className="mt-0.5 font-semibold text-[var(--text-primary)] truncate">
                                {slot.isBreak ? 'Break Period' : sub?.name || 'Study'}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] truncate">{slot.topic}</p>
                            </div>
                          </div>

                          <div className="no-print flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSlot(slot);
                                setDayOfWeek(slot.dayOfWeek);
                                setStartTime(slot.startTime);
                                setEndTime(slot.endTime);
                                setSubjectId(slot.subjectId);
                                setTopic(slot.topic);
                                setIsBreak(slot.isBreak);
                              }}
                              aria-label="Edit slot"
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTimetableSlot(slot.id)}
                              aria-label="Delete slot"
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-red-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
