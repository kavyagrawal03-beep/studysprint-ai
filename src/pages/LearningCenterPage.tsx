import React, { useMemo, useState } from 'react';
import { Bookmark, Bot, CheckCircle2, Circle, Compass, BookOpen, HelpCircle, Loader2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { LEARNING_TOPICS, LearningTopic } from '../data/learningData';
import { KnowledgeGalaxy } from '../components/KnowledgeGalaxy';
import { sendAssistantChat } from '../services/aiClient';

export const LearningCenterPage: React.FC = () => {
  const {
    profile,
    learningProgress,
    toggleLearningComplete,
    toggleLearningBookmark,
    setLearningState,
    aiStatus,
  } = useStudy();

  const [tab, setTab] = useState<'library' | 'galaxy'>('library');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<LearningTopic>(LEARNING_TOPICS[0]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [aiExplainLoading, setAiExplainLoading] = useState(false);
  const [aiExplainText, setAiExplainText] = useState<string | null>(null);
  const [aiExplainError, setAiExplainError] = useState<string | null>(null);

  const uniqueSubjects = useMemo(
    () => Array.from(new Set(LEARNING_TOPICS.map((t) => t.subjectName))),
    []
  );

  const filteredTopics = useMemo(() => {
    return LEARNING_TOPICS.filter((t) => {
      if (classFilter !== 'all' && t.studentClass !== classFilter) return false;
      if (subjectFilter !== 'all' && t.subjectName !== subjectFilter) return false;
      if (onlyBookmarked) {
        const rec = learningProgress.find((p) => p.topicId === t.id);
        if (!rec?.bookmarked) return false;
      }
      return true;
    });
  }, [classFilter, subjectFilter, onlyBookmarked, learningProgress]);

  const completedCount = useMemo(
    () =>
      LEARNING_TOPICS.filter((t) => learningProgress.find((p) => p.topicId === t.id)?.completed)
        .length,
    [learningProgress]
  );

  const selectedProg = learningProgress.find((p) => p.topicId === selectedTopic.id);

  const handleCheckPractice = (topic: LearningTopic) => {
    let correct = 0;
    topic.practice.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct += 1;
    });
    setChecked((prev) => ({ ...prev, [topic.id]: true }));
    const pct = Math.round((correct / Math.max(1, topic.practice.length)) * 100);
    setLearningState(topic.id, pct >= 100 ? 'practised' : 'in_progress', pct);
  };

  const handleExplainWithAI = async () => {
    if (!profile.aiEnabled) {
      setAiExplainError('AI assistance is turned off in Settings.');
      return;
    }
    setAiExplainLoading(true);
    setAiExplainError(null);
    try {
      const res = await sendAssistantChat({
        messages: [
          {
            role: 'user',
            content: `Explain "${selectedTopic.title}" (${selectedTopic.subjectName}, Chapter: ${selectedTopic.chapter}) clearly at a Class ${profile.studentClass} (${profile.board}) level with intuitive intuition, 1 worked example, and 1 common mistake to avoid.`,
          },
        ],
        studentContext: {
          class: profile.studentClass,
          board: profile.board,
          language: profile.language,
        },
        subjectFocus: selectedTopic.subjectName,
        model: profile.aiModel,
      });
      setAiExplainText(res.reply);
    } catch (err) {
      setAiExplainError(err instanceof Error ? err.message : 'Unable to generate AI explanation.');
    } finally {
      setAiExplainLoading(false);
    }
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Header Strip */}
      <div className="ss-card rounded-2xl p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Learning Center · Class {profile.studentClass}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Structured curriculum notes, formulas, practice checks, and Knowledge Galaxy map
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <p className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
              {completedCount} / {LEARNING_TOPICS.length} topics completed
            </p>
            <div className="mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.round((completedCount / LEARNING_TOPICS.length) * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setTab('library')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                tab === 'library'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Topic Library</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('galaxy')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                tab === 'galaxy'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Knowledge Galaxy</span>
            </button>
          </div>
        </div>
      </div>

      {tab === 'galaxy' ? (
        <KnowledgeGalaxy />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Topic Navigation Column */}
          <div className="ss-card rounded-2xl p-4 lg:col-span-4 space-y-3 h-fit">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                aria-label="Filter by class"
                className="ss-input rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="all">All Classes</option>
                <option value="9">Class 9</option>
                <option value="10">Class 10</option>
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="ss-input rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="all">All Subjects</option>
                {uniqueSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setOnlyBookmarked((b) => !b)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium ${
                onlyBookmarked
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Bookmarked Only</span>
            </button>

            <div className="space-y-1.5 max-h-[480px] overflow-y-auto pr-1">
              {filteredTopics.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                  No topics match the selected filters.
                </p>
              ) : (
                filteredTopics.map((topic) => {
                  const prog = learningProgress.find((p) => p.topicId === topic.id);
                  const active = selectedTopic.id === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        setSelectedTopic(topic);
                        setAiExplainText(null);
                        setAiExplainError(null);
                      }}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Class {topic.studentClass} · {topic.subjectName} · {topic.chapter}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] truncate">
                          {topic.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                        {prog?.bookmarked && <Bookmark className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />}
                        {prog?.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Circle className="h-4 w-4 text-[var(--text-muted)]" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Topic Study Workspace */}
          <div className="ss-card rounded-2xl p-6 lg:col-span-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  Class {selectedTopic.studentClass} · {selectedTopic.subjectName} · {selectedTopic.chapter} · ~
                  {selectedTopic.estimatedMinutes} min
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                  {selectedTopic.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleLearningBookmark(selectedTopic.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    selectedProg?.bookmarked
                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-500'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>{selectedProg?.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleLearningComplete(selectedTopic.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                    selectedProg?.completed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[var(--accent-primary)] text-white'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{selectedProg?.completed ? 'Completed' : 'Mark Complete'}</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">Core Notes</h4>
                <button
                  type="button"
                  onClick={handleExplainWithAI}
                  disabled={aiExplainLoading || !profile.aiEnabled || !aiStatus.configured}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                >
                  {aiExplainLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                  <span>Explain at Class {profile.studentClass} Level with AI</span>
                </button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {selectedTopic.notesBody}
              </p>

              {aiExplainError && (
                <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
                  {aiExplainError}
                </div>
              )}
              {aiExplainText && (
                <div className="mt-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] p-4 text-xs space-y-1.5">
                  <p className="font-semibold text-[var(--accent-primary)]">
                    AI Tutor Explanation ({selectedTopic.title})
                  </p>
                  <div className="whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">
                    {aiExplainText}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <h4 className="font-display text-xs font-bold text-[var(--text-primary)]">Key Concepts</h4>
                <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-4">
                  {selectedTopic.keyPoints.map((kp, i) => (
                    <li key={i}>{kp}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <h4 className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Key Formulas & Rules
                </h4>
                <div className="mt-2 space-y-1.5">
                  {selectedTopic.formulas.map((f, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                    >
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Practice Exercises */}
            <div className="border-t border-[var(--border-hairline)] pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text-primary)]">
                  <HelpCircle className="h-4 w-4 text-[var(--accent-secondary)]" />
                  <span>Concept Check Practice</span>
                </h4>
                {selectedProg?.practicedScore !== undefined && (
                  <span className="font-mono text-xs font-semibold text-emerald-500">
                    Last score: {selectedProg.practicedScore}%
                  </span>
                )}
              </div>

              {selectedTopic.practice.map((q, qIdx) => {
                const chosen = answers[q.id];
                const isChecked = checked[selectedTopic.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-2.5"
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => {
                        const isPicked = chosen === oIdx;
                        const isRight = oIdx === q.correctIndex;
                        let style =
                          'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';
                        if (isChecked) {
                          if (isRight) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-500';
                          else if (isPicked) style = 'border-red-500 bg-red-500/15 text-red-500';
                        } else if (isPicked) {
                          style =
                            'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]';
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isChecked && (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Explanation: {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => handleCheckPractice(selectedTopic)}
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Check Answers
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
