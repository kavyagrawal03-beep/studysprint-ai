import React, { useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Loader2,
  NotebookPen,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { evaluateQuestionAttempt } from '../utils/analytics';
import { AIMistakeCoaching, fetchMistakeCoachWithAI } from '../services/aiClient';

export const MistakeNotebookPage: React.FC = () => {
  const {
    profile,
    subjects,
    mistakeNotebook,
    markMistakePracticed,
    deleteMistakeEntry,
    aiStatus,
    pushToast,
  } = useStudy();

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'test' | 'daily_quiz'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'mastered'>('open');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'retries'>('newest');
  const [searchQuery, setSearchQuery] = useState('');

  const [retryInputs, setRetryInputs] = useState<Record<string, string | number>>({});
  const [retryFeedback, setRetryFeedback] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [aiCoaching, setAiCoaching] = useState<Record<string, AIMistakeCoaching>>({});
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = mistakeNotebook.filter((m) => {
      if (subjectFilter !== 'all' && m.subjectId !== subjectFilter) return false;
      if (sourceFilter !== 'all' && m.source !== sourceFilter) return false;
      if (statusFilter === 'open' && m.mastered) return false;
      if (statusFilter === 'mastered' && !m.mastered) return false;
      if (q) {
        const hay = `${m.question.prompt} ${m.subjectName} ${m.chapter || ''} ${m.topic || ''} ${m.sourceTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return a.recordedAt - b.recordedAt;
      if (sortBy === 'retries') return b.retryCount - a.retryCount;
      return b.recordedAt - a.recordedAt;
    });
  }, [mistakeNotebook, subjectFilter, sourceFilter, statusFilter, sortBy, searchQuery]);

  const openCount = mistakeNotebook.filter((m) => !m.mastered).length;
  const masteredCount = mistakeNotebook.filter((m) => m.mastered).length;

  const handleCheckRetry = (id: string) => {
    const entry = mistakeNotebook.find((m) => m.id === id);
    if (!entry) return;
    const ev = evaluateQuestionAttempt(entry.question, retryInputs[id]);
    const isRight = ev.status === 'correct';
    setRetryFeedback((p) => ({ ...p, [id]: isRight ? 'correct' : 'wrong' }));
    markMistakePracticed(id, isRight);
    pushToast(
      isRight ? 'success' : 'info',
      isRight ? 'Correct! Marked as mastered in Mistake Notebook.' : 'Not quite yet — review the explanation and retry.'
    );
  };

  const handleCoachMistake = async (id: string) => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      pushToast('error', 'AI service is unavailable or disabled in Settings.');
      return;
    }
    const item = mistakeNotebook.find((m) => m.id === id);
    if (!item) return;

    setAiLoadingId(id);
    try {
      const coaching = await fetchMistakeCoachWithAI({
        mistake: {
          subject: item.subjectName,
          chapter: item.chapter,
          topic: item.topic,
          prompt: item.question.prompt,
          options: item.question.options,
          correctAnswer: item.question.options
            ? item.question.options[item.question.correctIndex ?? 0]
            : item.question.answerKey,
          studentAnswer:
            item.question.options && typeof item.studentAnswer === 'number'
              ? item.question.options[item.studentAnswer]
              : item.studentAnswer || 'Skipped',
          explanation: item.question.explanation,
        },
        studentContext: {
          preferredName: profile.preferredName || profile.name,
          class: profile.studentClass,
          board: profile.board,
          language: profile.language,
          preferredExplanationStyle: profile.preferredExplanationStyle,
        },
        model: profile.aiModel,
      });
      setAiCoaching((p) => ({ ...p, [id]: coaching }));
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to fetch AI mistake coaching');
    } finally {
      setAiLoadingId(null);
    }
  };

  return (
    <div className="space-y-6 ss-enter">
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#EF4444]">
            <NotebookPen className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Mistake Notebook 2.0</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Wrong and skipped questions from tests and daily quizzes saved automatically with AI gap diagnosis &amp; retry workflow
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 font-mono font-bold text-[#B91C1C]">
            {openCount} Open
          </span>
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono font-bold text-[#047857]">
            {masteredCount} Mastered
          </span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="ss-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search question, topic, chapter, or test..."
              aria-label="Search mistake notebook"
              className="ss-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter mistakes by subject"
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
              onChange={(e) => setSourceFilter(e.target.value as 'all' | 'test' | 'daily_quiz')}
              aria-label="Filter mistakes by source"
              className="ss-input rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">Tests &amp; Quizzes</option>
              <option value="test">Formal Tests Only</option>
              <option value="daily_quiz">Daily Quizzes Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'retries')}
              aria-label="Sort mistakes"
              className="ss-input rounded-xl px-3 py-2 text-xs"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="retries">Most Retried</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['open', 'all', 'mastered'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize ${
                statusFilter === st
                  ? 'border-[#4F46E5] bg-[var(--accent-soft)] text-[#4338CA]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ss-card rounded-2xl p-12 text-center text-xs text-[var(--text-muted)]">
          {mistakeNotebook.length === 0
            ? 'Your Mistake Notebook is empty. Wrong or skipped questions from Test Centre and Daily Quizzes appear here automatically.'
            : 'No mistake entries match your current filter.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const q = item.question;
            const fb = retryFeedback[item.id];
            const coach = aiCoaching[item.id];
            return (
              <div
                key={item.id}
                className={`ss-card rounded-2xl p-5 space-y-3 ${
                  item.mastered ? 'border-[var(--color-success)]/35' : 'border-[var(--color-error)]/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 font-semibold text-[var(--text-primary)]">
                      {item.subjectName}
                    </span>
                    <span
                      className={`rounded-lg px-2 py-0.5 font-semibold ${
                        item.source === 'daily_quiz'
                          ? 'bg-amber-50 text-[#B45309] border border-amber-200'
                          : 'bg-[var(--accent-soft)] text-[#1D4ED8] border border-blue-200'
                      }`}
                    >
                      {item.source === 'daily_quiz' ? 'Daily Quiz' : 'Test Exam'}
                    </span>
                    {item.topic && (
                      <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[#4F46E5]">
                        {item.chapter ? `${item.chapter} · ` : ''}
                        {item.topic}
                      </span>
                    )}
                    <span className="text-[var(--text-muted)]">
                      {item.sourceTitle} · Retries: {item.retryCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCoachMistake(item.id)}
                      disabled={aiLoadingId === item.id || !profile.aiEnabled || !aiStatus.configured}
                      className="ss-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-[#6D28D9] disabled:opacity-45"
                    >
                      {aiLoadingId === item.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Bot className="h-3 w-3" />
                      )}
                      <span>AI Concept Coach</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => markMistakePracticed(item.id, !item.mastered)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${
                        item.mastered
                          ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
                          : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{item.mastered ? 'Mastered' : 'Mark Mastered'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMistakeEntry(item.id)}
                      aria-label="Remove mistake entry"
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-sm font-semibold text-[var(--text-primary)]">{q.prompt}</p>

                <div className="grid grid-cols-1 gap-2 rounded-xl bg-[var(--bg-elevated)] p-3 text-xs sm:grid-cols-2">
                  <p className="text-[var(--text-secondary)]">
                    Previous Answer:{' '}
                    <strong className="text-[#EF4444]">
                      {q.options && typeof item.studentAnswer === 'number'
                        ? q.options[item.studentAnswer] || '—'
                        : String(item.studentAnswer || 'Skipped')}
                    </strong>
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    Correct Answer:{' '}
                    <strong className="text-[#10B981]">
                      {q.options ? q.options[q.correctIndex ?? 0] : q.answerKey || '—'}
                    </strong>
                  </p>
                </div>

                {q.explanation && (
                  <p className="text-xs text-[var(--text-muted)]">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}

                {coach && (
                  <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-4 text-xs space-y-2">
                    <p className="flex items-center gap-1.5 font-bold text-[#6D28D9]">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>AI Mistake Diagnosis ({profile.language})</span>
                    </p>
                    <p className="text-[var(--text-primary)]">
                      <strong>Concept Gap:</strong> {coach.conceptGap}
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      <strong>Why mistakes happen here:</strong> {coach.whyItHappens}
                    </p>
                    <ol className="list-decimal pl-4 space-y-0.5 text-[var(--text-primary)]">
                      {coach.stepByStepFix.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                    <p className="rounded-lg bg-white border border-purple-100 px-3 py-2 text-[#4338CA]">
                      <strong>Memory Hook:</strong> {coach.memoryHook} · <em>{coach.practiceTip}</em>
                    </p>
                  </div>
                )}

                {/* Interactive Retry Bar */}
                <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2">
                  <p className="text-[11px] font-semibold text-[var(--text-primary)]">Quick Practice Retry:</p>
                  {(q.type === 'mcq' || q.type === 'true_false') && q.options ? (
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {q.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setRetryInputs((p) => ({ ...p, [item.id]: idx }))}
                          className={`rounded-xl border px-3 py-1.5 text-left text-xs ${
                            retryInputs[item.id] === idx
                              ? 'border-[#4F46E5] bg-[var(--accent-soft)] font-semibold'
                              : 'border-[var(--border-hairline)] bg-white'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={String(retryInputs[item.id] || '')}
                      onChange={(e) => setRetryInputs((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder="Type corrected answer..."
                      className="ss-input w-full rounded-xl px-3 py-1.5 text-xs"
                    />
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleCheckRetry(item.id)}
                      className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                    >
                      <RotateCcw className="h-3 w-3 text-[#4F46E5]" />
                      <span>Verify Retry</span>
                    </button>
                    {fb === 'correct' && (
                      <span className="text-xs font-semibold text-[#10B981]">Solved correctly!</span>
                    )}
                    {fb === 'wrong' && (
                      <span className="text-xs font-semibold text-[#EF4444]">Try again after reviewing explanation.</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
