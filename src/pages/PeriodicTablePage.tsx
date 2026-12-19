import React, { useMemo, useState } from 'react';
import { Atom, Bot, GitCompare, HelpCircle, Loader2, RefreshCw, Search } from 'lucide-react';
import {
  CATEGORY_META,
  ChemicalElement,
  ElementCategory,
  PERIODIC_ELEMENTS,
} from '../data/periodicTable';
import { useStudy } from '../context/StudyContext';
import { sendAssistantChat } from '../services/aiClient';

interface ElementQuizItem {
  target: ChemicalElement;
  questionType: 'symbol' | 'number' | 'category';
  prompt: string;
  options: string[];
  correctAnswer: string;
}

function buildElementQuizQuestion(): ElementQuizItem {
  const idx = Math.floor(Math.random() * Math.min(36, PERIODIC_ELEMENTS.length));
  const target = PERIODIC_ELEMENTS[idx];
  const types: ('symbol' | 'number' | 'category')[] = ['symbol', 'number', 'category'];
  const qType = types[Math.floor(Math.random() * types.length)];

  if (qType === 'symbol') {
    const distractors = PERIODIC_ELEMENTS.filter((e) => e.number !== target.number)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((e) => e.symbol);
    return {
      target,
      questionType: 'symbol',
      prompt: `What is the chemical symbol for ${target.name} (Atomic No. ${target.number})?`,
      options: [target.symbol, ...distractors].sort(() => Math.random() - 0.5),
      correctAnswer: target.symbol,
    };
  }
  if (qType === 'number') {
    const distractors = PERIODIC_ELEMENTS.filter((e) => e.number !== target.number)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((e) => String(e.number));
    return {
      target,
      questionType: 'number',
      prompt: `What is the atomic number of ${target.name} (${target.symbol})?`,
      options: [String(target.number), ...distractors].sort(() => Math.random() - 0.5),
      correctAnswer: String(target.number),
    };
  }
  const cats = (Object.keys(CATEGORY_META) as ElementCategory[])
    .filter((c) => c !== target.category)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((c) => CATEGORY_META[c].label);
  const rightCat = CATEGORY_META[target.category].label;
  return {
    target,
    questionType: 'category',
    prompt: `${target.name} (${target.symbol}) belongs to which chemical family?`,
    options: [rightCat, ...cats].sort(() => Math.random() - 0.5),
    correctAnswer: rightCat,
  };
}

