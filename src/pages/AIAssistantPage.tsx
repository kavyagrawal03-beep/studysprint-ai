import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Copy,
  MessageSquarePlus,
  Search,
  Send,
  Trash2,
  Eraser,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { sendAssistantChat } from '../services/aiClient';

const QUICK_PROMPTS = [
  'Explain my weakest subject topics step by step based on my study logs',
  'Create a 45-minute concept review plan for my upcoming test',
  'Simplify the concept of Newton’s Second Law with a numeric example',
  'How should I balance Physics and Mathematics this week?',
];

export const AIAssistantPage: React.FC = () => {
  const {
    profile,
    subjects,
    studyLogs,
    subjectStats,
    weeklyProgress,
    aiStatus,
    chatConversations,
    createChatConversation,
    appendChatMessages,
    clearChatConversation,
    deleteChatConversation,
    pushToast,
  } = useStudy();

  const [activeConvId, setActiveConvId] = useState<string>(chatConversations[0]?.id || '');
  const [subjectFocus, setSubjectFocus] = useState<string>('General');
  const [input, setInput] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatConversations.length === 0) {
      const created = createChatConversation('General');
      setActiveConvId(created.id);
    } else if (!chatConversations.some((c) => c.id === activeConvId)) {
      setActiveConvId(chatConversations[0].id);
    }
  }, [chatConversations, activeConvId, createChatConversation]);

  const activeConv =
    chatConversations.find((c) => c.id === activeConvId) || chatConversations[0] || null;

  const filteredConversations = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    if (!q) return chatConversations;
    return chatConversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chatConversations, chatSearch]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, loading]);

  const buildStudentContext = () => ({
    name: profile.name,
    class: profile.studentClass,
    board: profile.board,
    academicGoals: profile.academicGoals,
    targetExaminations: profile.targetExaminations,
    weakSubjects: profile.weakSubjects,
    strongSubjects: profile.strongSubjects,
    weeklyGoalHours: profile.weeklyGoalHours,
    weeklyCompletedHours: Number(weeklyProgress.completedHours.toFixed(2)),
    subjects: subjectStats.map((s) => ({
      name: s.subject.name,
      priority: s.subject.priority,
      weeklyMinutes: s.weeklyMinutes,
      avgConfidence: s.averageConfidence,
      sessions: s.totalSessions,
    })),
    recentTopics: studyLogs.slice(0, 8).map((l) => ({
      date: l.date,
      subject: l.subjectName,
      topic: l.topic,
      minutes: l.minutes,
      confidence: l.confidence,
    })),
  });

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || !activeConv || loading) return;
    if (!profile.aiEnabled) {
      setError('AI assistance is disabled in Settings. Enable it to chat with StudySprint AI.');
      return;
    }
    if (!aiStatus.configured) {
      setError(aiStatus.message);
      return;
    }

    setError(null);
    if (!promptOverride) setInput('');

    const nextHistory = [
      ...activeConv.messages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: text },
    ];

    const newTitle =
      activeConv.messages.length === 0 ? text.slice(0, 42) + (text.length > 42 ? '...' : '') : undefined;

    appendChatMessages(activeConv.id, [{ role: 'user', content: text }], newTitle);
    setLoading(true);

    try {
      const res = await sendAssistantChat({
        messages: nextHistory,
        studentContext: buildStudentContext(),
        subjectFocus,
        model: profile.aiModel,
      });
      appendChatMessages(activeConv.id, [{ role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive AI response.');
    } finally {
      setLoading(false);
    }
  };

  const copyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast('success', 'Response copied to clipboard');
    } catch {
      pushToast('error', 'Clipboard copy failed');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 ss-enter">
      {/* Conversations Sidebar */}
      <aside className="ss-card rounded-2xl p-4 lg:col-span-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">Conversations</h2>
          <button
            type="button"
            onClick={() => {
              const c = createChatConversation(subjectFocus);
              setActiveConvId(c.id);
              setError(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-white"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={chatSearch}
            onChange={(e) => setChatSearch(e.target.value)}
            placeholder="Search conversations..."
            className="ss-input w-full rounded-lg py-1.5 pl-8 pr-2.5 text-xs"
          />
        </div>

        <div className="space-y-1.5 max-h-[440px] overflow-y-auto">
          {filteredConversations.map((conv) => {
            const active = conv.id === activeConv?.id;
            return (
              <div
                key={conv.id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveConvId(conv.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{conv.title}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {conv.messages.length} messages · {conv.subjectFocus}
                  </p>
                </button>
                {chatConversations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteChatConversation(conv.id)}
                    aria-label="Delete conversation"
                    className="rounded p-1 text-[var(--text-muted)] hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <div className="ss-card rounded-2xl lg:col-span-9 flex flex-col min-h-[600px] max-h-[78vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                AI Study Assistant · Class {profile.studentClass} ({profile.board})
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                {aiStatus.configured && profile.aiEnabled
                  ? `Connected (${profile.aiModel}) · Context-aware of your study history`
                  : !profile.aiEnabled
                  ? 'AI assistance disabled in Settings'
                  : 'AI backend key not configured — requires internet & GEMINI_API_KEY'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={subjectFocus}
              onChange={(e) => setSubjectFocus(e.target.value)}
              aria-label="Subject focus"
              className="ss-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="General">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
            {activeConv && activeConv.messages.length > 0 && (
              <button
                type="button"
                onClick={() => clearChatConversation(activeConv.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Status / Error Banner */}
        {(!aiStatus.configured || error) && (
          <div className="mx-4 mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{error ? 'AI Request Error' : 'AI Service Status'}</p>
              <p className="mt-0.5">{error || aiStatus.message}</p>
            </div>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="py-10 text-center space-y-4">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Ask any academic question, request step-by-step derivations, or analyze your study patterns.
              </p>
              <div className="mx-auto grid max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-left text-xs text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  }`}
                >
                  <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                  {msg.role === 'assistant' && (
                    <div className="mt-2 flex items-center justify-between border-t border-[var(--border-hairline)] pt-1.5 text-[10px] text-[var(--text-muted)]">
                      <span>AI-generated study assistance</span>
                      <button
                        type="button"
                        onClick={() => copyMessage(msg.content)}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-xs text-[var(--text-muted)]">
                Thinking with {profile.aiModel}...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-[var(--border-hairline)] p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question, paste a tough problem, or ask for a study strategy..."
            className="ss-input flex-1 rounded-xl px-4 py-2.5 text-xs"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
