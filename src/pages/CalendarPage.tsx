import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { addDays, formatDateLong, formatDateShort, getTodayStr, toLocalDateString } from '../utils/date';
import { NavSection, SubjectPriority } from '../types/studysprint';
import { TearOffCalendar, type CalendarNotes } from '@/components/ui/tear-off-calendar';

const PAD_NOTES_STORAGE_KEY = 'studysprint_calendar_pad_notes_v1';

function loadPadNotes(): CalendarNotes {
  try {
    const raw = window.localStorage.getItem(PAD_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as CalendarNotes) : {};
  } catch {
    return {};
  }
}

type EventKind = 'session' | 'task' | 'homework' | 'examPrep' | 'examMock' | 'revision';

interface CalendarEventItem {
  uid: string;
  rawId: string;
  kind: EventKind;
  date: string;
  title: string;
  subtitle: string;
  subjectId?: string;
  startTime?: string;
  endTime?: string;
  plannedMinutes?: number;
  priority?: SubjectPriority;
  color: string;
  badgeCls: string;
  badgeLabel: string;
  targetSection: NavSection;
}

export const CalendarPage: React.FC = () => {
  const {
    themePalette,
    dailySessions,
    addDailySession,
    updateDailySession,
    deleteDailySession,
    plannerTasks,
    addPlannerTask,
    updatePlannerTask,
    deletePlannerTask,
    homeworkItems,
    addHomeworkItem,
    updateHomeworkItem,
    deleteHomeworkItem,
    examPrepPlans,
    addExamPrepPlan,
    updateExamPrepPlan,
    deleteExamPrepPlan,
    exams,
    revisions,
    deleteRevisionItem,
    subjects,
    setActiveSection,
    pushToast,
  } = useStudy();

  const today = getTodayStr();
  const [viewMode, setViewMode] = useState<'monthly' | 'weekly' | 'daily' | 'pad'>('monthly');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [padNotes, setPadNotes] = useState<CalendarNotes>(() => loadPadNotes());

  const handlePadNotesChange = (next: CalendarNotes) => {
    setPadNotes(next);
    try {
      window.localStorage.setItem(PAD_NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota failures
    }
  };

  // Create / Edit modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(null);
  const [formKind, setFormKind] = useState<'session' | 'task' | 'homework' | 'examPrep'>('task');
  const [formDate, setFormDate] = useState(today);
  const [formSubjectId, setFormSubjectId] = useState(subjects[0]?.id || '');
  const [formTitle, setFormTitle] = useState('');
  const [formStartTime, setFormStartTime] = useState('16:00');
  const [formEndTime, setFormEndTime] = useState('17:00');
  const [formMinutes, setFormMinutes] = useState('45');
  const [formPriority, setFormPriority] = useState<SubjectPriority>('medium');

  const allEvents = useMemo<CalendarEventItem[]>(() => {
    const items: CalendarEventItem[] = [];

    dailySessions.forEach((s) => {
      if (s.isBreak) return;
      items.push({
        uid: `ds-${s.id}`,
        rawId: s.id,
        kind: 'session',
        date: s.date,
        title: s.topic,
        subtitle: `${s.startTime}–${s.endTime} · ${s.subjectName}`,
        subjectId: s.subjectId,
        startTime: s.startTime,
        endTime: s.endTime,
        color: '#3B82F6',
        badgeCls: 'bg-[var(--accent-soft)] text-[#3B82F6] border-blue-200',
        badgeLabel: 'Session',
        targetSection: 'planner',
      });
    });

    plannerTasks.forEach((t) => {
      const sub = subjects.find((s) => s.id === t.subjectId);
      items.push({
        uid: `pt-${t.id}`,
        rawId: t.id,
        kind: 'task',
        date: t.dueDate,
        title: t.title,
        subtitle: `${sub?.name || 'Study'} · ${t.plannedMinutes}m${t.completed ? ' (Done)' : ''}`,
        subjectId: t.subjectId,
        plannedMinutes: t.plannedMinutes,
        priority: t.priority,
        color: '#8B5CF6',
        badgeCls: 'bg-[var(--accent-soft)] text-[#8B5CF6] border-purple-200',
        badgeLabel: 'Task',
        targetSection: 'planner',
      });
    });

    homeworkItems.forEach((h) => {
      items.push({
        uid: `hw-${h.id}`,
        rawId: h.id,
        kind: 'homework',
        date: h.dueDate,
        title: h.title,
        subtitle: `Homework · ${h.subjectName}${h.completed ? ' (Submitted)' : ''}`,
        subjectId: h.subjectId,
        priority: h.priority,
        color: '#F59E0B',
        badgeCls: 'bg-amber-50 text-[#F59E0B] border-amber-200',
        badgeLabel: 'Homework',
        targetSection: 'homework',
      });
    });

    examPrepPlans.forEach((ex) => {
      items.push({
        uid: `ep-${ex.id}`,
        rawId: ex.id,
        kind: 'examPrep',
        date: ex.examDate,
        title: ex.examName,
        subtitle: `Exam · ${ex.subjectName}`,
        subjectId: ex.subjectId,
        color: '#EF4444',
        badgeCls: 'bg-red-50 text-[#EF4444] border-red-200',
        badgeLabel: 'Exam',
        targetSection: 'exams',
      });
    });

    exams.forEach((ex) => {
      items.push({
        uid: `ex-${ex.id}`,
        rawId: ex.id,
        kind: 'examMock',
        date: ex.date,
        title: ex.title,
        subtitle: `Mock Test · ${ex.durationMinutes}m`,
        color: '#EF4444',
        badgeCls: 'bg-red-50 text-[#EF4444] border-red-200',
        badgeLabel: 'Test',
        targetSection: 'tests',
      });
    });

    revisions
      .filter((r) => !r.completed)
      .forEach((r) => {
        const sub = subjects.find((s) => s.id === r.subjectId);
        items.push({
          uid: `rv-${r.id}`,
          rawId: r.id,
          kind: 'revision',
          date: r.nextDueDate,
          title: `Revise: ${r.topic}`,
          subtitle: `${sub?.name || 'Revision'} · Stage ${r.stageIndex + 1}`,
          subjectId: r.subjectId,
          color: '#EC4899',
          badgeCls: 'bg-pink-50 text-[#EC4899] border-pink-200',
          badgeLabel: 'Revision',
          targetSection: 'revisions',
        });
      });

    return items;
  }, [dailySessions, plannerTasks, homeworkItems, examPrepPlans, exams, revisions, subjects]);

  const monthDays = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toLocalDateString(new Date(y, m - 1, d)));
    }
    return cells;
  }, [selectedDate]);

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(selectedDate, i - 3)),
    [selectedDate]
  );

  const selectedDayEvents = useMemo(
    () => allEvents.filter((e) => e.date === selectedDate),
    [allEvents, selectedDate]
  );

  const shiftMonth = (delta: number) => {
    const [y, m] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setSelectedDate(toLocalDateString(dt));
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormKind('task');
    setFormDate(selectedDate);
    setFormSubjectId(subjects[0]?.id || '');
    setFormTitle('');
    setFormStartTime('16:00');
    setFormEndTime('17:00');
    setFormMinutes('45');
    setFormPriority('medium');
    setEventModalOpen(true);
  };

  const openEditModal = (ev: CalendarEventItem) => {
    if (ev.kind === 'examMock' || ev.kind === 'revision') {
      setActiveSection(ev.targetSection);
      return;
    }
    setEditingEvent(ev);
    setFormKind(ev.kind);
    setFormDate(ev.date);
    setFormSubjectId(ev.subjectId || subjects[0]?.id || '');
    setFormTitle(ev.title);
    setFormStartTime(ev.startTime || '16:00');
    setFormEndTime(ev.endTime || '17:00');
    setFormMinutes(String(ev.plannedMinutes || 45));
    setFormPriority(ev.priority || 'medium');
    setEventModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const sub = subjects.find((s) => s.id === formSubjectId) || subjects[0];

    const toMins = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
    };
    const computedDuration = Math.max(15, toMins(formEndTime) - toMins(formStartTime) || 60);

    if (editingEvent) {
      if (editingEvent.kind === 'session') {
        updateDailySession(editingEvent.rawId, {
          date: formDate,
          subjectId: sub?.id || '',
          subjectName: sub?.name || 'Study',
          topic: formTitle.trim(),
          startTime: formStartTime,
          endTime: formEndTime,
          durationMinutes: computedDuration,
        });
      } else if (editingEvent.kind === 'task') {
        updatePlannerTask(editingEvent.rawId, {
          dueDate: formDate,
          subjectId: sub?.id || '',
          title: formTitle.trim(),
          topic: formTitle.trim(),
          plannedMinutes: Math.max(10, Number(formMinutes) || 45),
          priority: formPriority,
        });
      } else if (editingEvent.kind === 'homework') {
        updateHomeworkItem(editingEvent.rawId, {
          dueDate: formDate,
          subjectId: sub?.id || '',
          subjectName: sub?.name || 'General',
          title: formTitle.trim(),
          priority: formPriority,
        });
      } else if (editingEvent.kind === 'examPrep') {
        updateExamPrepPlan(editingEvent.rawId, {
          examDate: formDate,
          subjectId: sub?.id || '',
          subjectName: sub?.name || 'General',
          examName: formTitle.trim(),
        });
      }
      pushToast('success', 'Calendar event updated');
    } else {
      if (formKind === 'session') {
        addDailySession({
          date: formDate,
          startTime: formStartTime,
          endTime: formEndTime,
          durationMinutes: computedDuration,
          subjectId: sub?.id || '',
          subjectName: sub?.name || 'Study',
          topic: formTitle.trim(),
          priority: formPriority,
          sessionType: 'new_learning',
          isBreak: false,
          completed: false,
          aiGenerated: false,
        });
      } else if (formKind === 'task') {
        addPlannerTask({
          title: formTitle.trim(),
          subjectId: sub?.id || '',
          topic: formTitle.trim(),
          dueDate: formDate,
          priority: formPriority,
          plannedMinutes: Math.max(10, Number(formMinutes) || 45),
        });
      } else if (formKind === 'homework') {
        addHomeworkItem({
          title: formTitle.trim(),
          subjectId: sub?.id || '',
          subjectName: sub?.name || 'General',
          chapter: 'Assignment',
          description: '',
          dueDate: formDate,
          priority: formPriority,
          subtasks: [],
        });
      } else if (formKind === 'examPrep') {
        addExamPrepPlan({
          examName: formTitle.trim(),
          subjectId: sub?.id || '',
          subjectName: sub?.name || 'General',
          examDate: formDate,
          chapters: [],
        });
      }
      setSelectedDate(formDate);
      pushToast('success', 'Calendar event created');
    }

    setEventModalOpen(false);
    setEditingEvent(null);
  };

  const handleDeleteEvent = (ev: CalendarEventItem) => {
    if (ev.kind === 'session') deleteDailySession(ev.rawId);
    else if (ev.kind === 'task') deletePlannerTask(ev.rawId);
    else if (ev.kind === 'homework') deleteHomeworkItem(ev.rawId);
    else if (ev.kind === 'examPrep') deleteExamPrepPlan(ev.rawId);
    else if (ev.kind === 'revision') deleteRevisionItem(ev.rawId);
    else {
      setActiveSection(ev.targetSection);
      return;
    }
    pushToast('info', 'Calendar event removed');
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Header & Colour Legend */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[#8B5CF6]">
            <CalendarIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">Unified Academic Calendar</h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#3B82F6]" />Sessions</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />Planner Tasks</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />Homework</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />Exams</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#EC4899]" />Revisions</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1">
            {(['monthly', 'weekly', 'daily', 'pad'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize whitespace-nowrap ${
                  viewMode === m ? 'bg-white text-[#6366F1] shadow-xs' : 'text-[var(--text-muted)]'
                }`}
              >
                {m === 'pad' ? 'Tear-Off Pad' : m}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            Today
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {viewMode === 'pad' ? (
        <div className="ss-card rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Interactive Tear-Off Desk Pad
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Drag any sheet edge to tear to the next month. Click any date to zoom in and pin a sticky note saved locally in your browser.
              </p>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
              {Object.keys(padNotes).length} pinned note{Object.keys(padNotes).length === 1 ? '' : 's'}
            </span>
          </div>
          <TearOffCalendar
            notes={padNotes}
            onNotesChange={handlePadNotesChange}
            accent={themePalette.panelAccentHex}
            weekStartsOn={1}
          />
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Calendar Grid */}
        <div className="ss-card rounded-2xl p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {viewMode === 'monthly'
                ? selectedDate.slice(0, 7)
                : viewMode === 'weekly'
                ? `${formatDateShort(weekDates[0])} – ${formatDateShort(weekDates[6])}`
                : formatDateLong(selectedDate)}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  viewMode === 'monthly' ? shiftMonth(-1) : setSelectedDate(addDays(selectedDate, -7))
                }
                aria-label="Previous"
                className="rounded-lg border border-[var(--border-hairline)] bg-white p-1.5 text-[var(--text-secondary)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  viewMode === 'monthly' ? shiftMonth(1) : setSelectedDate(addDays(selectedDate, 7))
                }
                aria-label="Next"
                className="rounded-lg border border-[var(--border-hairline)] bg-white p-1.5 text-[var(--text-secondary)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {viewMode === 'monthly' && (
            <>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--text-muted)] mb-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthDays.map((d, idx) => {
                  if (!d) return <div key={`blank-${idx}`} className="h-20 rounded-xl bg-transparent" />;
                  const dayEvents = allEvents.filter((e) => e.date === d);
                  const isSelected = d === selectedDate;
                  const isToday = d === today;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={`flex h-20 flex-col justify-between rounded-xl border p-2 text-left transition-all ${
                        isSelected
                          ? 'border-[#6366F1] bg-indigo-50/70 ring-2 ring-[#6366F1]/25'
                          : isToday
                          ? 'border-[#06B6D4] bg-cyan-50/30'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-white'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {Number(d.slice(8))}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {dayEvents.slice(0, 4).map((ev) => (
                          <span
                            key={ev.uid}
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: ev.color }}
                            title={ev.title}
                          />
                        ))}
                        {dayEvents.length > 4 && (
                          <span className="text-[9px] font-bold text-[var(--text-muted)]">+{dayEvents.length - 4}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {viewMode === 'weekly' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
              {weekDates.map((d) => {
                const dayEvents = allEvents.filter((e) => e.date === d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`rounded-xl border p-3 text-left min-h-[180px] flex flex-col gap-2 ${
                      d === selectedDate
                        ? 'border-[#6366F1] bg-indigo-50/40'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span className="text-xs font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-1">
                      {formatDateShort(d)}
                    </span>
                    {dayEvents.map((ev) => (
                      <span
                        key={ev.uid}
                        className={`rounded-md border px-1.5 py-1 text-[10px] font-medium truncate ${ev.badgeCls}`}
                      >
                        {ev.title}
                      </span>
                    ))}
                  </button>
                );
              })}
            </div>
          )}

          {viewMode === 'daily' && (
            <div className="space-y-2.5">
              {selectedDayEvents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-12 text-center text-xs text-[var(--text-muted)]">
                  No scheduled events on {formatDateLong(selectedDate)}. Click &ldquo;Add Event&rdquo; to schedule one.
                </div>
              ) : (
                selectedDayEvents.map((ev) => (
                  <div
                    key={ev.uid}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: ev.color }} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)] truncate">{ev.title}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{ev.subtitle}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${ev.badgeCls}`}>
                        {ev.badgeLabel}
                      </span>
                      {ev.kind !== 'examMock' && ev.kind !== 'revision' && (
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          aria-label={`Edit ${ev.title}`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white hover:text-[#3B82F6]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {ev.kind !== 'examMock' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev)}
                          aria-label={`Delete ${ev.title}`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Selected Day Agenda Inspector */}
        <div className="ss-card rounded-2xl p-5 lg:col-span-4 space-y-3 h-fit">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Selected Day</p>
              <h3 className="mt-0.5 font-display text-base font-bold text-[var(--text-primary)]">
                {formatDateLong(selectedDate)}
              </h3>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="ss-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#6366F1]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
            </button>
          </div>

          {selectedDayEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 text-center space-y-2">
              <p className="text-xs text-[var(--text-muted)]">
                Nothing scheduled for this date yet.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="ss-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Schedule Event</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedDayEvents.map((ev) => (
                <div
                  key={ev.uid}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 transition-colors hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ev.badgeCls}`}>
                      {ev.badgeLabel}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setActiveSection(ev.targetSection)}
                        className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#6366F1] hover:bg-[var(--accent-soft)]"
                      >
                        Open
                      </button>
                      {ev.kind !== 'examMock' && ev.kind !== 'revision' && (
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          aria-label={`Edit ${ev.title}`}
                          className="rounded-md p-1 text-[var(--text-muted)] hover:text-[#3B82F6]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {ev.kind !== 'examMock' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev)}
                          aria-label={`Delete ${ev.title}`}
                          className="rounded-md p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-[var(--text-primary)]">{ev.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{ev.subtitle}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Create / Edit Calendar Event Modal */}
      {eventModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={editingEvent ? 'Edit calendar event' : 'Add calendar event'}
        >
          <form
            onSubmit={handleSaveEvent}
            className="ss-card ss-enter w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                {editingEvent ? 'Edit Calendar Event' : 'Create Calendar Event'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEventModalOpen(false);
                  setEditingEvent(null);
                }}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!editingEvent && (
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Event Category</label>
                <select
                  value={formKind}
                  onChange={(e) =>
                    setFormKind(e.target.value as 'session' | 'task' | 'homework' | 'examPrep')
                  }
                  className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                >
                  <option value="task">Study Task (Planner)</option>
                  <option value="session">Time-Blocked Study Session</option>
                  <option value="homework">Homework Deadline</option>
                  <option value="examPrep">Exam Date Reminder</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {formKind === 'examPrep' ? 'Exam Name' : formKind === 'session' ? 'Study Topic' : 'Title'}
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Electrostatics Revision"
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Date</label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Subject</label>
                <select
                  value={formSubjectId}
                  onChange={(e) => setFormSubjectId(e.target.value)}
                  className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formKind === 'session' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">End Time</label>
                  <input
                    type="time"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {(formKind === 'task' || formKind === 'homework') && (
              <div className="grid grid-cols-2 gap-3">
                {formKind === 'task' && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Planned Minutes</label>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={formMinutes}
                      onChange={(e) => setFormMinutes(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                    />
                  </div>
                )}
                <div className={formKind === 'homework' ? 'col-span-2' : ''}>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as SubjectPriority)}
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-3">
              <button
                type="button"
                onClick={() => {
                  setEventModalOpen(false);
                  setEditingEvent(null);
                }}
                className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button type="submit" className="ss-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">
                {editingEvent ? 'Save Changes' : 'Save Event'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