export const PeriodicTablePage: React.FC = () => {
  const { profile, aiStatus } = useStudy();
  const [mode, setMode] = useState<'explore' | 'compare' | 'quiz'>('explore');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ElementCategory | 'all'>('all');
  const [selected, setSelected] = useState<ChemicalElement>(PERIODIC_ELEMENTS[0]);

  // Compare two elements
  const [compareA, setCompareA] = useState<number>(6); // Carbon
  const [compareB, setCompareB] = useState<number>(14); // Silicon

  // Element Quiz Mode
  const [quizItem, setQuizItem] = useState<ElementQuizItem>(() => buildElementQuizQuestion());
  const [quizPick, setQuizPick] = useState<string | null>(null);
  const [quizStats, setQuizStats] = useState({ correct: 0, total: 0 });

  // AI Chemistry helper
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const matchingIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return new Set(
      PERIODIC_ELEMENTS.filter((el) => {
        if (categoryFilter !== 'all' && el.category !== categoryFilter) return false;
        if (q) {
          return (
            el.name.toLowerCase().includes(q) ||
            el.symbol.toLowerCase().includes(q) ||
            String(el.number) === q
          );
        }
        return true;
      }).map((e) => e.number)
    );
  }, [search, categoryFilter]);

  const filteredList = useMemo(
    () => PERIODIC_ELEMENTS.filter((el) => matchingIds.has(el.number)),
    [matchingIds]
  );

  const selectedMeta = CATEGORY_META[selected.category];
  const elemA = PERIODIC_ELEMENTS.find((e) => e.number === compareA) || PERIODIC_ELEMENTS[5];
  const elemB = PERIODIC_ELEMENTS.find((e) => e.number === compareB) || PERIODIC_ELEMENTS[13];

  const handleExplainElement = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      setAiError('AI assistance is disabled in Settings or GEMINI_API_KEY is missing.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await sendAssistantChat({
        messages: [
          {
            role: 'user',
            content: `Briefly explain ${selected.name} (${selected.symbol}, Atomic #${selected.number}) for Class ${profile.studentClass} Chemistry: valence/bonding pattern, key reactions or compounds, and 2 real-life uses.`,
          },
        ],
        studentContext: {
          class: profile.studentClass,
          board: profile.board,
          language: profile.language,
        },
        subjectFocus: 'Chemistry',
        model: profile.aiModel,
      });
      setAiNote(res.reply);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to fetch AI chemistry explanation.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAnswerQuiz = (opt: string) => {
    if (quizPick !== null) return;
    setQuizPick(opt);
    setQuizStats((s) => ({
      correct: s.correct + (opt === quizItem.correctAnswer ? 1 : 0),
      total: s.total + 1,
    }));
  };

  const nextQuiz = () => {
    setQuizItem(buildElementQuizQuestion());
    setQuizPick(null);
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Header + Mode Switcher */}
      <div className="ss-card rounded-2xl p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-[#06B6D4]">
            <Atom className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Interactive Periodic Table (118 Elements)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Search properties, compare any two elements side-by-side, or test recall in Quiz Mode
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => setMode('explore')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              mode === 'explore' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
            }`}
          >
            Periodic Table
          </button>
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              mode === 'compare' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" />
            <span>Compare Elements</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              mode === 'quiz' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Element Quiz</span>
          </button>
        </div>
      </div>

      {mode === 'compare' && (
        <div className="ss-card rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Element A</label>
              <select
                value={compareA}
                onChange={(e) => setCompareA(Number(e.target.value))}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {PERIODIC_ELEMENTS.map((el) => (
                  <option key={el.number} value={el.number}>
                    #{el.number} {el.symbol} — {el.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Element B</label>
              <select
                value={compareB}
                onChange={(e) => setCompareB(Number(e.target.value))}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {PERIODIC_ELEMENTS.map((el) => (
                  <option key={el.number} value={el.number}>
                    #{el.number} {el.symbol} — {el.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[elemA, elemB].map((el) => {
              const meta = CATEGORY_META[el.category];
              return (
                <div key={el.number} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-16 w-16 flex-col justify-between rounded-xl border p-2 ${meta.bgClass} ${meta.borderClass}`}>
                      <span className="font-mono text-[10px] font-bold">{el.number}</span>
                      <span className="font-display text-xl font-extrabold text-[var(--text-primary)]">{el.symbol}</span>
                    </div>
                    <div>
                      <p className={`text-xs font-semibold ${meta.textClass}`}>{meta.label}</p>
                      <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{el.name}</h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                      <span className="text-[10px] text-[var(--text-muted)]">Atomic Mass</span>
                      <p className="font-mono font-bold text-[var(--text-primary)]">{el.atomicMass} u</p>
                    </div>
                    <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                      <span className="text-[10px] text-[var(--text-muted)]">Group / Period</span>
                      <p className="font-mono font-bold text-[var(--text-primary)]">G{el.group} · P{el.period}</p>
                    </div>
                    <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                      <span className="text-[10px] text-[var(--text-muted)]">Phase</span>
                      <p className="font-bold text-[var(--text-primary)]">{el.phase}</p>
                    </div>
                    <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                      <span className="text-[10px] text-[var(--text-muted)]">Electron Config</span>
                      <p className="font-mono font-bold text-[var(--text-primary)]">{el.electronConfig}</p>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{el.summary}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'quiz' && (
        <div className="ss-card rounded-2xl p-6 space-y-5 max-w-2xl">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Quick Periodic Table Recall</h3>
            <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-xs font-bold text-[#047857]">
              Score: {quizStats.correct} / {quizStats.total}
            </span>
          </div>

          <p className="text-sm font-semibold text-[var(--text-primary)]">{quizItem.prompt}</p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {quizItem.options.map((opt) => {
              const isPicked = quizPick === opt;
              const isCorrect = opt === quizItem.correctAnswer;
              let cls = 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-white';
              if (quizPick !== null) {
                if (isCorrect) cls = 'border-[#10B981] bg-emerald-50 text-[#047857] font-bold';
                else if (isPicked) cls = 'border-[#EF4444] bg-red-50 text-[#B91C1C]';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswerQuiz(opt)}
                  className={`rounded-xl border px-4 py-3 text-left text-xs transition-colors ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {quizPick !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs">
              <span className="text-[var(--text-secondary)]">
                {quizPick === quizItem.correctAnswer ? 'Correct!' : `Key: ${quizItem.correctAnswer}`} — {quizItem.target.summary}
              </span>
              <button
                type="button"
                onClick={nextQuiz}
                className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Next Question</span>
              </button>
            </div>
          )}
        </div>
      )}

      {mode === 'explore' && (
        <>
          {/* Controls & Search */}
          <div className="ss-card rounded-2xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 118 elements by name, symbol, or atomic number..."
                aria-label="Search periodic table"
                className="ss-input w-full rounded-lg py-2 pl-8 pr-3 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as ElementCategory | 'all')}
                aria-label="Filter by element category"
                className="ss-input rounded-lg px-3 py-2 text-xs"
              >
                <option value="all">All Categories (118)</option>
                {(Object.keys(CATEGORY_META) as ElementCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Element Detail Panel */}
          <div className="ss-card rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-center">
              <div className="lg:col-span-4 flex items-center gap-4">
                <div
                  className={`flex h-24 w-24 shrink-0 flex-col justify-between rounded-2xl border p-3 ${selectedMeta.bgClass} ${selectedMeta.borderClass}`}
                >
                  <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-secondary)]">
                    {selected.number}
                  </span>
                  <span className="font-display text-3xl font-extrabold text-[var(--text-primary)]">
                    {selected.symbol}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">{selected.atomicMass}</span>
                </div>

                <div>
                  <p className={`text-xs font-semibold ${selectedMeta.textClass}`}>{selectedMeta.label}</p>
                  <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{selected.name}</h2>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Group {selected.group} · Period {selected.period} · {selected.phase}
                  </p>
                  <button
                    type="button"
                    onClick={handleExplainElement}
                    disabled={aiLoading || !profile.aiEnabled || !aiStatus.configured}
                    className="mt-2 ss-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5] disabled:opacity-45"
                  >
                    {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Bot className="h-3 w-3" />}
                    <span>AI Bonding &amp; Uses</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-hairline)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Atomic Mass</p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                    {selected.atomicMass} u
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-hairline)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Electron Configuration</p>
                  <p className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
                    {selected.electronConfig}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-hairline)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Standard Phase</p>
                  <p className="mt-1 font-display text-sm font-bold text-[var(--text-primary)]">
                    {selected.phase}
                  </p>
                </div>
                <div className="sm:col-span-3 text-xs text-[var(--text-secondary)]">{selected.summary}</div>
              </div>
            </div>

            {aiError && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{aiError}</p>
            )}
            {aiNote && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">
                {aiNote}
              </div>
            )}
          </div>

          {/* Category Legend */}
          <div className="flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
            {(Object.keys(CATEGORY_META) as ElementCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter((prev) => (prev === cat ? 'all' : cat))}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border ${
                  categoryFilter === cat
                    ? 'border-[#4F46E5] bg-[var(--accent-soft)] font-semibold text-[#4338CA]'
                    : 'border-transparent hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: CATEGORY_META[cat].color }} />
                <span>{CATEGORY_META[cat].label}</span>
              </button>
            ))}
          </div>

          {/* Desktop 18-Column Periodic Table Grid */}
          <div className="hidden lg:block ss-card rounded-2xl p-4 overflow-x-auto">
            <div
              className="grid gap-1 min-w-[920px]"
              style={{
                gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(10, auto)',
              }}
            >
              {PERIODIC_ELEMENTS.map((el) => {
                const meta = CATEGORY_META[el.category];
                const isMatch = matchingIds.has(el.number);
                const isSelected = selected.number === el.number;
                return (
                  <button
                    key={el.number}
                    type="button"
                    onClick={() => {
                      setSelected(el);
                      setAiNote(null);
                      setAiError(null);
                    }}
                    style={{ gridColumn: el.xpos, gridRow: el.ypos }}
                    className={`flex flex-col items-start justify-between rounded-lg border p-1.5 text-left transition-all ${
                      meta.bgClass
                    } ${meta.borderClass} ${
                      isSelected ? 'ring-2 ring-[#4F46E5] scale-[1.04] z-10' : ''
                    } ${isMatch ? 'opacity-100' : 'opacity-20'}`}
                  >
                    <span className="font-mono text-[9px] tabular-nums text-[var(--text-muted)]">
                      {el.number}
                    </span>
                    <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                      {el.symbol}
                    </span>
                    <span className="w-full truncate text-[8px] text-[var(--text-secondary)]">{el.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Responsive Mobile/Tablet Compact Grid */}
          <div className="lg:hidden grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {filteredList.map((el) => {
              const meta = CATEGORY_META[el.category];
              return (
                <button
                  key={el.number}
                  type="button"
                  onClick={() => {
                    setSelected(el);
                    setAiNote(null);
                    setAiError(null);
                  }}
                  className={`rounded-xl border p-3 text-left ${meta.bgClass} ${meta.borderClass} ${
                    selected.number === el.number ? 'ring-2 ring-[#4F46E5]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono">
                    <span>#{el.number}</span>
                    <span>{el.atomicMass}</span>
                  </div>
                  <div className="mt-1 font-display text-lg font-bold text-[var(--text-primary)]">
                    {el.symbol} · {el.name}
                  </div>
                  <div className={`mt-0.5 text-[10px] ${meta.textClass}`}>{meta.label}</div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
