import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Copy,
  HelpCircle,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { DSA_TOPICS, DsaTopic } from '../data/dsaData';
import { sendAssistantChat } from '../services/aiClient';

const BST_NODES = [
  { val: 40, x: 180, y: 34, left: 20, right: 60 },
  { val: 20, x: 100, y: 96, left: 10, right: 30 },
  { val: 60, x: 260, y: 96, left: 50, right: 70 },
  { val: 10, x: 56, y: 158 },
  { val: 30, x: 140, y: 158 },
  { val: 50, x: 220, y: 158 },
  { val: 70, x: 304, y: 158 },
];

const BST_ORDERS: Record<'inorder' | 'preorder' | 'postorder' | 'bfs', number[]> = {
  inorder: [10, 20, 30, 40, 50, 60, 70],
  preorder: [40, 20, 10, 30, 60, 50, 70],
  postorder: [10, 30, 20, 50, 70, 60, 40],
  bfs: [40, 20, 60, 10, 30, 50, 70],
};

const GRAPH_COORDS: Record<string, { x: number; y: number }> = {
  A: { x: 65, y: 90 },
  B: { x: 155, y: 35 },
  C: { x: 155, y: 145 },
  D: { x: 255, y: 35 },
  E: { x: 255, y: 145 },
  F: { x: 335, y: 90 },
};

const GRAPH_EDGES: [string, string][] = [
  ['A', 'B'],
  ['A', 'C'],
  ['B', 'D'],
  ['C', 'E'],
  ['D', 'F'],
  ['E', 'F'],
  ['B', 'E'],
];

const GRAPH_ORDERS: Record<'bfs' | 'dfs', { order: string[]; note: string }> = {
  bfs: {
    order: ['A', 'B', 'C', 'D', 'E', 'F'],
    note: 'Queue visits distance-1 neighbors (B, C) before distance-2 (D, E) and distance-3 (F).',
  },
  dfs: {
    order: ['A', 'B', 'D', 'F', 'E', 'C'],
    note: 'Stack/recursion explores deep down A → B → D → F → E before backtracking to C.',
  },
};

