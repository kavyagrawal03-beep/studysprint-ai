import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardList,
  Edit3,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { HomeworkItem, SubjectPriority } from '../types/studysprint';
import { addDays, getTodayStr } from '../utils/date';
import { breakdownHomeworkWithAI } from '../services/aiClient';
import { generateId } from '../utils/storage';

export const HomeworkPage: React.FC = () => {
  const {
    profile,
    subjects,
    homeworkItems,
    addHomeworkItem,
    updateHomeworkItem,
    toggleHomeworkComplete,
    deleteHomeworkItem,
    aiStatus,
    pushToast,
  } = useStudy();

  const today = getTodayStr();
  const [filter, setFilter] = useState<'all' | 'pending' | 'due_soon' | 'overdue' | 'completed'>('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [chapter, setChapter] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(addDays(today, 1));
  const [priority, setPriority] = useState<SubjectPriority>('medium');
  const [aiBreakingId, setAiBreakingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const pending = homeworkItems.filter((h) => !h.completed).length;
    const overdue = homeworkItems.filter((h) => !h.completed && h.dueDate < today).length;
    const dueSoon = homeworkItems.filter(
      (h) => !h.completed && h.dueDate >= today && h.dueDate <= addDays(today, 2)
    ).length;
    const completed = homeworkItems.filter((h) => h.completed).length;
    return { pending, overdue, dueSoon, completed };
  }, [homeworkItems, today]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return homeworkItems
      .filter((h) => {
        if (filter === 'pending' && h.completed) return false;
        if (filter === 'overdue' && (h.completed || h.dueDate >= today)) return false;
        if (filter === 'due_soon' && (h.completed || h.dueDate < today || h.dueDate > addDays(today, 2))) return false;
        if (filter === 'completed' && !h.completed) return false;
        if (subjectFilter !== 'all' && h.subjectId !== subjectFilter) return false;
        if (q) {
          const hay = `${h.title} ${h.subjectName} ${h.chapter} ${h.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [homeworkItems, filter, subjectFilter, search, today]);

  const startEdit = (hw: HomeworkItem) => {
    setEditingId(hw.id);
    setTitle(hw.title);
    setSubjectId(hw.subjectId);
    setChapter(hw.chapter);
    setDescription(hw.description);
    setDueDate(hw.dueDate);
    setPriority(hw.priority);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setChapter('');
    setDescription('');
    setDueDate(addDays(today, 1));
    setPriority('medium');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const sub = subjects.find((s) => s.id === subjectId);

    if (editingId) {
      updateHomeworkItem(editingId, {
        title: title.trim(),
        subjectId,
        subjectName: sub?.name || 'General',
        chapter: chapter.trim() || 'General',
        description: description.trim(),
        dueDate,
        priority,
      });
      pushToast('success', 'Homework assignment updated');
    } else {
      addHomeworkItem({
        title: title.trim(),
        subjectId,
        subjectName: sub?.name || 'General',
        chapter: chapter.trim() || 'General',
        description: description.trim(),
        dueDate,
        priority,
        subtasks: [],
      });
      pushToast('success', 'Homework assignment added');
    }
    resetForm();
  };

  const handleAIBreakdown = async (hwId: string) => {
    const hw = homeworkItems.find((h) => h.id === hwId);
    if (!hw) return;
    if (!profile.aiEnabled || !aiStatus.configured) {
      pushToast('error', 'AI service is unavailable or disabled in Settings.');
      return;
    }
    setAiBreakingId(hwId);
    try {
      const res = await breakdownHomeworkWithAI({
        title: hw.title,
        subjectName: hw.subjectName,
        chapter: hw.chapter,
        description: hw.description,
        studentClass: profile.studentClass,
        model: profile.aiModel,
      });
      const existing = hw.subtasks || [];
      const added = res.steps.map((step) => ({
        id: generateId('sub'),
        text: step,
        done: false,
      }));
      updateHomeworkItem(hwId, { subtasks: [...existing, ...added] });
      if (res.strategyTip) pushToast('info', res.strategyTip);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to break down homework.');
    } finally {
      setAiBreakingId(null);
    }
  };

  const toggleSubtask = (hwId: string, subId: string) => {
    const hw = homeworkItems.find((h) => h.id === hwId);
    if (!hw || !hw.subtasks) return;
    updateHomeworkItem(hwId, {
      subtasks: hw.subtasks.map((st) => (st.id === subId ? { ...st, done: !st.done } : st)),
    });
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Status KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter('pending')}
          className="ss-card rounded-2xl p-4 text-left"
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Pending</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">{counts.pending}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter('due_soon')}
          className="ss-card rounded-2xl p-4 text-left"
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Due Within 48h</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#F59E0B]">{counts.dueSoon}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter('overdue')}
          className="ss-card rounded-2xl p-4 text-left"
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Overdue</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#EF4444]">{counts.overdue}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter('completed')}
          className="ss-card rounded-2xl p-4 text-left"
        >
          <p className="text-xs font-medium text-[var(--text-muted)]">Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#10B981]">{counts.completed}</p>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* New / Edit Homework Form */}
        <form onSubmit={handleSave} className="ss-card rounded-2xl p-5 lg:col-span-4 space-y-4 h-fit">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]">
                <ClipboardList className="h-4 w-4" />
              </span>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {editingId ? 'Edit Assignment' : 'Add Assignment'}
              </h2>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Assignment Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Chapter 5 Numerical Worksheet"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Chapter</label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="Chapter name"
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SubjectPriority)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Instructions / Notes</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Questions to solve, teacher instructions..."
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="ss-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{editingId ? 'Save Changes' : 'Save Homework'}</span>
          </button>
        </form>

        {/* Homework List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'due_soon', label: 'Due Soon' },
                  { id: 'overdue', label: 'Overdue' },
                  { id: 'completed', label: 'Completed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === tab.id ? 'bg-white text-[#6366F1] shadow-xs' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search homework..."
                  className="ss-input rounded-xl py-1.5 pl-8 pr-3 text-xs w-44"
                />
              </div>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter homework by subject"
                className="ss-input rounded-xl px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filteredItems.length === 0 ? (
              <div className="ss-card rounded-2xl border-dashed py-12 text-center text-xs text-[var(--text-muted)]">
                No homework items match your filter. Add an assignment on the left to track deadlines.
              </div>
            ) : (
              filteredItems.map((hw) => {
                const sub = subjects.find((s) => s.id === hw.subjectId);
                const isOverdue = !hw.completed && hw.dueDate < today;
                return (
                  <div key={hw.id} className="ss-card rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleHomeworkComplete(hw.id)}
                          aria-label={hw.completed ? 'Mark incomplete' : 'Mark complete'}
                          className="mt-0.5 text-[#6366F1]"
                        >
                          {hw.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <h3
                            className={`font-display text-sm font-bold ${
                              hw.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {hw.title}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold"
                              style={{
                                backgroundColor: `${sub?.color || '#6366F1'}16`,
                                color: sub?.color || '#6366F1',
                              }}
                            >
                              {hw.subjectName}
                            </span>
                            <span>{hw.chapter}</span>
                            <span>·</span>
                            <span className={isOverdue ? 'text-[#EF4444] font-semibold' : ''}>
                              <Calendar className="inline h-3 w-3 mr-0.5" />
                              Due {hw.dueDate}
                              {isOverdue ? ' (Overdue)' : ''}
                            </span>
                            <span className="capitalize">· {hw.priority} priority</span>
                          </div>
                          {hw.description && (
                            <p className="mt-2 text-xs text-[var(--text-secondary)]">{hw.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAIBreakdown(hw.id)}
                          disabled={aiBreakingId === hw.id || !profile.aiEnabled || !aiStatus.configured}
                          className="ss-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#6366F1] disabled:opacity-50"
                        >
                          {aiBreakingId === hw.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3" />
                          )}
                          <span>AI Steps</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(hw)}
                          aria-label={`Edit ${hw.title}`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[#3B82F6]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteHomeworkItem(hw.id);
                            if (editingId === hw.id) resetForm();
                          }}
                          aria-label={`Delete ${hw.title}`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {hw.subtasks && hw.subtasks.length > 0 && (
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
                        <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Action Checklist</p>
                        {hw.subtasks.map((st) => (
                          <label key={st.id} className="flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={st.done}
                              onChange={() => toggleSubtask(hw.id, st.id)}
                              className="accent-[#10B981]"
                            />
                            <span className={st.done ? 'line-through text-[var(--text-muted)]' : ''}>{st.text}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
