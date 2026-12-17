import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Code2, Play, RotateCcw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { DSA_TOPICS, DsaTopic } from '../data/dsaData';

export const DsaLabPage: React.FC = () => {
  const { dsaProgress, toggleDsaComplete, markDsaExerciseSolved, saveDsaNotes } = useStudy();

  const [selectedTopic, setSelectedTopic] = useState<DsaTopic>(DSA_TOPICS[0]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedEx, setCheckedEx] = useState<Record<string, boolean>>({});

  // Interactive Data Structure / Algorithm Sandbox State
  const [stackItems, setStackItems] = useState<number[]>([12, 24, 36]);
  const [queueItems, setQueueItems] = useState<number[]>([10, 20, 30]);
  const [sandboxInput, setSandboxInput] = useState('42');
  const [searchArray] = useState([4, 9, 14, 21, 29, 36, 44, 58, 72]);
  const [searchTarget, setSearchTarget] = useState('36');
  const [searchLog, setSearchLog] = useState<string>('Enter a target and click Run Binary Search.');
  const [sortArr, setSortArr] = useState([38, 15, 29, 9, 44, 21]);

  const completedCount = useMemo(
    () => DSA_TOPICS.filter((t) => dsaProgress.find((p) => p.topicId === t.id)?.completed).length,
    [dsaProgress]
  );

  const currentProgress = dsaProgress.find((p) => p.topicId === selectedTopic.id);

  const runBinarySearchDemo = () => {
    const target = Number(searchTarget);
    let low = 0;
    let high = searchArray.length - 1;
    const steps: string[] = [];
    while (low <= high) {
      const mid = low + Math.floor((high - low) / 2);
      steps.push(`low=${low}, high=${high} → mid=${mid} (value=${searchArray[mid]})`);
      if (searchArray[mid] === target) {
        steps.push(`Found ${target} at index ${mid}.`);
        setSearchLog(steps.join(' | '));
        return;
      }
      if (searchArray[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    steps.push(`${target} not found in array.`);
    setSearchLog(steps.join(' | '));
  };

  const stepBubbleSort = () => {
    const next = [...sortArr];
    for (let i = 0; i < next.length - 1; i++) {
      if (next[i] > next[i + 1]) {
        [next[i], next[i + 1]] = [next[i + 1], next[i]];
        setSortArr(next);
        return;
      }
    }
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Top Progress Bar */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            DSA Learning Lab
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            11 core Data Structures & Algorithms topics with interactive sandboxes, code examples, and exercises
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
            {completedCount} / {DSA_TOPICS.length} topics mastered
          </p>
          <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full bg-[var(--accent-secondary)] transition-all duration-300"
              style={{ width: `${Math.round((completedCount / DSA_TOPICS.length) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Topic Selector */}
        <div className="ss-card rounded-2xl p-4 lg:col-span-4 space-y-1.5 h-fit">
          {DSA_TOPICS.map((topic) => {
            const prog = dsaProgress.find((p) => p.topicId === topic.id);
            const active = selectedTopic.id === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{topic.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{topic.difficulty}</p>
                </div>
                {prog?.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Circle className="h-4 w-4 text-[var(--text-muted)]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Topic Details & Sandbox */}
        <div className="ss-card rounded-2xl p-6 lg:col-span-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <p className="text-xs text-[var(--accent-secondary)] font-medium">
                {selectedTopic.difficulty} · {selectedTopic.timeComplexity}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                {selectedTopic.title}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Space Complexity: {selectedTopic.spaceComplexity}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toggleDsaComplete(selectedTopic.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                currentProgress?.completed
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[var(--accent-primary)] text-white'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{currentProgress?.completed ? 'Completed' : 'Mark Completed'}</span>
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-sm text-[var(--text-primary)]">{selectedTopic.summary}</p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--text-secondary)]">
              {selectedTopic.explanation.map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>
          </div>

          {/* Interactive Visualizer based on topic */}
          {selectedTopic.visualizerType === 'stack' && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Interactive LIFO Stack Sandbox
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={sandboxInput}
                    onChange={(e) => setSandboxInput(e.target.value)}
                    className="ss-input w-20 rounded-md px-2 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setStackItems((s) => [...s, Number(sandboxInput) || 0])}
                    className="rounded-md bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white"
                  >
                    Push
                  </button>
                  <button
                    type="button"
                    onClick={() => setStackItems((s) => s.slice(0, -1))}
                    className="rounded-md border border-[var(--border-hairline)] px-3 py-1 text-xs text-[var(--text-primary)]"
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
                      className={`rounded-lg border px-3 py-2 font-mono text-xs font-bold ${
                        i === stackItems.length - 1
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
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
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Interactive FIFO Queue Sandbox
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={sandboxInput}
                    onChange={(e) => setSandboxInput(e.target.value)}
                    className="ss-input w-20 rounded-md px-2 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setQueueItems((q) => [...q, Number(sandboxInput) || 0])}
                    className="rounded-md bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white"
                  >
                    Enqueue
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueItems((q) => q.slice(1))}
                    className="rounded-md border border-[var(--border-hairline)] px-3 py-1 text-xs text-[var(--text-primary)]"
                  >
                    Dequeue
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {queueItems.map((val, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs font-bold text-[var(--text-primary)]"
                  >
                    {i === 0 ? `Front: ${val}` : val}
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedTopic.visualizerType === 'search' && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Binary Search Tracer
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={searchTarget}
                    onChange={(e) => setSearchTarget(e.target.value)}
                    className="ss-input w-20 rounded-md px-2 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={runBinarySearchDemo}
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white"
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
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-center font-mono text-xs"
                  >
                    <div className="text-[10px] text-[var(--text-muted)]">[{idx}]</div>
                    <div className="font-bold text-[var(--text-primary)]">{val}</div>
                  </div>
                ))}
              </div>
              <p className="font-mono text-[11px] text-[var(--accent-secondary)]">{searchLog}</p>
            </div>
          )}

          {selectedTopic.visualizerType === 'sort' && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Step-by-Step Bubble Sort
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={stepBubbleSort}
                    className="rounded-md bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white"
                  >
                    Step Swap
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortArr([38, 15, 29, 9, 44, 21])}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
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
                      className="w-full rounded-t-md bg-[var(--accent-primary)] transition-all"
                      style={{ height: `${Math.max(18, v * 1.4)}px` }}
                    />
                    <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Code Example */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] mb-2">
              <Code2 className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>Reference Implementation</span>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
              <code>{selectedTopic.codeSnippet}</code>
            </pre>
          </div>

          {/* Practice Exercise */}
          <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
            <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Practice Exercise
            </h4>
            {selectedTopic.exercises.map((ex) => {
              const picked = selectedAnswers[ex.id];
              const isChecked = checkedEx[ex.id];
              return (
                <div
                  key={ex.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3"
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{ex.prompt}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ex.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedAnswers((p) => ({ ...p, [ex.id]: idx }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs ${
                          isChecked && idx === ex.correctIndex
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                            : isChecked && picked === idx
                            ? 'border-red-500 bg-red-500/15 text-red-500'
                            : picked === idx
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setCheckedEx((p) => ({ ...p, [ex.id]: true }));
                        if (picked === ex.correctIndex) {
                          markDsaExerciseSolved(selectedTopic.id, ex.id);
                        }
                      }}
                      className="rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white"
                    >
                      Verify Answer
                    </button>
                    {isChecked && (
                      <span className="text-xs text-[var(--text-muted)]">{ex.explanation}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Student Scratchpad Notes */}
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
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
        </div>
      </div>
    </div>
  );
};
