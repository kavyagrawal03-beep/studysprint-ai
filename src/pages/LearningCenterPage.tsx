import React, { useMemo, useState } from 'react';
import { Bookmark, Bot, Briefcase, CheckCircle2, Circle, Compass, BookOpen, HelpCircle, Loader2, Sparkles } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { LEARNING_TOPICS, LearningTopic } from '../data/learningData';
import { KnowledgeGalaxy } from '../components/KnowledgeGalaxy';
import { AICareerExplorationResponse, exploreCareersWithAI, sendAssistantChat } from '../services/aiClient';

const CAREER_CLUSTERS = [
  {
    id: 'stem-tech',
    title: 'Software Engineering, AI & Data Science',
    subjects: ['Mathematics', 'Computer Science', 'Physics'],
    skills: ['Problem decomposition', 'Algorithms & DSA', 'Statistics & Python'],
    note: 'Great fit if you enjoy logical puzzles, building digital systems, or quantitative analysis.',
  },
  {
    id: 'health-bio',
    title: 'Medicine, Biotechnology & Life Sciences',
    subjects: ['Biology', 'Chemistry', 'Physics'],
    skills: ['Scientific observation', 'Lab rigor', 'Human & cellular systems'],
    note: 'Suited for curiosity about human health, genetics, biochemistry, and clinical impact.',
  },
  {
    id: 'finance-econ',
    title: 'Economics, Finance & Quantitative Policy',
    subjects: ['Mathematics', 'Economics', 'Accountancy', 'English'],
    skills: ['Data interpretation', 'Economic modeling', 'Persuasive writing'],
    note: 'Blends math modeling with real-world markets, sustainability, and public policy.',
  },
  {
    id: 'undecided',
    title: 'Still Exploring / Multidisciplinary Track',
    subjects: ['Mathematics', 'English', 'Science', 'Social Science'],
    skills: ['Clear communication', 'Analytical reading', 'Foundational numeracy'],
    note: 'Keep strong core habits across languages, math, and science—keeping all university streams open.',
  },
];

export const LearningCenterPage: React.FC = () => {
  const {
    profile,
    subjects,
    learningProgress,
    toggleLearningComplete,
    toggleLearningBookmark,
    setLearningState,
    aiStatus,
  } = useStudy();

  const [tab, setTab] = useState<'library' | 'galaxy' | 'careers'>('library');
  const [careerQuestion, setCareerQuestion] = useState('');
  const [careerLoading, setCareerLoading] = useState(false);
  const [careerError, setCareerError] = useState<string | null>(null);
  const [careerResult, setCareerResult] = useState<AICareerExplorationResponse | null>(null);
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

  const handleExploreCareers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.aiEnabled || !aiStatus.configured) {
      setCareerError('AI assistance is disabled in Settings or GEMINI_API_KEY is not configured.');
      return;
    }
    setCareerLoading(true);
    setCareerError(null);
    try {
      const exploration = await exploreCareersWithAI({
        studentProfile: {
          preferredName: profile.preferredName || profile.name,
          studentClass: profile.studentClass,
          board: profile.board,
          language: profile.language,
          preferredExplanationStyle: profile.preferredExplanationStyle,
          favouriteSubject: profile.favouriteSubject,
          mostDifficultSubject: profile.mostDifficultSubject,
          subjectToImprove: profile.subjectToImprove,
          academicGoals: profile.academicGoals,
          careerAspirations: profile.careerAspirations,
          interests: profile.interests,
          subjects: subjects.filter((s) => !s.archived).map((s) => s.name),
        },
        focusQuestion: careerQuestion.trim() || undefined,
        model: profile.aiModel,
      });
      setCareerResult(exploration);
    } catch (err) {
      setCareerError(err instanceof Error ? err.message : 'Unable to run Career Explorer.');
    } finally {
      setCareerLoading(false);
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
            Structured curriculum notes, Knowledge Galaxy map, and Career &amp; Stream Explorer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <p className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
              {completedCount} / {LEARNING_TOPICS.length} topics completed
            </p>
            <div className="mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${Math.round((completedCount / LEARNING_TOPICS.length) * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setTab('library')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'library' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Topic Library</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('galaxy')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'galaxy' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Knowledge Galaxy</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('careers')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'careers' ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)]'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Career Explorer</span>
            </button>
          </div>
        </div>
      </div>

      {tab === 'careers' ? (
        <div className="space-y-6">
          <div className="ss-card rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Career &amp; Academic Stream Explorer
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Discover how your Class {profile.studentClass} subjects connect to future pathways—whether you have a clear goal or are keeping options open.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              {profile.favouriteSubject && (
                <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-medium text-[#047857]">
                  Favourite Subject: {profile.favouriteSubject}
                </span>
              )}
              {profile.interests.length > 0 && (
                <span className="rounded-lg bg-[var(--accent-soft)] border border-indigo-200 px-2.5 py-1 font-medium text-[#4338CA]">
                  Interests: {profile.interests.join(', ')}
                </span>
              )}
              {profile.careerAspirations && (
                <span className="rounded-lg bg-cyan-50 border border-cyan-200 px-2.5 py-1 font-medium text-[#0E7490]">
                  Current Idea: {profile.careerAspirations}
                </span>
              )}
            </div>

            <form onSubmit={handleExploreCareers} className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={careerQuestion}
                onChange={(e) => setCareerQuestion(e.target.value)}
                placeholder="Ask e.g. 'I like Maths and Design — what paths fit?' or leave blank for personalized options..."
                className="ss-input flex-1 rounded-xl px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                disabled={careerLoading || !profile.aiEnabled || !aiStatus.configured}
                className="ss-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-45"
              >
                {careerLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>Explore Pathways with AI</span>
              </button>
            </form>

            {careerError && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{careerError}</p>
            )}

            {careerResult && (
              <div className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
                <p className="text-xs leading-relaxed text-[var(--text-primary)]">{careerResult.summary}</p>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {careerResult.pathways.map((pw, idx) => (
                    <div key={idx} className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">{pw.title}</h4>
                        <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[#4338CA]">
                          {pw.streamFit}
                        </span>
                      </div>
                      <p className="text-[var(--text-secondary)]">{pw.whyItFits}</p>
                      <p className="text-[11px] text-[var(--text-primary)]">
                        <strong>Key Subjects:</strong> {pw.coreSubjects.join(', ')}
                      </p>
                      <p className="text-[11px] text-[#047857]">
                        <strong>First step this month:</strong> {pw.firstStepThisMonth}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">{careerResult.guidanceNote}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CAREER_CLUSTERS.map((cl) => (
              <div key={cl.id} className="ss-card rounded-2xl p-5 space-y-2.5">
                <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">{cl.title}</h4>
                <p className="text-xs text-[var(--text-secondary)]">{cl.note}</p>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {cl.subjects.map((sub) => (
                    <span key={sub} className="rounded-md bg-[var(--accent-soft)] border border-blue-200 px-2 py-0.5 font-medium text-[#1D4ED8]">
                      {sub}
                    </span>
                  ))}
                  {cl.skills.map((sk) => (
                    <span key={sk} className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 text-[var(--text-muted)]">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'galaxy' ? (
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
                <option value="6">Class 6</option>
                <option value="7">Class 7</option>
                <option value="8">Class 8</option>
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
                      : 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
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
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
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
