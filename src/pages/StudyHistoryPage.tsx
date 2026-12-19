import React, { useMemo, useState } from 'react';
import {
  Clock,
  Download,
  Edit3,
  FilterX,
  History,
  Plus,
  Search,
  Timer,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatHoursDecimal, formatMinutes } from '../utils/date';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';

export const StudyHistoryPage: React.FC = () => {
  const {
    subjects,
    studyLogs,
    deleteStudyEntry,
    openAddEntryModal,
    openEditEntryModal,
    exportStudyLogsCsv,
    todayMinutes,
    weeklyProgress,
    monthlyMinutes,
    globalSearch,
    setGlobalSearch,
  } = useStudy();

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'manual' | 'focus'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const effectiveSearch = search || globalSearch;

  const sortedLogs = useMemo(() => {
    return [...studyLogs].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });
  }, [studyLogs]);

  const filteredLogs = useMemo(() => {
    const q = effectiveSearch.trim().toLowerCase();
    return sortedLogs.filter((entry) => {
      if (subjectFilter !== 'all' && entry.subjectId !== subjectFilter) return false;
      if (sourceFilter !== 'all' && entry.source !== sourceFilter) return false;
      if (fromDate && entry.date < fromDate) return false;
      if (toDate && entry.date > toDate) return false;
      if (q) {
        const hay = `${entry.subjectName} ${entry.chapter || ''} ${entry.topic} ${entry.notes || ''} ${entry.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sortedLogs, subjectFilter, sourceFilter, fromDate, toDate, effectiveSearch]);

  const filteredTotalMinutes = useMemo(
    () => filteredLogs.reduce((acc, l) => acc + l.minutes, 0),
    [filteredLogs]
  );

  const hasFilters = Boolean(
    subjectFilter !== 'all' || sourceFilter !== 'all' || fromDate || toDate || effectiveSearch.trim()
  );

  const clearFilters = () => {
    setSubjectFilter('all');
    setSourceFilter('all');
    setFromDate('');
    setToDate('');
    setSearch('');
    if (globalSearch) setGlobalSearch('');
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Header & Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Today</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {formatMinutes(todayMinutes)}
          </p>
        </div>
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Last 7 Days</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {weeklyProgress.completedHours.toFixed(1)}h
          </p>
        </div>
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">This Month</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {formatHoursDecimal(monthlyMinutes)}h
          </p>
        </div>
        <div className="ss-card rounded-2xl p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Filtered Total</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#10B981]">
            {formatMinutes(filteredTotalMinutes)}
          </p>
        </div>
      </div>

      {/* Main History Table Card */}
      <section className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[#3B82F6]">
              <History className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Complete Study History
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {filteredLogs.length} of {studyLogs.length} session{studyLogs.length === 1 ? '' : 's'} shown · Newest first
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportStudyLogsCsv}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={openAddEntryModal}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Study Entry</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic, subject, or notes..."
              className="ss-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | 'manual' | 'focus')}
            aria-label="Filter by entry source"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="all">All Sources</option>
            <option value="manual">Manual Logs</option>
            <option value="focus">Focus Timer</option>
          </select>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ss-btn-secondary inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-xs"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {filteredLogs.length === 0 ? (
            <EmptyStateIllustration
              variant="notebook"
              title={studyLogs.length === 0 ? 'Your study notebook is ready' : 'No matching entries found'}
              description={
                studyLogs.length === 0
                  ? 'Log your first study session to start tracking streaks, XP, subject balance, and confidence trends.'
                  : 'Try adjusting your subject, source, or date filters to view saved sessions.'
              }
              actionLabel={studyLogs.length === 0 ? 'Log First Study Session' : undefined}
              onAction={studyLogs.length === 0 ? openAddEntryModal : undefined}
            />
          ) : (
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4 font-semibold">Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Subject</th>
                  <th className="py-2.5 pr-4 font-semibold">Topic &amp; Notes</th>
                  <th className="py-2.5 pr-4 font-semibold">Source</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Duration</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Confidence</th>
                  <th className="py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredLogs.map((entry) => {
                  const sub = subjects.find((s) => s.id === entry.subjectId);
                  return (
                    <tr key={entry.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                      <td className="py-3 pr-4 font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${sub?.color || '#6366F1'}16`,
                            color: sub?.color || '#6366F1',
                          }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: sub?.color || '#6366F1' }}
                          />
                          {entry.subjectName}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-[var(--text-primary)]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-medium">{entry.topic}</p>
                          {entry.chapter && (
                            <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                              {entry.chapter}
                            </span>
                          )}
                        </div>
                        {(entry.notes || (entry.startTime && entry.endTime)) && (
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {entry.startTime && entry.endTime ? `${entry.startTime}–${entry.endTime}` : ''}
                            {entry.startTime && entry.endTime && entry.notes ? ' · ' : ''}
                            {entry.notes || ''}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              entry.source === 'focus'
                                ? 'bg-cyan-50 text-[#06B6D4]'
                                : 'bg-[var(--accent-soft)] text-[#6366F1]'
                            }`}
                          >
                            {entry.source === 'focus' ? <Timer className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                            {entry.source === 'focus' ? 'Focus' : 'Manual'}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              entry.activityType === 'practice'
                                ? 'bg-emerald-50 text-[#10B981]'
                                : 'bg-[var(--accent-soft)] text-[#3B82F6]'
                            }`}
                          >
                            {entry.activityType === 'practice' ? 'Practice' : 'Study'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold text-[var(--text-primary)] whitespace-nowrap">
                        {formatMinutes(entry.minutes)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold text-[var(--text-primary)] whitespace-nowrap">
                        {entry.confidence}/5
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === entry.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteStudyEntry(entry.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-[#EF4444] px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-[var(--border-hairline)] bg-white px-2 py-1 text-[11px] text-[var(--text-muted)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditEntryModal(entry)}
                              aria-label={`Edit ${entry.topic}`}
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[#3B82F6]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              aria-label={`Delete ${entry.topic}`}
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-[#EF4444]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
