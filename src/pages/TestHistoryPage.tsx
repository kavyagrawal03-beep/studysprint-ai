import React, { useMemo, useState } from 'react';
import {
  FileCheck2,
  FilterX,
  Play,
  ScrollText,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { computeGradeFromPercent } from '../utils/analytics';

export const TestHistoryPage: React.FC = () => {
  const {
    exams,
    subjects,
    profile,
    openMarksheet,
    deleteExamAttempt,
    setActiveSection,
    pushToast,
  } = useStudy();

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [perfFilter, setPerfFilter] = useState<'all' | 'high' | 'mid' | 'low'>('all');
  const [fromDate, setFromDate] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const rows = useMemo(() => {
    const list: {
      examId: string;
      attemptId: string;
      title: string;
      date: string;
      submittedAt: number;
      subjectNames: string[];
      subjectIds: string[];
      testMode: string;
      durationSeconds: number;
      totalMarks: number;
      awarded: number;
      pct: number;
      gradeLabel: string;
      gradeColor: string;
    }[] = [];

    exams.forEach((ex) => {
      const subIds = ex.subjectAllocations.map((a) => a.subjectId);
      const subNames = subIds.map((id) => subjects.find((s) => s.id === id)?.name || 'Subject');
      ex.attempts.forEach((att) => {
        const pct = Math.round((att.totalMarksAwarded / Math.max(1, att.maxMarks)) * 100);
        const band = computeGradeFromPercent(pct, profile.gradingScale);
        list.push({
          examId: ex.id,
          attemptId: att.id,
          title: ex.title,
          date: new Date(att.submittedAt).toISOString().slice(0, 10),
          submittedAt: att.submittedAt,
          subjectNames: subNames,
          subjectIds: subIds,
          testMode: ex.testMode || (ex.isFridayCombined ? 'mixed_subject' : 'subject'),
          durationSeconds: att.timeSpentSeconds,
          totalMarks: att.maxMarks,
          awarded: att.totalMarksAwarded,
          pct,
          gradeLabel: band.label,
          gradeColor: band.colorHex,
        });
      });
    });

    return list.sort((a, b) => b.submittedAt - a.submittedAt);
  }, [exams, subjects, profile.gradingScale]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (subjectFilter !== 'all' && !r.subjectIds.includes(subjectFilter)) return false;
      if (modeFilter !== 'all' && r.testMode !== modeFilter) return false;
      if (fromDate && r.date < fromDate) return false;
      if (perfFilter === 'high' && r.pct < 75) return false;
      if (perfFilter === 'mid' && (r.pct < 50 || r.pct >= 75)) return false;
      if (perfFilter === 'low' && r.pct >= 50) return false;
      return true;
    });
  }, [rows, subjectFilter, modeFilter, fromDate, perfFilter]);

  return (
    <div className="space-y-6 ss-enter">
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[#3B82F6]">
            <ScrollText className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Test History &amp; Completed Papers</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {rows.length} completed examination attempt{rows.length === 1 ? '' : 's'} with marksheets and answer keys
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('tests')}
          className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Start New Test</span>
        </button>
      </div>

      <section className="ss-card rounded-2xl p-5 space-y-4">
        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            aria-label="Filter by test type"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="all">All Test Types</option>
            <option value="subject">Subject-wise</option>
            <option value="chapter">Chapter-wise</option>
            <option value="topic">Topic-wise</option>
            <option value="full_syllabus">Full Syllabus</option>
            <option value="mixed_subject">Mixed Subject</option>
            <option value="practice">Practice</option>
            <option value="timed">Timed</option>
          </select>

          <select
            value={perfFilter}
            onChange={(e) => setPerfFilter(e.target.value as typeof perfFilter)}
            aria-label="Filter by performance"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="all">All Scores</option>
            <option value="high">Strong (&ge; 75%)</option>
            <option value="mid">Moderate (50–74%)</option>
            <option value="low">Needs Work (&lt; 50%)</option>
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          />

          <button
            type="button"
            onClick={() => {
              setSubjectFilter('all');
              setModeFilter('all');
              setPerfFilter('all');
              setFromDate('');
            }}
            className="ss-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <FilterX className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-12 text-center text-xs text-[var(--text-muted)]">
            {rows.length === 0
              ? 'No completed test attempts yet. Launch a test in Test Centre to record results here.'
              : 'No completed tests match the active filters.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3 font-semibold">Test Name</th>
                  <th className="py-2.5 pr-3 font-semibold">Subjects</th>
                  <th className="py-2.5 pr-3 font-semibold">Date</th>
                  <th className="py-2.5 pr-3 font-semibold">Time</th>
                  <th className="py-2.5 pr-3 font-semibold text-right">Score</th>
                  <th className="py-2.5 pr-3 font-semibold text-center">Grade</th>
                  <th className="py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filtered.map((item) => {
                  const delKey = `${item.examId}-${item.attemptId}`;
                  return (
                    <tr key={delKey} className="hover:bg-[var(--bg-subtle)]">
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-[var(--text-primary)]">{item.title}</p>
                        <p className="text-[11px] capitalize text-[var(--text-muted)]">
                          {item.testMode.replace('_', ' ')}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-[var(--text-secondary)]">{item.subjectNames.join(', ')}</td>
                      <td className="py-3 pr-3 font-mono text-[var(--text-secondary)]">{item.date}</td>
                      <td className="py-3 pr-3 font-mono text-[var(--text-secondary)]">
                        {Math.floor(item.durationSeconds / 60)}m {item.durationSeconds % 60}s
                      </td>
                      <td className="py-3 pr-3 text-right font-mono font-bold text-[var(--text-primary)]">
                        {item.awarded}/{item.totalMarks} ({item.pct}%)
                      </td>
                      <td className="py-3 pr-3 text-center">
                        <span
                          className="rounded-lg border px-2 py-0.5 font-mono text-[11px] font-bold"
                          style={{
                            borderColor: `${item.gradeColor}40`,
                            backgroundColor: `${item.gradeColor}14`,
                            color: item.gradeColor,
                          }}
                        >
                          {item.gradeLabel}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {confirmDeleteKey === delKey ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteExamAttempt(item.examId, item.attemptId);
                                setConfirmDeleteKey(null);
                                pushToast('info', 'Test attempt removed');
                              }}
                              className="rounded-lg bg-[#EF4444] px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 text-[11px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                openMarksheet(item.examId, item.attemptId, true, 'test-history')
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#047857]"
                            >
                              <FileCheck2 className="h-3 w-3" />
                              <span>Marksheet</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              aria-label="Delete attempt"
                              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-[#EF4444]"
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
          </div>
        )}
      </section>
    </div>
  );
};
