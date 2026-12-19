import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Bot,
  Clock,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { SubjectPriority } from '../types/studysprint';
import { computeSubjectLearningTimeBreakdown } from '../utils/analytics';
import { formatDateShort, formatMinutes } from '../utils/date';
import { fetchSubjectIntelligenceWithAI } from '../services/aiClient';
import { SubjectMotif } from '../components/SubjectMotif';

const SUBJECT_PALETTE = [
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#10B981',
  '#F59E0B',
  '#06B6D4',
  '#EF4444',
  '#6366F1',
];

export const SubjectsPage: React.FC = () => {
  const {
    profile,
    subjects,
    studyLogs,
    exams,
    dailyQuizAttempts,
    addSubject,
    updateSubject,
    deleteSubject,
    subjectStats,
    openAddEntryModal,
    aiStatus,
    pushToast,
  } = useStudy();

  const [newName, setNewName] = useState('');
  const [newPriority, setNewPriority] = useState<SubjectPriority>('medium');
  const [newColor, setNewColor] = useState(SUBJECT_PALETTE[0]);
  const [newChapters, setNewChapters] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id || '');
  const [chapterInput, setChapterInput] = useState('');
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiIntelBySubject, setAiIntelBySubject] = useState<
    Record<
      string,
      {
        assessment: string;
        chapterPriorities: string[];
        studyTips: string[];
        missingDataNote: string;
      }
    >
  >({});

  const visibleSubjects = useMemo(
    () => subjects.filter((s) => (showArchived ? true : !s.archived)),
    [subjects, showArchived]
  );

  const selectedStat =
    subjectStats.find((s) => s.subject.id === selectedSubjectId) || subjectStats[0] || null;

  const learningBreakdown = useMemo(
    () =>
      computeSubjectLearningTimeBreakdown({
        subjects,
        studyLogs,
        exams,
        dailyQuizAttempts,
      }),
    [subjects, studyLogs, exams, dailyQuizAttempts]
  );

  const selectedTimeBreakdown = useMemo(
    () =>
      learningBreakdown.bySubject.find((b) => b.subject.id === selectedStat?.subject.id) || null,
    [learningBreakdown, selectedStat]
  );

  const selectedTimeline = useMemo(
    () =>
      selectedStat
        ? learningBreakdown.timeline.filter((item) => item.subjectId === selectedStat.subject.id)
        : [],
    [learningBreakdown, selectedStat]
  );

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const chapters = newChapters
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const created = addSubject({
      name: trimmed,
      color: newColor,
      priority: newPriority,
      topics: chapters,
      chapters,
      confidenceRating: 3,
    });
    setSelectedSubjectId(created.id);
    setNewName('');
    setNewChapters('');
    pushToast('success', `Added subject "${created.name}"`);
  };

  const handleAddChapter = (subId: string) => {
    const ch = chapterInput.trim();
    if (!ch) return;
    const sub = subjects.find((s) => s.id === subId);
    if (!sub) return;
    const existing = sub.chapters || sub.topics || [];
    if (existing.includes(ch)) return;
    updateSubject(subId, {
      chapters: [...existing, ch],
      topics: [...new Set([...sub.topics, ch])],
    });
    setChapterInput('');
  };

  const handleRemoveChapter = (subId: string, ch: string) => {
    const sub = subjects.find((s) => s.id === subId);
    if (!sub) return;
    updateSubject(subId, {
      chapters: (sub.chapters || sub.topics).filter((x) => x !== ch),
      topics: sub.topics.filter((x) => x !== ch),
    });
  };

  const handleRunIntelligence = async (subId: string) => {
    const stat = subjectStats.find((s) => s.subject.id === subId);
    if (!stat) return;
    if (!profile.aiEnabled || !aiStatus.configured) {
      pushToast('error', 'AI service is unavailable or disabled in Settings.');
      return;
    }
    setAiLoadingId(subId);
    try {
      const intel = await fetchSubjectIntelligenceWithAI({
        subjectSnapshot: {
          name: stat.subject.name,
          priority: stat.subject.priority,
          chapters: stat.subject.chapters || stat.subject.topics,
          selfConfidenceBaseline: stat.subject.confidenceRating,
          loggedSessions: stat.totalSessions,
          totalMinutes: stat.totalMinutes,
          weeklyMinutes: stat.weeklyMinutes,
          averageSessionConfidence: stat.averageConfidence,
          examAveragePercent: stat.examAveragePercent,
          lastStudiedDate: stat.lastStudiedDate,
        },
        studentClass: profile.studentClass,
        board: profile.board,
        model: profile.aiModel,
      });
      setAiIntelBySubject((prev) => ({ ...prev, [subId]: intel }));
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to fetch subject insights.');
    } finally {
      setAiLoadingId(null);
    }
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Add Subject Form */}
      <form onSubmit={handleAddSubject} className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[#6366F1]">
              <BookOpen className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Subjects &amp; Chapter Manager
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Manage subjects, colour badges, syllabus chapters, self-confidence ratings, and AI insights
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="accent-[#6366F1]"
            />
            Show Archived
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New subject name (e.g., Biology)"
            className="ss-input rounded-xl px-3 py-2 text-xs lg:col-span-2"
            required
          />
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as SubjectPriority)}
            aria-label="Subject priority"
            className="ss-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <input
            type="text"
            value={newChapters}
            onChange={(e) => setNewChapters(e.target.value)}
            placeholder="Chapters (comma separated)"
            className="ss-input rounded-xl px-3 py-2 text-xs lg:col-span-2"
          />
          <button
            type="submit"
            className="ss-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Subject</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">Subject Colour:</span>
          {SUBJECT_PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setNewColor(c)}
              aria-label={`Select color ${c}`}
              className={`h-6 w-6 rounded-full transition-transform ${
                newColor === c ? 'scale-115 ring-2 ring-[#172033] ring-offset-2' : ''
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </form>

      {/* Subjects Grid + Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2 h-fit">
          {visibleSubjects.map((sub) => {
            const stat = subjectStats.find((s) => s.subject.id === sub.id);
            const active = selectedStat?.subject.id === sub.id;
            const chapters = sub.chapters || sub.topics || [];
            return (
              <div
                key={sub.id}
                onClick={() => setSelectedSubjectId(sub.id)}
                className={`ss-card ss-card-interactive cursor-pointer rounded-2xl p-4 transition-all ${
                  active ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-border)]' : ''
                } ${sub.archived ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                    >
                      <SubjectMotif subjectName={sub.name} color={sub.color} size={22} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">{sub.name}</h3>
                      <p className="mt-0.5 text-[11px] capitalize text-[var(--text-muted)]">
                        {sub.priority} priority · {chapters.length} chapter{chapters.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => updateSubject(sub.id, { archived: !sub.archived })}
                      title={sub.archived ? 'Unarchive subject' : 'Archive subject'}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    {subjects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteSubject(sub.id)}
                        title="Delete subject"
                        className="rounded p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-elevated)] p-2.5 text-center text-[11px]">
                  <div>
                    <p className="text-[var(--text-muted)]">Total</p>
                    <p className="font-mono font-bold text-[var(--text-primary)]">{formatMinutes(stat?.totalMinutes || 0)}</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">This Week</p>
                    <p className="font-mono font-bold text-[#3B82F6]">{formatMinutes(stat?.weeklyMinutes || 0)}</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Confidence</p>
                    <p className="font-mono font-bold text-[#10B981]">
                      {stat?.averageConfidence ? `${stat.averageConfidence}/5` : `${sub.confidenceRating || 3}/5`}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Subject Detail & AI Intelligence */}
        {selectedStat && (
          <div className="ss-card rounded-2xl p-5 lg:col-span-5 space-y-4 h-fit">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                  <SubjectMotif subjectName={selectedStat.subject.name} color={selectedStat.subject.color} size={24} />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {selectedStat.subject.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Last studied: {selectedStat.lastStudiedDate ? formatDateShort(selectedStat.lastStudiedDate) : 'Not logged yet'} ·{' '}
                    {selectedStat.totalSessions} session(s)
                  </p>
                </div>
              </div>
              <select
                value={selectedStat.subject.priority}
                onChange={(e) =>
                  updateSubject(selectedStat.subject.id, { priority: e.target.value as SubjectPriority })
                }
                aria-label="Update priority"
                className="ss-input rounded-lg px-2.5 py-1 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            {/* Colour Swatch Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">Tag Colour:</span>
              {SUBJECT_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => updateSubject(selectedStat.subject.id, { color: c })}
                  className={`h-5 w-5 rounded-full ${
                    selectedStat.subject.color === c ? 'ring-2 ring-[#172033] ring-offset-1' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            {/* Self-Confidence Rating Slider */}
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">Self-Confidence Baseline</span>
                <span className="font-mono font-bold text-[#6366F1]">
                  {selectedStat.subject.confidenceRating || 3}/5
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={selectedStat.subject.confidenceRating || 3}
                onChange={(e) =>
                  updateSubject(selectedStat.subject.id, { confidenceRating: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#6366F1]"
              />
            </div>

            {/* Chapters Manager */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Syllabus Chapters ({(selectedStat.subject.chapters || selectedStat.subject.topics).length})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chapterInput}
                  onChange={(e) => setChapterInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChapter(selectedStat.subject.id);
                    }
                  }}
                  placeholder="Add chapter or topic..."
                  className="ss-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAddChapter(selectedStat.subject.id)}
                  className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(selectedStat.subject.chapters || selectedStat.subject.topics).map((ch) => (
                  <span
                    key={ch}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                  >
                    {ch}
                    <button
                      type="button"
                      onClick={() => handleRemoveChapter(selectedStat.subject.id, ch)}
                      className="text-[var(--text-muted)] hover:text-[#EF4444]"
                      aria-label={`Remove ${ch}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* AI Subject Intelligence */}
            <div className="border-t border-[var(--border-hairline)] pt-3 space-y-3">
              <button
                type="button"
                onClick={() => handleRunIntelligence(selectedStat.subject.id)}
                disabled={aiLoadingId === selectedStat.subject.id || !profile.aiEnabled || !aiStatus.configured}
                className="ss-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
              >
                {aiLoadingId === selectedStat.subject.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>Analyze {selectedStat.subject.name} with AI</span>
              </button>

              {aiIntelBySubject[selectedStat.subject.id] && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-xs space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-[#6366F1]">
                    <Bot className="h-3.5 w-3.5" />
                    <span>AI Subject Assessment</span>
                  </div>
                  <p className="text-[var(--text-primary)]">{aiIntelBySubject[selectedStat.subject.id].assessment}</p>
                  {aiIntelBySubject[selectedStat.subject.id].chapterPriorities.length > 0 && (
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">Priority Chapters:</p>
                      <ul className="list-disc pl-4 text-[var(--text-secondary)]">
                        {aiIntelBySubject[selectedStat.subject.id].chapterPriorities.map((cp, i) => (
                          <li key={i}>{cp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {aiIntelBySubject[selectedStat.subject.id].studyTips.length > 0 && (
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">Actionable Study Tips:</p>
                      <ul className="list-disc pl-4 text-[var(--text-secondary)]">
                        {aiIntelBySubject[selectedStat.subject.id].studyTips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {aiIntelBySubject[selectedStat.subject.id].missingDataNote && (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Note: {aiIntelBySubject[selectedStat.subject.id].missingDataNote}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Time-Wise Subject Learning Tracker */}
      {selectedStat && selectedTimeBreakdown && (
        <section className="ss-card rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: selectedStat.subject.color }}
              >
                <Clock className="h-4.5 w-4.5" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Time-Wise Learning Tracker — {selectedStat.subject.name}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Real learning time separated across Study, Practice, Formal Tests, and Daily Quizzes
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openAddEntryModal}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Study / Practice</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Total Combined</p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {formatMinutes(selectedTimeBreakdown.totalMinutes)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
              <p className="text-[11px] font-medium text-[var(--accent-primary)]">Study Time</p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {formatMinutes(selectedTimeBreakdown.studyMinutes)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
              <p className="text-[11px] font-medium text-[var(--color-success)]">Practice Time</p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {formatMinutes(selectedTimeBreakdown.practiceMinutes)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
              <p className="text-[11px] font-medium text-[var(--color-purple)]">Test Time</p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {formatMinutes(selectedTimeBreakdown.testMinutes)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
              <p className="text-[11px] font-medium text-[var(--color-cyan)]">Daily Quiz Time</p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {formatMinutes(selectedTimeBreakdown.quizMinutes)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Chapter-wise time distribution */}
            <div className="lg:col-span-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[var(--text-primary)]">Chapter-Wise Time Breakdown</h4>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {selectedTimeBreakdown.chapters.length} topic(s)
                </span>
              </div>
              {selectedTimeBreakdown.chapters.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4">
                  No chapter sessions logged for {selectedStat.subject.name} yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {selectedTimeBreakdown.chapters.map((ch) => {
                    const maxChMin = selectedTimeBreakdown.chapters[0]?.minutes || 1;
                    const barPct = Math.max(8, Math.round((ch.minutes / maxChMin) * 100));
                    return (
                      <div key={ch.chapter} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)] truncate pr-2">{ch.chapter}</span>
                          <span className="font-mono font-semibold text-[var(--text-secondary)] shrink-0">
                            {formatMinutes(ch.minutes)} · {formatDateShort(ch.lastDate)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: selectedStat.subject.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Subject Learning Timeline */}
            <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[var(--text-primary)]">Subject Learning Timeline</h4>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {selectedTimeline.length} recorded event{selectedTimeline.length === 1 ? '' : 's'}
                </span>
              </div>
              {selectedTimeline.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-8 text-center">
                  <p className="text-xs font-medium text-[var(--text-primary)]">No timeline records yet</p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    Log study sessions, complete tests, or play a daily quiz for {selectedStat.subject.name}.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {selectedTimeline.slice(0, 25).map((item) => {
                    const badgeStyle =
                      item.category === 'study'
                        ? 'bg-[var(--accent-soft)] text-[#3B82F6]'
                        : item.category === 'practice'
                        ? 'bg-emerald-50 text-[#10B981]'
                        : item.category === 'test'
                        ? 'bg-[var(--accent-soft)] text-[#8B5CF6]'
                        : 'bg-cyan-50 text-[#06B6D4]';
                    const badgeLabel =
                      item.category === 'study'
                        ? 'Study'
                        : item.category === 'practice'
                        ? 'Practice'
                        : item.category === 'test'
                        ? 'Test'
                        : 'Daily Quiz';
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}>
                              {badgeLabel}
                            </span>
                            <span className="font-semibold text-[var(--text-primary)] truncate">{item.topic}</span>
                            {item.chapter && item.chapter !== item.topic && (
                              <span className="text-[11px] text-[var(--text-muted)]">({item.chapter})</span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {formatDateShort(item.date)}
                            {item.startTime && item.endTime ? ` · ${item.startTime}–${item.endTime}` : ''}
                            {item.confidence ? ` · Confidence ${item.confidence}/5` : ''}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-[var(--text-primary)] shrink-0">
                          {formatMinutes(item.minutes)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
