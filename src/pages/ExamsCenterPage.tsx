import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Edit3,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ExamPrepChapter } from '../types/studysprint';
import { addDays, daysBetween, getTodayStr } from '../utils/date';
import { generateExamPrepPlanWithAI } from '../services/aiClient';
import { generateId } from '../utils/storage';

export const ExamsCenterPage: React.FC = () => {
  const {
    profile,
    subjects,
    examPrepPlans,
    addExamPrepPlan,
    updateExamPrepPlan,
    deleteExamPrepPlan,
    setActiveSection,
    aiStatus,
    pushToast,
  } = useStudy();

  const today = getTodayStr();
  const [examName, setExamName] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [examDate, setExamDate] = useState(addDays(today, 14));
  const [chaptersText, setChaptersText] = useState('');
  const [notes, setNotes] = useState('');
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [newChapterInputs, setNewChapterInputs] = useState<Record<string, string>>({});
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);

  const sortedPlans = useMemo(() => {
    return [...examPrepPlans].sort((a, b) => a.examDate.localeCompare(b.examDate));
  }, [examPrepPlans]);

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) return;
    const sub = subjects.find((s) => s.id === subjectId);

    if (editingPlanId) {
      updateExamPrepPlan(editingPlanId, {
        examName: examName.trim(),
        subjectId,
        subjectName: sub?.name || 'General',
        examDate,
        notes: notes.trim() || undefined,
      });
      setEditingPlanId(null);
      setExamName('');
      setChaptersText('');
      setNotes('');
      pushToast('success', 'Exam details updated');
      return;
    }

    const chapters: ExamPrepChapter[] = chaptersText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .map((name) => ({
        id: generateId('exch'),
        name,
        completed: false,
        revised: false,
        priority: 'medium',
      }));

    addExamPrepPlan({
      examName: examName.trim(),
      subjectId,
      subjectName: sub?.name || 'General',
      examDate,
      chapters,
      notes: notes.trim() || undefined,
    });
    setExamName('');
    setChaptersText('');
    setNotes('');
    pushToast('success', 'Exam countdown & syllabus tracker added');
  };

  const handleGenerateAIRoadmap = async (planId: string) => {
    const plan = examPrepPlans.find((p) => p.id === planId);
    if (!plan) return;
    if (!profile.aiEnabled || !aiStatus.configured) {
      pushToast('error', 'AI service is unavailable or disabled in Settings.');
      return;
    }
    setAiLoadingId(planId);
    try {
      const roadmap = await generateExamPrepPlanWithAI({
        examName: plan.examName,
        subjectName: plan.subjectName,
        examDate: plan.examDate,
        syllabusHint:
          plan.chapters.map((c) => c.name).join(', ') || plan.notes || `${plan.subjectName} full syllabus`,
        studentClass: profile.studentClass,
        board: profile.board,
        model: profile.aiModel,
      });

      const existingNames = new Set(plan.chapters.map((c) => c.name.toLowerCase()));
      const newChapters: ExamPrepChapter[] = roadmap.chapters
        .filter((c) => !existingNames.has(c.name.toLowerCase()))
        .map((c) => ({
          id: generateId('exch'),
          name: c.name,
          completed: false,
          revised: false,
          priority: c.priority || 'medium',
          notes: c.notes,
        }));

      updateExamPrepPlan(planId, {
        chapters: [...plan.chapters, ...newChapters],
        aiRecommendations: roadmap.recommendations,
      });
      pushToast('success', 'Generated AI exam syllabus roadmap');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setAiLoadingId(null);
    }
  };

  const addManualChapter = (planId: string) => {
    const name = (newChapterInputs[planId] || '').trim();
    if (!name) return;
    const plan = examPrepPlans.find((p) => p.id === planId);
    if (!plan) return;
    updateExamPrepPlan(planId, {
      chapters: [
        ...plan.chapters,
        { id: generateId('exch'), name, completed: false, revised: false, priority: 'medium' },
      ],
    });
    setNewChapterInputs((prev) => ({ ...prev, [planId]: '' }));
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Top Banner */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#EF4444]">
            <CalendarClock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Exams &amp; Syllabus Preparation Centre
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Track upcoming test countdowns, chapter completion &amp; revision checklists, and AI prep roadmaps
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('tests')}
          className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
        >
          <FileText className="h-3.5 w-3.5 text-[#6366F1]" />
          <span>Open Mock Test Centre</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add Exam Form */}
        <form onSubmit={handleCreateExam} className="ss-card rounded-2xl p-5 lg:col-span-4 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {editingPlanId ? 'Edit Exam Details' : 'Schedule Upcoming Exam'}
            </h3>
            {editingPlanId && (
              <button
                type="button"
                onClick={() => {
                  setEditingPlanId(null);
                  setExamName('');
                  setNotes('');
                }}
                className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Exam Name</label>
            <input
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="e.g., Mid-Term Physics Exam"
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
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Exam Date</label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                required
              />
            </div>
          </div>

          {!editingPlanId && (
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Syllabus Chapters (comma separated)
              </label>
              <input
                type="text"
                value={chaptersText}
                onChange={(e) => setChaptersText(e.target.value)}
                placeholder="Optics, Electrostatics, Magnetism"
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Exam Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Weightage, target score, tricky derivations..."
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="ss-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{editingPlanId ? 'Save Exam Changes' : 'Create Exam Tracker'}</span>
          </button>
        </form>

        {/* Exam Roadmaps List */}
        <div className="lg:col-span-8 space-y-4">
          {sortedPlans.length === 0 ? (
            <div className="ss-card rounded-2xl border-dashed py-12 text-center text-xs text-[var(--text-muted)]">
              No upcoming exams scheduled yet. Add an exam date on the left to start your countdown and syllabus checklist.
            </div>
          ) : (
            sortedPlans.map((plan) => {
              const sub = subjects.find((s) => s.id === plan.subjectId);
              const daysLeft = daysBetween(today, plan.examDate);
              const completedCount = plan.chapters.filter((c) => c.completed).length;
              const revisedCount = plan.chapters.filter((c) => c.revised).length;
              const pct =
                plan.chapters.length > 0 ? Math.round((completedCount / plan.chapters.length) * 100) : 0;

              return (
                <div key={plan.id} className="ss-card rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${sub?.color || '#6366F1'}16`,
                            color: sub?.color || '#6366F1',
                          }}
                        >
                          {plan.subjectName}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                            daysLeft < 0
                              ? 'bg-slate-100 text-[var(--text-muted)]'
                              : daysLeft <= 5
                              ? 'bg-red-50 text-[#EF4444]'
                              : 'bg-[var(--accent-soft)] text-[#3B82F6]'
                          }`}
                        >
                          {daysLeft < 0 ? 'Completed' : daysLeft === 0 ? 'Today!' : `${daysLeft} days left`}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-bold text-[var(--text-primary)]">
                        {plan.examName}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        Date: {plan.examDate} · {completedCount}/{plan.chapters.length} studied · {revisedCount} revised
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleGenerateAIRoadmap(plan.id)}
                        disabled={aiLoadingId === plan.id || !profile.aiEnabled || !aiStatus.configured}
                        className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#6366F1] disabled:opacity-50"
                      >
                        {aiLoadingId === plan.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>AI Syllabus Plan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlanId(plan.id);
                          setExamName(plan.examName);
                          setSubjectId(plan.subjectId);
                          setExamDate(plan.examDate);
                          setNotes(plan.notes || '');
                        }}
                        aria-label={`Edit ${plan.examName}`}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[#3B82F6]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExamPrepPlan(plan.id)}
                        aria-label={`Delete ${plan.examName}`}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-[var(--text-muted)]">
                      <span>Syllabus Completion</span>
                      <span className="font-mono text-[var(--text-primary)]">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#10B981] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Chapters Checklist */}
                  <div className="space-y-2">
                    {plan.chapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateExamPrepPlan(plan.id, {
                              chapters: plan.chapters.map((item) =>
                                item.id === ch.id ? { ...item, completed: !item.completed } : item
                              ),
                            })
                          }
                          className="flex items-center gap-2 text-left min-w-0 flex-1"
                        >
                          {ch.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-[#6366F1]" />
                          )}
                          <span className={`font-medium ${ch.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                            {ch.name}
                          </span>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateExamPrepPlan(plan.id, {
                                chapters: plan.chapters.map((item) =>
                                  item.id === ch.id ? { ...item, revised: !item.revised } : item
                                ),
                              })
                            }
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              ch.revised
                                ? 'bg-emerald-50 text-[#10B981] border border-emerald-200'
                                : 'bg-white text-[var(--text-muted)] border border-[var(--border-hairline)]'
                            }`}
                          >
                            {ch.revised ? 'Revised ✓' : 'Mark Revised'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateExamPrepPlan(plan.id, {
                                chapters: plan.chapters.filter((item) => item.id !== ch.id),
                              })
                            }
                            aria-label={`Remove ${ch.name}`}
                            className="rounded p-1 text-[#94A3B8] hover:text-[#EF4444]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newChapterInputs[plan.id] || ''}
                        onChange={(e) =>
                          setNewChapterInputs((prev) => ({ ...prev, [plan.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addManualChapter(plan.id);
                          }
                        }}
                        placeholder="Add another syllabus chapter..."
                        className="ss-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => addManualChapter(plan.id)}
                        className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        Add Chapter
                      </button>
                    </div>
                  </div>

                  {plan.aiRecommendations && plan.aiRecommendations.length > 0 && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 text-xs space-y-1">
                      <p className="font-bold text-[#6366F1]">AI Prep Recommendations</p>
                      <ul className="list-disc pl-4 text-[var(--text-secondary)] space-y-0.5">
                        {plan.aiRecommendations.map((rec, i) => (
                          <li key={i}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