export const DsaLabPage: React.FC = () => {
  const {
    profile,
    dsaProgress,
    toggleDsaComplete,
    markDsaExerciseSolved,
    saveDsaNotes,
    aiStatus,
    pushToast,
  } = useStudy();

  const [selectedIdx, setSelectedIdx] = useState(0);
  const selectedTopic: DsaTopic = DSA_TOPICS[selectedIdx] || DSA_TOPICS[0];

  const [codeLang, setCodeLang] = useState<'js' | 'python'>('js');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedEx, setCheckedEx] = useState<Record<string, boolean>>({});
  const [hintShown, setHintShown] = useState<Record<string, boolean>>({});

  // AI Tutor per-topic explanation state
  const [aiHelpLoading, setAiHelpLoading] = useState(false);
  const [aiHelpText, setAiHelpText] = useState<string | null>(null);
  const [aiHelpError, setAiHelpError] = useState<string | null>(null);

  // 1. Array Visualizer State
  const [arrItems, setArrItems] = useState<number[]>([2, 7, 11, 15, 21]);
  const [arrTarget, setArrTarget] = useState('22');
  const [arrValInput, setArrValInput] = useState('28');
  const [arrTraceMsg, setArrTraceMsg] = useState('Enter a value to push or trace Two-Pointer Sum.');

  // 2. String Visualizer State
  const [strInput, setStrInput] = useState('Racecar');

  // 3. Binary Search Visualizer State
  const [searchArray] = useState([4, 9, 14, 21, 29, 36, 44, 58, 72]);
  const [searchTarget, setSearchTarget] = useState('36');
  const [searchStepHighlight, setSearchStepHighlight] = useState<number | null>(null);
  const [searchLog, setSearchLog] = useState<string>('Enter a target and click Trace Binary Search.');

  // 4. Sort Visualizer State
  const [sortArr, setSortArr] = useState([38, 15, 29, 9, 44, 21]);

  // 5 & 6. Stack & Queue State
  const [stackItems, setStackItems] = useState<number[]>([12, 24, 36]);
  const [queueItems, setQueueItems] = useState<number[]>([10, 20, 30]);
  const [sandboxInput, setSandboxInput] = useState('42');

  // 7. Linked List State
  const [llItems, setLlItems] = useState<number[]>([10, 20, 30, 40]);
  const [llVal, setLlVal] = useState('50');

  // 8. Tree Traversal State
  const [treeMode, setTreeMode] = useState<'inorder' | 'preorder' | 'postorder' | 'bfs'>('inorder');
  const [treeStep, setTreeStep] = useState(3);

  // 9. Graph Traversal State
  const [graphMode, setGraphMode] = useState<'bfs' | 'dfs'>('bfs');
  const [graphStep, setGraphStep] = useState(3);

  // 10. Recursion Call Stack Tracer State
  const [recN, setRecN] = useState(4);

  // 11. Algorithms (Kadane DP) State
  const [kadaneArr, setKadaneArr] = useState<number[]>([-2, 1, -3, 4, -1, 2, 1, -5, 4]);
  const [kadaneStep, setKadaneStep] = useState(4);

  const completedCount = useMemo(
    () => DSA_TOPICS.filter((t) => dsaProgress.find((p) => p.topicId === t.id)?.completed).length,
    [dsaProgress]
  );

  const currentProgress = dsaProgress.find((p) => p.topicId === selectedTopic.id);

  const selectTopicByIndex = (idx: number) => {
    setSelectedIdx(idx);
    setAiHelpText(null);
    setAiHelpError(null);
  };

  // Array Two-Pointer trace
  const runArrayTwoPointer = () => {
    const sorted = [...arrItems].sort((a, b) => a - b);
    setArrItems(sorted);
    const target = Number(arrTarget);
    let l = 0;
    let r = sorted.length - 1;
    const steps: string[] = [];
    while (l < r) {
      const s = sorted[l] + sorted[r];
      steps.push(`l=${l}(${sorted[l]}) + r=${r}(${sorted[r]}) = ${s}`);
      if (s === target) {
        steps.push(`Matched target ${target} at indices [${l}, ${r}]!`);
        setArrTraceMsg(steps.join(' → '));
        return;
      }
      if (s < target) l++;
      else r--;
    }
    steps.push(`No pair sums to ${target}.`);
    setArrTraceMsg(steps.join(' → '));
  };

  // String palindrome + char frequency
  const cleanStr = useMemo(() => strInput.toLowerCase().replace(/[^a-z0-9]/g, ''), [strInput]);
  const isStrPal = useMemo(() => {
    let l = 0;
    let r = cleanStr.length - 1;
    while (l < r) {
      if (cleanStr[l++] !== cleanStr[r--]) return false;
    }
    return cleanStr.length > 0;
  }, [cleanStr]);
  const strFreq = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ch of cleanStr) counts[ch] = (counts[ch] || 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [cleanStr]);

  // Binary search tracer
  const runBinarySearchDemo = () => {
    const target = Number(searchTarget);
    let low = 0;
    let high = searchArray.length - 1;
    const steps: string[] = [];
    let lastMid: number | null = null;
    while (low <= high) {
      const mid = low + Math.floor((high - low) / 2);
      lastMid = mid;
      steps.push(`low=${low}, high=${high} → mid=${mid} (val=${searchArray[mid]})`);
      if (searchArray[mid] === target) {
        steps.push(`Found ${target} at index ${mid}.`);
        setSearchStepHighlight(mid);
        setSearchLog(steps.join(' | '));
        return;
      }
      if (searchArray[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    steps.push(`${target} not found.`);
    setSearchStepHighlight(lastMid);
    setSearchLog(steps.join(' | '));
  };

  // Bubble sort step
  const stepBubbleSort = () => {
    const next = [...sortArr];
    for (let i = 0; i < next.length - 1; i++) {
      if (next[i] > next[i + 1]) {
        [next[i], next[i + 1]] = [next[i + 1], next[i]];
        setSortArr(next);
        return;
      }
    }
    pushToast('info', 'Array is already completely sorted!');
  };

  // Recursion frames
  const factorialFrames = useMemo(() => {
    const frames: { call: string; val: number }[] = [];
    let running = 1;
    for (let i = 1; i <= recN; i++) {
      running *= i;
      frames.push({ call: `fact(${i})`, val: running });
    }
    return frames.reverse();
  }, [recN]);

  // Kadane's DP trace
  const kadaneTrace = useMemo(() => {
    let best = kadaneArr[0] ?? 0;
    let current = kadaneArr[0] ?? 0;
    const rows: { idx: number; num: number; current: number; best: number }[] = [
      { idx: 0, num: kadaneArr[0] ?? 0, current, best },
    ];
    for (let i = 1; i < kadaneArr.length; i++) {
      current = Math.max(kadaneArr[i], current + kadaneArr[i]);
      best = Math.max(best, current);
      rows.push({ idx: i, num: kadaneArr[i], current, best });
    }
    return rows;
  }, [kadaneArr]);

  const handleAskAiDsaTutor = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      setAiHelpError('AI assistance is disabled in Settings or GEMINI_API_KEY is not configured.');
      return;
    }
    setAiHelpLoading(true);
    setAiHelpError(null);
    try {
      const res = await sendAssistantChat({
        messages: [
          {
            role: 'user',
            content: `Explain DSA topic "${selectedTopic.title}" for a Class ${profile.studentClass} student: give 1 clear real-life intuition, walk through a tiny 4-element dry run, and highlight the #1 mistake students make in exams/interviews.`,
          },
        ],
        studentContext: {
          preferredName: profile.preferredName || profile.name,
          class: profile.studentClass,
          board: profile.board,
          language: profile.language,
          preferredExplanationStyle: profile.preferredExplanationStyle,
        },
        subjectFocus: 'Computer Science / DSA',
        model: profile.aiModel,
      });
      setAiHelpText(res.reply);
    } catch (err) {
      setAiHelpError(err instanceof Error ? err.message : 'Unable to reach AI DSA Tutor.');
    } finally {
      setAiHelpLoading(false);
    }
  };

  const copyCode = async () => {
    const snippet = codeLang === 'js' ? selectedTopic.codeSnippet : selectedTopic.pythonSnippet;
    try {
      await navigator.clipboard.writeText(snippet);
      pushToast('success', 'Code snippet copied');
    } catch {
      pushToast('error', 'Clipboard copy failed');
    }
  };

  const activeTreeOrder = BST_ORDERS[treeMode];
  const visitedTreeVals = new Set(activeTreeOrder.slice(0, treeStep + 1));

  const activeGraph = GRAPH_ORDERS[graphMode];
  const visitedGraphNodes = new Set(activeGraph.order.slice(0, graphStep + 1));

  return (
    <div className="space-y-6 ss-enter">
      {/* Top Progress Bar */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">DSA Learning Lab</h2>
          <p className="text-xs text-[var(--text-muted)]">
            11 structured Data Structures &amp; Algorithms modules with interactive visualizers, JS &amp; Python examples, and 33 graded practice exercises
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
            {completedCount} / {DSA_TOPICS.length} topics mastered
          </p>
          <div className="mt-1 h-2 w-44 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full bg-[#8B5CF6] transition-all duration-300"
              style={{ width: `${Math.round((completedCount / DSA_TOPICS.length) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Topic Selector */}
        <div className="ss-card rounded-2xl p-4 lg:col-span-4 space-y-1.5 h-fit">
          {DSA_TOPICS.map((topic, idx) => {
            const prog = dsaProgress.find((p) => p.topicId === topic.id);
            const active = selectedTopic.id === topic.id;
            const solvedCount = prog?.solvedExercises?.length || 0;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => selectTopicByIndex(idx)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#6366F1] bg-indigo-50/80'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-white'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {topic.order}. {topic.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {topic.difficulty} · {solvedCount}/{topic.exercises.length} exercises
                  </p>
                </div>
                {prog?.completed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Topic Curriculum + Visualizer + Code + Exercises */}
        <div className="ss-card rounded-2xl p-6 lg:col-span-8 space-y-6">
          {/* Header + Actions */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <p className="text-xs font-semibold text-[#6366F1]">
                Module {selectedTopic.order} · {selectedTopic.difficulty} · {selectedTopic.timeComplexity}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                {selectedTopic.title}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Space Complexity: <span className="font-mono font-semibold text-[var(--text-primary)]">{selectedTopic.spaceComplexity}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAskAiDsaTutor}
                disabled={aiHelpLoading || !profile.aiEnabled || !aiStatus.configured}
                className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#6D28D9] disabled:opacity-45"
              >
                {aiHelpLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
                <span>AI Concept Guide</span>
              </button>
              <button
                type="button"
                onClick={() => toggleDsaComplete(selectedTopic.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  currentProgress?.completed
                    ? 'bg-[#10B981] text-white'
                    : 'bg-[#4F46E5] text-white'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{currentProgress?.completed ? 'Completed' : 'Mark Completed'}</span>
              </button>
            </div>
          </div>

          {aiHelpError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {aiHelpError}
            </div>
          )}
          {aiHelpText && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs space-y-1.5">
              <p className="flex items-center gap-1.5 font-semibold text-[#4338CA]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI DSA Tutor ({profile.language})</span>
              </p>
              <div className="whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">{aiHelpText}</div>
            </div>
          )}

          {/* Overview, Prerequisites & Learning Objectives */}
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">{selectedTopic.summary}</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-1.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">Prerequisites</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTopic.prerequisites.map((pre) => (
                    <span key={pre} className="rounded-md bg-white border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {pre}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-1">
                <p className="text-xs font-bold text-[var(--text-primary)]">Learning Objectives</p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[var(--text-secondary)]">
                  {selectedTopic.learningObjectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 space-y-2">
              <p className="text-xs font-bold text-[var(--text-primary)]">Core Mechanics &amp; Terminology</p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--text-secondary)]">
                {selectedTopic.explanation.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
              <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
                {selectedTopic.keyTerms.map((kt) => (
                  <div key={kt.term} className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-2.5 text-[11px]">
                    <span className="font-bold text-[#4F46E5]">{kt.term}:</span>{' '}
                    <span className="text-[var(--text-secondary)]">{kt.meaning}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-[11px]">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-1">
                <p className="font-bold text-[#047857]">Strengths</p>
                <ul className="list-disc pl-4 space-y-0.5 text-[#334155]">
                  {selectedTopic.advantages.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-1">
                <p className="font-bold text-[#B45309]">Tradeoffs</p>
                <ul className="list-disc pl-4 space-y-0.5 text-[#334155]">
                  {selectedTopic.disadvantages.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-3 space-y-1">
                <p className="flex items-center gap-1 font-bold text-[#B91C1C]">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Common Mistakes</span>
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-[#334155]">
                  {selectedTopic.commonMistakes.map((m, i) => <li key={i}>{m}</li>)}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-[var(--text-muted)]">Real-world uses:</span>
              {selectedTopic.realWorldApps.map((app) => (
                <span key={app} className="rounded-lg bg-cyan-50 border border-cyan-200 px-2 py-0.5 font-medium text-[#0E7490]">
                  {app}
                </span>
              ))}
            </div>
          </div>

          {/* INTERACTIVE STEP-BY-STEP VISUALIZER (ALL 11 TOPICS) */}
          <div className="rounded-2xl border border-indigo-200/80 bg-[var(--bg-elevated)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[#4338CA] uppercase tracking-wide">
                Interactive Algorithm Visualizer &amp; State Trace
              </span>
            </div>

            {selectedTopic.visualizerType === 'array' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    value={arrValInput}
                    onChange={(e) => setArrValInput(e.target.value)}
                    aria-label="New array element"
                    className="ss-input w-20 rounded-lg px-2.5 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setArrItems((a) => [...a, Number(arrValInput) || 0])}
                    className="ss-btn-primary rounded-lg px-3 py-1 text-xs font-semibold"
                  >
                    Push End
                  </button>
                  <button
                    type="button"
                    onClick={() => setArrItems((a) => a.slice(0, -1))}
                    className="ss-btn-secondary rounded-lg px-3 py-1 text-xs font-semibold"
                  >
                    Pop End
                  </button>
                  <span className="text-[#94A3B8]">|</span>
                  <input
                    type="number"
                    value={arrTarget}
                    onChange={(e) => setArrTarget(e.target.value)}
                    aria-label="Two sum target"
                    className="ss-input w-20 rounded-lg px-2.5 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={runArrayTwoPointer}
                    className="rounded-lg bg-[#06B6D4] px-3 py-1 text-xs font-semibold text-white"
                  >
                    Trace Two-Sum
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {arrItems.map((val, i) => (
                    <div key={i} className="rounded-xl border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-center font-mono">
                      <div className="text-[10px] text-[var(--text-muted)]">[{i}]</div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">{val}</div>
                    </div>
                  ))}
                </div>
                <p className="font-mono text-[11px] text-[#4338CA]">{arrTraceMsg}</p>
              </div>
            )}

            {selectedTopic.visualizerType === 'strings' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={strInput}
                    onChange={(e) => setStrInput(e.target.value)}
                    placeholder="Type text to analyze..."
                    aria-label="String tracer input"
                    className="ss-input w-56 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      isStrPal ? 'bg-emerald-100 text-[#047857]' : 'bg-amber-100 text-[#B45309]'
                    }`}
                  >
                    {isStrPal ? 'Valid Palindrome (cleaned)' : 'Not a Palindrome'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cleanStr.split('').map((ch, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg border border-[var(--border-hairline)] bg-white px-2.5 py-1 font-mono text-xs font-bold text-[var(--text-primary)]"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="font-semibold text-[var(--text-muted)]">Character Counts:</span>
                  {strFreq.map(([ch, cnt]) => (
                    <span key={ch} className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[#4338CA]">
                      {ch}: {cnt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedTopic.visualizerType === 'search' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">Binary Search Tracer</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={searchTarget}
                      onChange={(e) => setSearchTarget(e.target.value)}
                      className="ss-input w-20 rounded-lg px-2 py-1 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={runBinarySearchDemo}
                      className="ss-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold"
                    >
                      <Play className="h-3 w-3" />
                      <span>Trace</span>
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {searchArray.map((val, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border px-2.5 py-1.5 text-center font-mono text-xs ${
                        searchStepHighlight === idx
                          ? 'border-[#4F46E5] bg-indigo-100 text-[#4338CA]'
                          : 'border-[var(--border-hairline)] bg-white text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="text-[10px] text-[var(--text-muted)]">[{idx}]</div>
                      <div className="font-bold">{val}</div>
                    </div>
                  ))}
                </div>
                <p className="font-mono text-[11px] text-[#0E7490]">{searchLog}</p>
              </div>
            )}

            {selectedTopic.visualizerType === 'sort' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">Step-by-Step Bubble Sort</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={stepBubbleSort}
                      className="ss-btn-primary rounded-lg px-3 py-1 text-xs font-semibold"
                    >
                      Step Swap
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortArr([38, 15, 29, 9, 44, 21])}
                      className="ss-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-end gap-2 h-24">
                  {sortArr.map((v, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t-lg bg-[#6366F1] transition-all"
                        style={{ height: `${Math.max(18, v * 1.4)}px` }}
                      />
                      <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedTopic.visualizerType === 'stack' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">Interactive LIFO Stack</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={sandboxInput}
                      onChange={(e) => setSandboxInput(e.target.value)}
                      className="ss-input w-20 rounded-lg px-2 py-1 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setStackItems((s) => [...s, Number(sandboxInput) || 0])}
                      className="ss-btn-primary rounded-lg px-3 py-1 text-xs font-semibold"
                    >
                      Push
                    </button>
                    <button
                      type="button"
                      onClick={() => setStackItems((s) => s.slice(0, -1))}
                      className="ss-btn-secondary rounded-lg px-3 py-1 text-xs font-semibold"
                    >
                      Pop
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {stackItems.length === 0 ? (
                    <span className="text-xs text-[var(--text-muted)]">Stack is empty</span>
                  ) : (
                    stackItems.map((val, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border px-3 py-2 font-mono text-xs font-bold ${
                          i === stackItems.length - 1
                            ? 'border-[#4F46E5] bg-indigo-100 text-[#4338CA]'
                            : 'border-[var(--border-hairline)] bg-white text-[var(--text-primary)]'
                        }`}
                      >
                        {val} {i === stackItems.length - 1 ? '(Top)' : ''}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {selectedTopic.visualizerType === 'queue' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">Interactive FIFO Queue</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={sandboxInput}
                      onChange={(e) => setSandboxInput(e.target.value)}
                      className="ss-input w-20 rounded-lg px-2 py-1 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setQueueItems((q) => [...q, Number(sandboxInput) || 0])}
                      className="ss-btn-primary rounded-lg px-3 py-1 text-xs font-semibold"
                    >
                      Enqueue
                    </button>
                    <button
                      type="button"
                      onClick={() => setQueueItems((q) => q.slice(1))}
                      className="ss-btn-secondary rounded-lg px-3 py-1 text-xs font-semibold"
                    >
                      Dequeue
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {queueItems.length === 0 ? (
                    <span className="text-xs text-[var(--text-muted)]">Queue is empty</span>
                  ) : (
                    queueItems.map((val, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border px-3 py-2 font-mono text-xs font-bold ${
                          i === 0
                            ? 'border-[#06B6D4] bg-cyan-50 text-[#0E7490]'
                            : 'border-[var(--border-hairline)] bg-white text-[var(--text-primary)]'
                        }`}
                      >
                        {i === 0 ? `Front: ${val}` : val}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {selectedTopic.visualizerType === 'linked_list' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    value={llVal}
                    onChange={(e) => setLlVal(e.target.value)}
                    className="ss-input w-20 rounded-lg px-2 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setLlItems((l) => [Number(llVal) || 0, ...l])}
                    className="ss-btn-primary rounded-lg px-3 py-1 text-xs font-semibold"
                  >
                    Insert Head
                  </button>
                  <button
                    type="button"
                    onClick={() => setLlItems((l) => [...l, Number(llVal) || 0])}
                    className="ss-btn-secondary rounded-lg px-3 py-1 text-xs font-semibold"
                  >
                    Append Tail
                  </button>
                  <button
                    type="button"
                    onClick={() => setLlItems((l) => [...l].reverse())}
                    className="rounded-lg bg-[#8B5CF6] px-3 py-1 text-xs font-semibold text-white"
                  >
                    Reverse List
                  </button>
                  <button
                    type="button"
                    onClick={() => setLlItems((l) => l.slice(1))}
                    className="ss-btn-secondary rounded-lg px-3 py-1 text-xs font-semibold"
                  >
                    Delete Head
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#4F46E5]">head →</span>
                  {llItems.map((val, idx) => (
                    <React.Fragment key={idx}>
                      <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-white font-mono text-xs font-bold shadow-2xs">
                        <span className="px-3 py-1.5 text-[var(--text-primary)]">{val}</span>
                        <span className="border-l border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1.5 text-[10px] text-[var(--text-muted)]">
                          next
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[#94A3B8]">→</span>
                    </React.Fragment>
                  ))}
                  <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs text-[var(--text-muted)]">null</span>
                </div>
              </div>
            )}

            {selectedTopic.visualizerType === 'tree' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(['inorder', 'preorder', 'postorder', 'bfs'] as const).map((tm) => (
                      <button
                        key={tm}
                        type="button"
                        onClick={() => {
                          setTreeMode(tm);
                          setTreeStep(0);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase ${
                          treeMode === tm ? 'bg-[#4F46E5] text-white' : 'bg-white border border-[var(--border-hairline)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {tm}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTreeStep((s) => Math.max(0, s - 1))}
                      className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs"
                    >
                      Prev Step
                    </button>
                    <button
                      type="button"
                      onClick={() => setTreeStep((s) => Math.min(activeTreeOrder.length - 1, s + 1))}
                      className="ss-btn-primary rounded-lg px-2.5 py-1 text-xs font-semibold"
                    >
                      Next Node
                    </button>
                  </div>
                </div>
                <svg viewBox="0 0 360 190" className="w-full max-w-md mx-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {BST_NODES.map((n) => (
                    <g key={`edges-${n.val}`}>
                      {n.left && (() => {
                        const ch = BST_NODES.find((x) => x.val === n.left)!;
                        return <line x1={n.x} y1={n.y} x2={ch.x} y2={ch.y} stroke="var(--border-strong)" strokeWidth="2" />;
                      })()}
                      {n.right && (() => {
                        const ch = BST_NODES.find((x) => x.val === n.right)!;
                        return <line x1={n.x} y1={n.y} x2={ch.x} y2={ch.y} stroke="var(--border-strong)" strokeWidth="2" />;
                      })()}
                    </g>
                  ))}
                  {BST_NODES.map((n) => {
                    const isVisited = visitedTreeVals.has(n.val);
                    const isCurrent = activeTreeOrder[treeStep] === n.val;
                    return (
                      <g key={n.val}>
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r="17"
                          fill={isCurrent ? '#4F46E5' : isVisited ? '#10B981' : 'var(--bg-elevated)'}
                          stroke={isCurrent ? '#8B7CFF' : isVisited ? '#047857' : 'var(--border-strong)'}
                          strokeWidth="2"
                        />
                        <text
                          x={n.x}
                          y={n.y + 4}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="bold"
                          fill={isCurrent || isVisited ? '#FFFFFF' : 'var(--text-primary)'}
                        >
                          {n.val}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <p className="font-mono text-xs text-[var(--text-primary)]">
                  Traversal Output ({treeMode}):{' '}
                  <strong className="text-[#4F46E5]">
                    {activeTreeOrder.slice(0, treeStep + 1).join(' → ')}
                  </strong>
                </p>
              </div>
            )}

            {selectedTopic.visualizerType === 'graph' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {(['bfs', 'dfs'] as const).map((gm) => (
                      <button
                        key={gm}
                        type="button"
                        onClick={() => {
                          setGraphMode(gm);
                          setGraphStep(0);
                        }}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold uppercase ${
                          graphMode === gm ? 'bg-[#4F46E5] text-white' : 'bg-white border border-[var(--border-hairline)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {gm}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setGraphStep((s) => Math.max(0, s - 1))}
                      className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setGraphStep((s) => Math.min(activeGraph.order.length - 1, s + 1))}
                      className="ss-btn-primary rounded-lg px-2.5 py-1 text-xs font-semibold"
                    >
                      Step Traverse
                    </button>
                  </div>
                </div>
                <svg viewBox="0 0 400 180" className="w-full max-w-md mx-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {GRAPH_EDGES.map(([u, v]) => {
                    const pu = GRAPH_COORDS[u];
                    const pv = GRAPH_COORDS[v];
                    return <line key={`${u}-${v}`} x1={pu.x} y1={pu.y} x2={pv.x} y2={pv.y} stroke="var(--border-strong)" strokeWidth="2.5" />;
                  })}
                  {Object.entries(GRAPH_COORDS).map(([id, pos]) => {
                    const isVisited = visitedGraphNodes.has(id);
                    const isCurrent = activeGraph.order[graphStep] === id;
                    return (
                      <g key={id}>
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="18"
                          fill={isCurrent ? '#6366F1' : isVisited ? '#06B6D4' : 'var(--bg-elevated)'}
                          stroke={isCurrent || isVisited ? '#42C8FF' : 'var(--border-strong)'}
                          strokeWidth="2"
                        />
                        <text
                          x={pos.x}
                          y={pos.y + 4}
                          textAnchor="middle"
                          fontSize="13"
                          fontWeight="bold"
                          fill={isCurrent || isVisited ? '#FFFFFF' : 'var(--text-primary)'}
                        >
                          {id}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <p className="font-mono text-xs text-[#4338CA]">
                  Order: {activeGraph.order.slice(0, graphStep + 1).join(' → ')}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">{activeGraph.note}</p>
              </div>
            )}

            {selectedTopic.visualizerType === 'recursion' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">Trace factorial(n), n =</label>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRecN(n)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                        recN === n ? 'bg-[#4F46E5] text-white' : 'bg-white border border-[var(--border-hairline)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5">
                  {factorialFrames.map((f, idx) => (
                    <div
                      key={f.call}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-white px-3.5 py-2 font-mono text-xs"
                    >
                      <span className="font-semibold text-[#4F46E5]">
                        Frame {factorialFrames.length - idx}: {f.call}
                      </span>
                      <span className="text-[#047857] font-bold">returns {f.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedTopic.visualizerType === 'algorithms' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Kadane&apos;s DP Stepper (Max Subarray Sum)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setKadaneStep((s) => Math.max(0, s - 1))}
                      className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setKadaneStep((s) => Math.min(kadaneArr.length - 1, s + 1))}
                      className="ss-btn-primary rounded-lg px-2.5 py-1 text-xs font-semibold"
                    >
                      Step i++
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setKadaneArr([-2, 1, -3, 4, -1, 2, 1, -5, 4]);
                        setKadaneStep(0);
                      }}
                      className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs"
                    >
                      Reset
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {kadaneArr.map((val, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border px-2.5 py-1.5 text-center font-mono text-xs ${
                        idx === kadaneStep
                          ? 'border-[#4F46E5] bg-indigo-100 text-[#4338CA]'
                          : idx < kadaneStep
                          ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
                          : 'border-[var(--border-hairline)] bg-white text-[var(--text-muted)]'
                      }`}
                    >
                      <div className="text-[10px]">i={idx}</div>
                      <div className="font-bold">{val}</div>
                    </div>
                  ))}
                </div>
                {kadaneTrace[kadaneStep] && (
                  <p className="font-mono text-xs text-[var(--text-primary)]">
                    At index {kadaneStep} (val={kadaneTrace[kadaneStep].num}):{' '}
                    <strong className="text-[#4F46E5]">current = {kadaneTrace[kadaneStep].current}</strong>,{' '}
                    <strong className="text-[#047857]">bestSoFar = {kadaneTrace[kadaneStep].best}</strong>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Code Example with Language Toggle */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Code2 className="h-4 w-4 text-[#4F46E5]" />
                <span>Reference Implementation</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setCodeLang('js')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      codeLang === 'js' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    TypeScript / JS
                  </button>
                  <button
                    type="button"
                    onClick={() => setCodeLang('python')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      codeLang === 'python' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Python
                  </button>
                </div>
                <button
                  type="button"
                  onClick={copyCode}
                  className="ss-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                >
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </button>
              </div>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
              <code>{codeLang === 'js' ? selectedTopic.codeSnippet : selectedTopic.pythonSnippet}</code>
            </pre>
          </div>

          {/* 3 Progressive Practice Exercises */}
          <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
            <h4 className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text-primary)]">
              <HelpCircle className="h-4 w-4 text-[#06B6D4]" />
              <span>Practice Exercises ({selectedTopic.exercises.length})</span>
            </h4>
            {selectedTopic.exercises.map((ex, qIdx) => {
              const picked = selectedAnswers[ex.id];
              const isChecked = checkedEx[ex.id];
              const isSolved = currentProgress?.solvedExercises?.includes(ex.id);
              return (
                <div
                  key={ex.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Q{qIdx + 1}. {ex.prompt}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {ex.difficultyLabel && (
                        <span className="rounded-md bg-white border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                          {ex.difficultyLabel}
                        </span>
                      )}
                      {isSolved && (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                          Solved
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ex.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedAnswers((p) => ({ ...p, [ex.id]: idx }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          isChecked && idx === ex.correctIndex
                            ? 'border-[#10B981] bg-emerald-50 font-semibold text-[#047857]'
                            : isChecked && picked === idx
                            ? 'border-[#EF4444] bg-red-50 text-[#B91C1C]'
                            : picked === idx
                            ? 'border-[#4F46E5] bg-[var(--accent-soft)] font-semibold text-[#4338CA]'
                            : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCheckedEx((p) => ({ ...p, [ex.id]: true }));
                          if (picked === ex.correctIndex) {
                            markDsaExerciseSolved(selectedTopic.id, ex.id);
                          }
                        }}
                        className="ss-btn-primary rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                      >
                        Verify Answer
                      </button>
                      {ex.hint && (
                        <button
                          type="button"
                          onClick={() => setHintShown((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                          className="ss-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs"
                        >
                          <Lightbulb className="h-3 w-3 text-[#F59E0B]" />
                          <span>{hintShown[ex.id] ? 'Hide Hint' : 'Hint'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                  {hintShown[ex.id] && ex.hint && (
                    <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
                      <strong>Hint:</strong> {ex.hint}
                    </p>
                  )}
                  {isChecked && (
                    <p className="rounded-lg bg-white border border-[var(--border-hairline)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                      <strong>Explanation:</strong> {ex.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Student Scratchpad Notes */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
              Personal Revision Notes for {selectedTopic.title}
            </label>
            <textarea
              rows={3}
              value={currentProgress?.notes || ''}
              onChange={(e) => saveDsaNotes(selectedTopic.id, e.target.value)}
              placeholder="Write edge cases or reminders for this topic (saved automatically)..."
              className="ss-input w-full rounded-xl p-3 text-xs"
            />
          </div>

          {/* Previous / Next Module Navigation */}
          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              disabled={selectedIdx === 0}
              onClick={() => selectTopicByIndex(Math.max(0, selectedIdx - 1))}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous Topic</span>
            </button>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {selectedIdx + 1} / {DSA_TOPICS.length}
            </span>
            <button
              type="button"
              disabled={selectedIdx === DSA_TOPICS.length - 1}
              onClick={() => selectTopicByIndex(Math.min(DSA_TOPICS.length - 1, selectedIdx + 1))}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <span>Next Topic</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
