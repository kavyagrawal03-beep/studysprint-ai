import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Copy,
  Eraser,
  MessageSquarePlus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { sendAssistantChat } from '../services/aiClient';
import { useTranslation } from '../i18n/translations';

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
    replaceLastAssistantMessage,
    clearChatConversation,
    deleteChatConversation,
    pushToast,
  } = useStudy();
  const { t } = useTranslation();

  const [activeConvId, setActiveConvId] = useState<string>(chatConversations[0]?.id || '');
  const [subjectFocus, setSubjectFocus] = useState<string>('General');
  const [difficultyLevel, setDifficultyLevel] = useState<'foundational' | 'standard' | 'advanced'>('standard');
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

  const focusedSubjectObj = useMemo(
    () => subjects.find((s) => s.name === subjectFocus),
    [subjects, subjectFocus]
  );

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
    preferredName: profile.preferredName || profile.name,
    class: profile.studentClass,
    board: profile.board,
    academicGoals: profile.academicGoals,
    targetExaminations: profile.targetExaminations,
    careerAspirations: profile.careerAspirations,
    favouriteSubject: profile.favouriteSubject,
    mostDifficultSubject: profile.mostDifficultSubject,
    subjectToImprove: profile.subjectToImprove,
    strongTopics: profile.strongTopics,
    strugglingTopics: profile.strugglingTopics,
    weakSubjects: profile.weakSubjects,
    strongSubjects: profile.strongSubjects,
    difficultChapters: profile.difficultChapters,
    language: profile.language,
    preferredExplanationStyle: profile.preferredExplanationStyle,
    learningFormats: profile.learningFormats,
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
        difficultyLevel,
        model: profile.aiModel,
      });
      appendChatMessages(activeConv.id, [{ role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive AI response.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateLast = async () => {
    if (!activeConv || loading || activeConv.messages.length < 2) return;
    if (!profile.aiEnabled || !aiStatus.configured) {
      setError('AI backend is unavailable or disabled in Settings.');
      return;
    }
    const lastIdx = activeConv.messages.length - 1;
    if (activeConv.messages[lastIdx].role !== 'assistant') return;

    const historyUpToUser = activeConv.messages
      .slice(0, lastIdx)
      .map((m) => ({ role: m.role, content: m.content }));

    setError(null);
    setLoading(true);
    try {
      const res = await sendAssistantChat({
        messages: historyUpToUser,
        studentContext: buildStudentContext(),
        subjectFocus,
        difficultyLevel,
        model: profile.aiModel,
      });
      replaceLastAssistantMessage(activeConv.id, res.reply);
      pushToast('success', 'Response regenerated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate response.');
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
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">{t.assistant.conversations}</h2>
          <button
            type="button"
            onClick={() => {
              const c = createChatConversation(subjectFocus);
              setActiveConvId(c.id);
              setError(null);
            }}
            className="ss-btn-primary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>{t.assistant.newChat}</span>
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={chatSearch}
            onChange={(e) => setChatSearch(e.target.value)}
            placeholder={t.common.search}
            className="ss-input w-full rounded-xl py-1.5 pl-8 pr-2.5 text-xs"
          />
        </div>

        <div className="space-y-1.5 max-h-[440px] overflow-y-auto">
          {filteredConversations.map((conv) => {
            const active = conv.id === activeConv?.id;
            return (
              <div
                key={conv.id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-secondary)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveConvId(conv.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{conv.title}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {conv.messages.length} msgs · {conv.subjectFocus}
                  </p>
                </button>
                {chatConversations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteChatConversation(conv.id)}
                    aria-label="Delete conversation"
                    className="rounded p-1 text-[var(--text-muted)] hover:text-[#FF647C]"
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
      <div className="ss-card rounded-2xl lg:col-span-9 flex flex-col min-h-[600px] max-h-[78vh] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B7CFF] via-[#6366F1] to-[#EC4899] text-white shadow-sm">
              <Bot className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                {t.assistant.title} · {t.common.classLabel} {profile.studentClass} ({profile.board})
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                {aiStatus.configured && profile.aiEnabled
                  ? `${t.common.aiReady} (${profile.aiModel}) · ${t.languageLabel}: ${profile.language}`
                  : !profile.aiEnabled
                  ? t.common.aiDisabled
                  : aiStatus.message}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Explanation Depth Selector */}
            <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5 text-[11px]">
              {(['foundational', 'standard', 'advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyLevel(lvl)}
                  className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                    difficultyLevel === lvl
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.assistant.depths[lvl]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: focusedSubjectObj?.color || '#8B7CFF' }}
              />
              <select
                value={subjectFocus}
                onChange={(e) => setSubjectFocus(e.target.value)}
                aria-label={t.assistant.subjectFocus}
                className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none"
              >
                <option value="General">{t.notes.allSubjects}</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {activeConv && activeConv.messages.length > 0 && (
              <button
                type="button"
                onClick={() => clearChatConversation(activeConv.id)}
                className="ss-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>{t.common.clear}</span>
              </button>
            )}
          </div>
        </div>

        {/* Status / Error Banner */}
        {(!aiStatus.configured || error) && (
          <div className="mx-4 mt-3 flex items-start gap-2.5 rounded-xl border border-amber-300/60 dark:border-amber-500/35 bg-amber-50/60 dark:bg-amber-950/35 p-3 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F5B95C]" />
            <div>
              <p className="font-semibold">{error ? 'AI Request Error' : 'AI Service Status'}</p>
              <p className="mt-0.5">{error || aiStatus.message}</p>
            </div>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="font-handwritten text-2xl text-[var(--accent-secondary)]">
                {t.assistant.welcomeHandwritten}
              </p>
              <p className="font-display text-base font-bold text-[var(--text-primary)]">
                {t.assistant.welcomeTitle}
              </p>
              <p className="mx-auto max-w-xl text-xs text-[var(--text-secondary)]">
                {t.assistant.welcomeDesc}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {t.assistant.depthLabel}:{' '}
                <strong className="text-[var(--accent-primary)]">{t.assistant.depths[difficultyLevel]}</strong> ·{' '}
                {t.assistant.subjectFocus}:{' '}
                <strong style={{ color: focusedSubjectObj?.color || '#42C8FF' }}>{subjectFocus}</strong>
              </p>
              <div className="mx-auto grid max-w-2xl grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                {t.assistant.starters.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-left text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg, idx) => {
              const isLastAssistant =
                msg.role === 'assistant' && idx === activeConv.messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-[#8B7CFF] to-[#42C8FF] text-white shadow-sm'
                        : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                    {msg.role === 'assistant' && (
                      <div className="mt-2.5 flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-2 text-[10px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: focusedSubjectObj?.color || '#8B7CFF' }}
                          />
                          StudySprint AI · {t.assistant.depths[difficultyLevel]}
                        </span>
                        <div className="flex items-center gap-3">
                          {isLastAssistant && (
                            <button
                              type="button"
                              onClick={handleRegenerateLast}
                              disabled={loading}
                              className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline disabled:opacity-50"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>{t.assistant.regenerate}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => copyMessage(msg.content)}
                            className="inline-flex items-center gap-1 font-medium hover:text-[var(--text-primary)]"
                          >
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-4 py-3 text-xs font-medium text-[var(--accent-primary)]">
                {t.assistant.thinking} ({profile.aiModel})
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
          className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 flex items-center gap-2 rounded-b-2xl"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.assistant.inputPlaceholder}
            className="ss-input flex-1 rounded-xl px-4 py-2.5 text-xs"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{t.assistant.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
