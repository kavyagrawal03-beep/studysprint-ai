import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Calculator,
  Check,
  Code2,
  Copy,
  Edit3,
  Eraser,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  Info,
  Languages,
  MessageSquarePlus,
  PanelLeft,
  Paperclip,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sigma,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  AssistantAttachmentPayload,
  evaluateSafeMath,
  streamAssistantChat,
} from '../services/aiClient';
import { AssistantIntelligenceMode, ChatAttachmentMeta, StudentProfile } from '../types/studysprint';
import { RichMessage } from '../components/ai/RichMessage';
import { useTranslation } from '../i18n/translations';
import { answerWithLocalIntelligence } from '../utils/intelligenceEngine';
import { BrandMark } from '../components/BrandMark';
import { getSubjectThemeMeta, SubjectMotif } from '../components/SubjectMotif';

const CORE_SUBJECTS = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Social Science',
  'History',
  'Geography',
  'Civics',
  'Economics',
  'English',
  'Hindi',
  'Computer Science',
];

const ACCEPTED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
]);

const MAX_ATTACHMENTS = 3;
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

interface PendingAttachment extends AssistantAttachmentPayload {
  id: string;
  size: number;
  previewUrl?: string;
}

const MODE_META: Record<
  AssistantIntelligenceMode,
  { label: string; shortDesc: string; thinkingHint: string }
> = {
  foundational: {
    label: 'Foundational',
    shortDesc: 'Simple first-principles steps & analogies',
    thinkingHint: 'low thinking',
  },
  standard: {
    label: 'Standard',
    shortDesc: 'Balanced depth, formulas & worked example',
    thinkingHint: 'medium thinking',
  },
  advanced: {
    label: 'Exam Rigor',
    shortDesc: 'CBSE marking structure, proofs & traps',
    thinkingHint: 'high thinking',
  },
};

const QUICK_STARTERS = [
  {
    icon: Sigma,
    label: 'Math Proof & Check',
    subject: 'Mathematics',
    prompt: 'Solve $x^2 - 7x + 12 = 0$ by factorization and quadratic formula, then verify both roots.',
  },
  {
    icon: FlaskConical,
    label: 'Physics Numerical',
    subject: 'Physics',
    prompt: 'A car accelerates uniformly from 18 km/h to 36 km/h in 5 seconds. Calculate acceleration and distance covered.',
  },
  {
    icon: Code2,
    label: 'Debug Python Code',
    subject: 'Computer Science',
    prompt: 'Why does `for i in range(len(arr)): if arr[i] == 0: arr.pop(i)` raise IndexError in Python? Show the clean fix.',
  },
  {
    icon: Languages,
    label: 'Hinglish Explanation',
    subject: 'Science',
    prompt: 'Photosynthesis aur cellular respiration ka difference simple Hinglish mein table ke saath samjhao.',
  },
  {
    icon: BookOpen,
    label: 'CBSE Exam Structure',
    subject: 'History',
    prompt: 'Explain the main causes of the French Revolution (1789) as a crisp 5-mark CBSE answer.',
  },
];

function formatRelativeTime(ts: number): string {
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export const AIAssistantPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    subjects,
    studyLogs,
    revisions,
    plannerTasks,
    exams,
    focusSessions,
    subjectStats,
    weeklyProgress,
    aiStatus,
    chatConversations,
    createChatConversation,
    appendChatMessages,
    replaceLastAssistantMessage,
    renameChatConversation,
    updateChatConversationMeta,
    truncateChatFromMessage,
    clearChatConversation,
    deleteChatConversation,
    pushToast,
  } = useStudy();
  const { t } = useTranslation();

  const [activeConvId, setActiveConvId] = useState<string>(chatConversations[0]?.id || '');
  const [subjectFocus, setSubjectFocus] = useState<string>('General');
  const [mode, setMode] = useState<AssistantIntelligenceMode>('standard');
  const [selectedModel, setSelectedModel] = useState<StudentProfile['aiModel']>(
    profile.aiModel || 'gemini-4-hydrogen'
  );
  const [input, setInput] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);

  // Streaming & retry state
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [streamingMeta, setStreamingMeta] = useState<{
    modelUsed: string;
    thinkingLevel: string;
    fallbackFrom?: string;
    compactedCount: number;
  } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [failedPayload, setFailedPayload] = useState<{
    prompt: string;
    history: { role: 'user' | 'assistant'; content: string }[];
    attachments: PendingAttachment[];
  } | null>(null);

  // Editing & renaming
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  // Attachments
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Popovers
  const [infoOpen, setInfoOpen] = useState(false);
  const [mathOpen, setMathOpen] = useState(false);
  const [mathExpr, setMathExpr] = useState('');
  const [mathResult, setMathResult] = useState<{ formatted?: string; error?: string } | null>(null);
  const [mathLoading, setMathLoading] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamStartRef = useRef<number>(0);

  // Ensure an active conversation exists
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

  // Sync per-conversation settings cleanly when switching conversations
  useEffect(() => {
    if (!activeConv) return;
    setSubjectFocus(activeConv.subjectFocus || 'General');
    if (activeConv.mode) setMode(activeConv.mode);
    if (activeConv.model) setSelectedModel(activeConv.model);
  }, [activeConv?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track elapsed seconds while streaming
  useEffect(() => {
    if (!streaming) {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - streamStartRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [streaming]);

  // Auto-grow composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  // Scroll feed gently as new tokens arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth' });
  }, [activeConv?.messages.length, streamingText, streaming]);

  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const allSubjectOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const s of [...subjects.map((x) => x.name), ...CORE_SUBJECTS]) {
      const clean = s.trim();
      if (!clean || seen.has(clean.toLowerCase())) continue;
      seen.add(clean.toLowerCase());
      list.push(clean);
    }
    return list;
  }, [subjects]);

  const focusedSubjectObj = useMemo(
    () => subjects.find((s) => s.name === subjectFocus),
    [subjects, subjectFocus]
  );

  const modelOptions = useMemo(() => {
    if (aiStatus.modelCatalog && aiStatus.modelCatalog.length > 0) {
      return aiStatus.modelCatalog;
    }
    return [
      {
        id: 'gemini-4-hydrogen',
        label: 'Gemini 4 Hydrogen',
        tier: 'standard' as const,
        summary: 'Primary StudySprint tutor model.',
        bestFor: 'Balanced reasoning, math & coding',
        supportsThinkingLevels: ['low', 'medium', 'high'] as ('minimal' | 'low' | 'medium' | 'high')[],
        requiresPaidKey: false,
      },
      {
        id: 'gemini-helium',
        label: 'Gemini Helium',
        tier: 'standard' as const,
        summary: 'Responsive multimodal reasoning model.',
        bestFor: 'Fast conceptual & bilingual help',
        supportsThinkingLevels: ['minimal', 'low', 'medium', 'high'] as ('minimal' | 'low' | 'medium' | 'high')[],
        requiresPaidKey: false,
      },
      {
        id: 'gemini-3.5-flash-lite',
        label: 'Gemini 3.5 Flash-Lite',
        tier: 'fast' as const,
        summary: 'Lightweight ultra-fast fallback model.',
        bestFor: 'Quick doubts & summaries',
        supportsThinkingLevels: ['minimal'] as ('minimal' | 'low' | 'medium' | 'high')[],
        requiresPaidKey: false,
      },
    ];
  }, [aiStatus.modelCatalog]);

  const currentModelInfo =
    modelOptions.find((m) => m.id === selectedModel) || modelOptions[0];

  const filteredConversations = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    const sorted = [...chatConversations].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subjectFocus.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chatConversations, chatSearch]);

  const buildStudentContext = () => ({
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

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_ATTACHMENTS - pendingAttachments.length;
    if (remaining <= 0) {
      pushToast('error', `Maximum ${MAX_ATTACHMENTS} attachments per message.`);
      return;
    }

    const toProcess = files.slice(0, remaining);
    const added: PendingAttachment[] = [];

    for (const file of toProcess) {
      const mime = (file.type || (file.name.endsWith('.md') ? 'text/markdown' : file.name.endsWith('.txt') ? 'text/plain' : file.name.endsWith('.csv') ? 'text/csv' : '')).toLowerCase();
      if (!ACCEPTED_MIME_TYPES.has(mime)) {
        pushToast('error', `"${file.name}" is not supported. Use PNG, JPG, WebP, GIF, PDF, TXT, MD, or CSV.`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        pushToast('error', `"${file.name}" exceeds the 4 MB limit.`);
        continue;
      }
      try {
        const data = await fileToBase64(file);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mimeType: mime,
          data,
          size: file.size,
          previewUrl: mime.startsWith('image/') ? URL.createObjectURL(file) : undefined,
        });
      } catch {
        pushToast('error', `Could not read "${file.name}".`);
      }
    }

    if (added.length > 0) {
      setPendingAttachments((prev) => [...prev, ...added]);
    }
  };

  const removePendingAttachment = (id: string) => {
    setPendingAttachments((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const executeStream = async (params: {
    convId: string;
    history: { role: 'user' | 'assistant'; content: string }[];
    attachments: PendingAttachment[];
    replaceLast?: boolean;
    promptForRetry: string;
  }) => {
    const controller = new AbortController();
    abortRef.current = controller;
    streamStartRef.current = Date.now();

    setStreaming(true);
    setStreamingText('');
    setStreamingMeta(null);
    setError(null);
    setFailedPayload(null);

    let localAcc = '';
    let lastMetaModel: string = selectedModel;
    let lastCompacted = 0;

    try {
      const done = await streamAssistantChat(
        {
          messages: params.history,
          studentContext: buildStudentContext(),
          subjectFocus,
          difficultyLevel: mode,
          model: selectedModel,
          attachments: params.attachments.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            data: a.data,
          })),
        },
        {
          onMeta: (m) => {
            lastMetaModel = m.modelUsed;
            lastCompacted = m.compactedCount || 0;
            setStreamingMeta({
              modelUsed: m.modelUsed,
              thinkingLevel: m.thinkingLevel,
              fallbackFrom: m.fallbackFrom,
              compactedCount: m.compactedCount || 0,
            });
          },
          onDelta: (chunk) => {
            localAcc += chunk;
            setStreamingText(localAcc);
          },
        },
        controller.signal
      );

      const finalContent = done.fullText || localAcc || '(No text returned by the model.)';
      const msgMeta = {
        modelUsed: done.modelUsed || lastMetaModel,
        mode: done.mode || mode,
        latencyMs: done.latencyMs || Date.now() - streamStartRef.current,
        compactedCount: done.compactedCount ?? lastCompacted,
        status: 'complete' as const,
      };

      if (params.replaceLast) {
        replaceLastAssistantMessage(params.convId, finalContent, msgMeta);
        pushToast('success', 'Response regenerated');
      } else {
        appendChatMessages(params.convId, [
          { role: 'assistant', content: finalContent, ...msgMeta },
        ]);
      }

      if (pendingAttachments.length > 0 && params.attachments.length > 0) {
        params.attachments.forEach((a) => {
          if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
        });
      }
    } catch (err) {
      const isAbort =
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError');
      if (isAbort) {
        const partial = localAcc.trim();
        if (partial && !params.replaceLast) {
          appendChatMessages(params.convId, [
            {
              role: 'assistant',
              content: partial,
              modelUsed: lastMetaModel,
              mode,
              latencyMs: Date.now() - streamStartRef.current,
              status: 'stopped',
            },
          ]);
        }
        pushToast('info', 'Generation stopped');
      } else {
        const msg = err instanceof Error ? err.message : 'Failed to receive AI response.';
        setError(msg);
        setFailedPayload({
          prompt: params.promptForRetry,
          history: params.history,
          attachments: params.attachments,
        });
      }
    } finally {
      setStreaming(false);
      setStreamingText('');
      setStreamingMeta(null);
      abortRef.current = null;
    }
  };

  const handleSend = async (promptOverride?: string, subjectOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || !activeConv || streaming) return;

    const effectiveSubject = subjectOverride || subjectFocus;
    if (subjectOverride && subjectOverride !== subjectFocus) {
      setSubjectFocus(subjectOverride);
      updateChatConversationMeta(activeConv.id, { subjectFocus: subjectOverride });
    }

    // Transparent offline / unconfigured fallback using real rule-based analysis
    if (!profile.aiEnabled || !aiStatus.configured) {
      if (!promptOverride) setInput('');
      setPendingAttachments([]);
      setError(null);
      const localReply = answerWithLocalIntelligence(text, {
        profile,
        subjects,
        studyLogs,
        revisions,
        plannerTasks,
        exams,
        focusSessions,
      });
      const localTitle =
        activeConv.messages.length === 0
          ? text.slice(0, 44) + (text.length > 44 ? '…' : '')
          : undefined;
      appendChatMessages(
        activeConv.id,
        [
          { role: 'user', content: text, mode },
          { role: 'assistant', content: localReply, mode },
        ],
        localTitle
      );
      return;
    }

    const attachmentsSnapshot = [...pendingAttachments];
    const attachmentMeta: ChatAttachmentMeta[] = attachmentsSnapshot.map((a) => ({
      id: a.id,
      name: a.name,
      mimeType: a.mimeType,
      size: a.size,
    }));

    if (!promptOverride) setInput('');
    setPendingAttachments([]);

    const historyPayload = [
      ...activeConv.messages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: text },
    ];

    const newTitle =
      activeConv.messages.length === 0
        ? text.slice(0, 44) + (text.length > 44 ? '…' : '')
        : undefined;

    appendChatMessages(
      activeConv.id,
      [
        {
          role: 'user',
          content: text,
          mode,
          ...(attachmentMeta.length > 0 ? { attachments: attachmentMeta } : {}),
        },
      ],
      newTitle
    );

    await executeStream({
      convId: activeConv.id,
      history: historyPayload,
      attachments: attachmentsSnapshot,
      replaceLast: false,
      promptForRetry: text,
    });
  };

  const handleRegenerateLast = async () => {
    if (!activeConv || streaming || activeConv.messages.length < 2) return;
    if (!profile.aiEnabled || !aiStatus.configured) {
      setError('AI backend is unavailable or disabled in Settings.');
      return;
    }
    const lastIdx = activeConv.messages.length - 1;
    if (activeConv.messages[lastIdx].role !== 'assistant') return;

    const historyUpToUser = activeConv.messages
      .slice(0, lastIdx)
      .map((m) => ({ role: m.role, content: m.content }));

    const lastUserText =
      [...historyUpToUser].reverse().find((m) => m.role === 'user')?.content || '';

    await executeStream({
      convId: activeConv.id,
      history: historyUpToUser,
      attachments: [],
      replaceLast: true,
      promptForRetry: lastUserText,
    });
  };

  const handleRetryFailed = async () => {
    if (!activeConv || !failedPayload || streaming) return;
    await executeStream({
      convId: activeConv.id,
      history: failedPayload.history,
      attachments: failedPayload.attachments,
      replaceLast: false,
      promptForRetry: failedPayload.prompt,
    });
  };

  const handleSaveEditedMessage = async (msgId: string) => {
    if (!activeConv || streaming) return;
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    setEditingMsgId(null);
    const kept = truncateChatFromMessage(activeConv.id, msgId);
    const nextHistory = [
      ...kept.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: trimmed },
    ];
    appendChatMessages(activeConv.id, [{ role: 'user', content: trimmed, mode }]);
    await executeStream({
      convId: activeConv.id,
      history: nextHistory,
      attachments: [],
      replaceLast: false,
      promptForRetry: trimmed,
    });
  };

  const handleMathCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const expr = mathExpr.trim();
    if (!expr) return;
    setMathLoading(true);
    setMathResult(null);
    try {
      const res = await evaluateSafeMath(expr);
      setMathResult({ formatted: res.formatted });
    } catch (err) {
      setMathResult({ error: err instanceof Error ? err.message : 'Invalid expression' });
    } finally {
      setMathLoading(false);
    }
  };

  const copyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast('success', 'Response copied');
    } catch {
      pushToast('error', 'Clipboard copy failed');
    }
  };

  const commitRename = (convId: string) => {
    const clean = renameDraft.trim();
    if (clean) renameChatConversation(convId, clean);
    setRenamingId(null);
  };

  const handleModelChange = (nextModel: StudentProfile['aiModel']) => {
    setSelectedModel(nextModel);
    updateProfile({ aiModel: nextModel });
    if (activeConv) updateChatConversationMeta(activeConv.id, { model: nextModel });
  };

  const handleModeChange = (nextMode: AssistantIntelligenceMode) => {
    setMode(nextMode);
    if (activeConv) updateChatConversationMeta(activeConv.id, { mode: nextMode });
  };

  const handleSubjectChange = (nextSubject: string) => {
    setSubjectFocus(nextSubject);
    if (activeConv) updateChatConversationMeta(activeConv.id, { subjectFocus: nextSubject });
  };

  const conversationsPanel = (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="ss-eyebrow">{t.assistant.conversations}</p>
          <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
            {chatConversations.length} saved
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const c = createChatConversation(subjectFocus);
            updateChatConversationMeta(c.id, { mode, model: selectedModel });
            setActiveConvId(c.id);
            setError(null);
            setFailedPayload(null);
            setSidebarOpenMobile(false);
          }}
          className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          <span>{t.assistant.newChat}</span>
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="search"
          value={chatSearch}
          onChange={(e) => setChatSearch(e.target.value)}
          placeholder="Search conversations…"
          className="ss-input w-full rounded-xl py-1.5 pl-8 pr-2.5 text-xs"
        />
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto pr-0.5 max-h-[540px]">
        {filteredConversations.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--text-muted)]">
            No matching conversations.
          </p>
        ) : (
          filteredConversations.map((conv) => {
            const active = conv.id === activeConv?.id;
            const isRenaming = renamingId === conv.id;
            return (
              <div
                key={conv.id}
                className={`group relative rounded-xl border px-3 py-2.5 transition-colors ${
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--accent-soft)]'
                    : 'border-transparent hover:border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-[var(--accent-primary)]"
                  />
                )}
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitRename(conv.id);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      autoFocus
                      type="text"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={() => commitRename(conv.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                      className="ss-input w-full rounded-lg px-2 py-1 text-xs"
                    />
                    <button
                      type="submit"
                      aria-label="Save title"
                      className="rounded-lg p-1 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveConvId(conv.id);
                        setError(null);
                        setFailedPayload(null);
                        setSidebarOpenMobile(false);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-[12.5px] font-semibold text-[var(--text-primary)]">
                        {conv.title}
                      </p>
                      <p className="mt-0.5 truncate text-[10.5px] text-[var(--text-muted)]">
                        {conv.subjectFocus} · {conv.messages.length} msgs · {formatRelativeTime(conv.updatedAt)}
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(conv.id);
                          setRenameDraft(conv.title);
                        }}
                        aria-label="Rename conversation"
                        title="Rename"
                        className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      {chatConversations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteChatConversation(conv.id)}
                          aria-label="Delete conversation"
                          title="Delete"
                          className="rounded-md p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--color-error)]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 ss-enter">
      {/* Desktop Conversations Sidebar */}
      <aside className="hidden lg:block lg:col-span-3 ss-card rounded-3xl p-4 h-[calc(100vh-148px)] min-h-[620px] max-h-[840px]">
        {conversationsPanel}
      </aside>

      {/* Mobile Conversations Drawer */}
      {sidebarOpenMobile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Saved conversations"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpenMobile(false)}
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-2xl">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setSidebarOpenMobile(false)}
                aria-label="Close conversations"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {conversationsPanel}
          </aside>
        </div>
      )}

      {/* Main Intelligence Workspace */}
      <section className="ss-card rounded-3xl lg:col-span-9 flex flex-col h-[calc(100vh-148px)] min-h-[620px] max-h-[840px] bg-[var(--bg-surface)] overflow-hidden">
        {/* Top Header & Intelligence Controls */}
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-4 py-3.5 sm:px-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpenMobile(true)}
                aria-label="Open saved chats"
                className="ss-btn-secondary inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              >
                <PanelLeft className="h-4 w-4" />
              </button>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-contrast)]">
                <Bot className="h-4 w-4" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-editorial text-[19px] font-medium leading-none text-[var(--text-primary)] truncate">
                    StudySprint AI
                  </h2>
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      aiStatus.configured && profile.aiEnabled
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                    title={
                      aiStatus.configured && profile.aiEnabled
                        ? 'Backend Gemini service connected'
                        : 'AI unavailable or disabled'
                    }
                  />
                </div>
                <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                  Class {profile.studentClass} ({profile.board}) · {currentModelInfo.label} · {MODE_META[mode].thinkingHint}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Safe Math Verifier Toggle */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMathOpen((v) => !v);
                    setInfoOpen(false);
                  }}
                  title="Verified Math Calculator"
                  className="ss-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11.5px] font-medium"
                >
                  <Calculator className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span className="hidden sm:inline">Verify Math</span>
                </button>
                {mathOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 shadow-2xl z-40 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        Exact Math Verifier
                      </span>
                      <button
                        type="button"
                        onClick={() => setMathOpen(false)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <form onSubmit={handleMathCheck} className="flex gap-1.5">
                      <input
                        type="text"
                        value={mathExpr}
                        onChange={(e) => setMathExpr(e.target.value)}
                        placeholder="e.g. (3.6 * 5) + sqrt(144)"
                        className="ss-input flex-1 rounded-lg px-2.5 py-1.5 font-mono text-xs"
                      />
                      <button
                        type="submit"
                        disabled={mathLoading || !mathExpr.trim()}
                        className="ss-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                      >
                        =
                      </button>
                    </form>
                    {mathResult?.formatted && (
                      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                        {mathResult.formatted}
                      </div>
                    )}
                    {mathResult?.error && (
                      <p className="text-[11px] text-[var(--color-error)]">{mathResult.error}</p>
                    )}
                    <p className="text-[10.5px] text-[var(--text-muted)]">
                      Supports +, −, ×, ÷, ^, sqrt, sin/cos/tan, sind/cosd/tand, log, ln, pi, e.
                    </p>
                  </div>
                )}
              </div>

              {/* Model Info Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setInfoOpen((v) => !v);
                    setMathOpen(false);
                  }}
                  title="Model & Capability Details"
                  aria-label="Model & Capability Details"
                  className="ss-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
                {infoOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-2xl z-40 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--text-primary)]">
                        Infinity Intelligence Specs
                      </span>
                      <button
                        type="button"
                        onClick={() => setInfoOpen(false)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      {currentModelInfo.summary}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1 border-t border-[var(--border-hairline)]">
                      <span className="text-emerald-600 dark:text-emerald-400">✓ Live SSE streaming</span>
                      <span className="text-emerald-600 dark:text-emerald-400">✓ KaTeX LaTeX math</span>
                      <span className="text-emerald-600 dark:text-emerald-400">✓ Image &amp; PDF vision</span>
                      <span className="text-emerald-600 dark:text-emerald-400">✓ Math verifier</span>
                      <span className="text-[var(--text-muted)]">– Live web search off</span>
                      <span className="text-[var(--text-muted)]">– Code sandbox off</span>
                    </div>
                    {aiStatus.paidTierNote && (
                      <p className="rounded-lg bg-[var(--bg-elevated)] p-2 text-[10.5px] leading-relaxed text-[var(--text-muted)]">
                        {aiStatus.paidTierNote}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {activeConv && activeConv.messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearChatConversation(activeConv.id);
                    setError(null);
                    setFailedPayload(null);
                  }}
                  disabled={streaming}
                  className="ss-btn-secondary inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11.5px] font-medium disabled:opacity-50"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.common.clear}</span>
                </button>
              )}
            </div>
          </div>

          {/* Mode + Subject + Model Control Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Intelligence Mode Segmented Selector */}
            <div
              className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11.5px]"
              role="group"
              aria-label="Intelligence mode"
            >
              {(['foundational', 'standard', 'advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleModeChange(lvl)}
                  title={MODE_META[lvl].shortDesc}
                  className={`rounded-lg px-2.5 py-1 transition-all whitespace-nowrap ${
                    mode === lvl
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
                  }`}
                >
                  {MODE_META[lvl].label}
                </button>
              ))}
            </div>

            {/* Subject Selector */}
            <label className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: focusedSubjectObj?.color || 'var(--accent-primary)' }}
              />
              <select
                value={subjectFocus}
                onChange={(e) => handleSubjectChange(e.target.value)}
                aria-label={t.assistant.subjectFocus}
                className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
              >
                <option value="General" className="bg-[var(--bg-surface)]">
                  General (All Subjects)
                </option>
                {allSubjectOptions.map((name) => (
                  <option key={name} value={name} className="bg-[var(--bg-surface)]">
                    {name}
                  </option>
                ))}
              </select>
            </label>

            {/* Model Selector */}
            <label className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs ml-auto">
              <select
                value={selectedModel}
                onChange={(e) => handleModelChange(e.target.value as StudentProfile['aiModel'])}
                aria-label="Select AI model"
                className="bg-transparent font-mono text-[11px] font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
              >
                {modelOptions.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[var(--bg-surface)]">
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Status / Error Banner */}
        {(!aiStatus.configured || !profile.aiEnabled || error) && (
          <div className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-xl border border-amber-300/60 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="min-w-0">
                <p className="font-semibold">
                  {error
                    ? 'AI Request Issue'
                    : !profile.aiEnabled
                      ? 'External AI Disabled — Local Intelligence Active'
                      : 'Local Rule-Based Intelligence Mode'}
                </p>
                <p className="mt-0.5 leading-relaxed">
                  {error ||
                    (!profile.aiEnabled
                      ? 'External AI is turned off in Settings. Questions are answered locally using your saved study data — no external API call is made.'
                      : 'No external Gemini API key is connected. Questions are answered transparently by the built-in rule-based engine analyzing your real saved logs, revisions, and goals.')}
                </p>
              </div>
            </div>
            {failedPayload && (
              <button
                type="button"
                onClick={handleRetryFailed}
                disabled={streaming}
                className="ss-btn-secondary inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-5">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="mx-auto max-w-2xl py-6 sm:py-10 text-center space-y-5 ss-book-open">
              <div className="space-y-2.5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl shadow-[0_0_28px_rgba(107,138,253,0.22)]">
                  <BrandMark size={48} variant="aether" animated />
                </div>
                <p className="ss-eyebrow">StudySprint AI · Personal Learning Companion</p>
                <h3 className="font-editorial text-[28px] sm:text-[36px] font-medium leading-[1.12] tracking-[-0.03em] text-[var(--text-primary)]">
                  Think clearly. <span className="italic">Learn deeply.</span>
                </h3>
                <p className="mx-auto max-w-lg text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                  Ask in English, Hindi, or Hinglish — attach textbook photos or PDFs, verify equations, debug code, or get a local study report from your saved browser data.
                </p>
              </div>

              <div className="inline-flex flex-wrap items-center justify-center gap-2 text-[11.5px] text-[var(--text-muted)]">
                <span>Mode: <strong className="text-[var(--text-primary)]">{MODE_META[mode].label}</strong></span>
                <span aria-hidden="true">·</span>
                <span>{MODE_META[mode].shortDesc}</span>
              </div>

              {/* Subject-Specific Quick Suggestions */}
              {subjects.filter((s) => !s.archived).length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {subjects
                    .filter((s) => !s.archived)
                    .slice(0, 6)
                    .map((sub) => {
                      const meta = getSubjectThemeMeta(sub.name);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleSend(meta.starterPrompt, sub.name)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-all hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
                        >
                          <SubjectMotif subjectName={sub.name} color={sub.color} size={16} animated={false} />
                          <span>{sub.name}</span>
                        </button>
                      );
                    })}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2 text-left">
                {QUICK_STARTERS.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => handleSend(s.prompt, s.subject)}
                      className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                    >
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
                        <Icon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        <span>{s.label}</span>
                        <span className="ml-auto font-normal">{s.subject}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] line-clamp-2">
                        {s.prompt}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg, idx) => {
              const isLastAssistant =
                msg.role === 'assistant' && idx === activeConv.messages.length - 1;
              const isEditing = editingMsgId === msg.id;

              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="group flex flex-col items-end gap-1">
                    {isEditing ? (
                      <div className="w-full max-w-[85%] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 space-y-2">
                        <textarea
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          rows={3}
                          className="ss-input w-full rounded-xl p-2.5 text-[13px] resize-y"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMsgId(null)}
                            className="ss-btn-secondary rounded-lg px-3 py-1 text-xs font-medium"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditedMessage(msg.id)}
                            disabled={!editDraft.trim() || streaming}
                            className="ss-btn-primary rounded-lg px-3 py-1 text-xs font-semibold disabled:opacity-50"
                          >
                            Save &amp; Resubmit
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="max-w-[85%] sm:max-w-[76%] rounded-2xl rounded-br-md bg-[var(--accent-primary)] px-4 py-3 text-[13.5px] leading-relaxed text-[var(--accent-contrast)] shadow-xs">
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="mb-2 flex flex-wrap gap-1.5">
                              {msg.attachments.map((att) => (
                                <span
                                  key={att.id}
                                  className="inline-flex items-center gap-1 rounded-lg bg-black/15 px-2 py-0.5 text-[11px]"
                                >
                                  {att.mimeType.startsWith('image/') ? (
                                    <ImageIcon className="h-3 w-3" />
                                  ) : (
                                    <FileText className="h-3 w-3" />
                                  )}
                                  <span className="truncate max-w-[140px]">{att.name}</span>
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                        </div>
                        <div className="flex items-center gap-2 pr-1 text-[10.5px] text-[var(--text-muted)]">
                          <span>{formatClock(msg.createdAt)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsgId(msg.id);
                              setEditDraft(msg.content);
                            }}
                            disabled={streaming}
                            className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 hover:text-[var(--text-primary)] transition-opacity disabled:opacity-30"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/65 px-4 py-3.5 sm:px-5 sm:py-4">
                      <RichMessage content={msg.content} />
                      {msg.status === 'stopped' && (
                        <p className="mt-2 text-[11px] italic text-[var(--text-muted)]">
                          Generation was stopped early.
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10.5px] text-[var(--text-muted)]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono">
                        <span>{msg.modelUsed || selectedModel}</span>
                        <span>·</span>
                        <span className="font-sans">
                          {MODE_META[msg.mode || mode].label}
                        </span>
                        {typeof msg.latencyMs === 'number' && msg.latencyMs > 0 && (
                          <>
                            <span>·</span>
                            <span>{(msg.latencyMs / 1000).toFixed(1)}s</span>
                          </>
                        )}
                        {msg.compactedCount && msg.compactedCount > 0 ? (
                          <>
                            <span>·</span>
                            <span title={`${msg.compactedCount} older turns summarized for continuity`}>
                              {msg.compactedCount} compacted
                            </span>
                          </>
                        ) : null}
                        <span>·</span>
                        <span>{formatClock(msg.createdAt)}</span>
                      </div>

                      <div className="flex items-center gap-3 font-sans">
                        {isLastAssistant && (
                          <button
                            type="button"
                            onClick={handleRegenerateLast}
                            disabled={streaming}
                            className="inline-flex items-center gap-1 font-medium hover:text-[var(--text-primary)] disabled:opacity-40"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Regenerate</span>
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
                  </div>
                </div>
              );
            })
          )}

          {/* Live Streaming Assistant Response */}
          {streaming && (
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/80 px-4 py-3.5 sm:px-5 sm:py-4">
                  <RichMessage content={streamingText} streaming />
                </div>
                <div className="flex items-center justify-between gap-2 px-1 text-[10.5px] text-[var(--text-muted)] font-mono">
                  <span>
                    {streamingMeta?.modelUsed || selectedModel}
                    {streamingMeta?.fallbackFrom ? ` (fallback from ${streamingMeta.fallbackFrom})` : ''}
                    {' · '}
                    {streamingMeta?.thinkingLevel || MODE_META[mode].thinkingHint}
                    {' · '}
                    {elapsedSec}s
                  </span>
                  <button
                    type="button"
                    onClick={handleStop}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-sans text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Composer Area */}
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3 sm:p-4 space-y-2.5">
          {/* Attachment preview chips */}
          {pendingAttachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {pendingAttachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                >
                  {att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      className="h-6 w-6 rounded object-cover"
                    />
                  ) : (
                    <FileText className="h-4 w-4 text-[var(--text-muted)]" />
                  )}
                  <span className="max-w-[140px] truncate font-medium text-[var(--text-primary)]">
                    {att.name}
                  </span>
                  <span className="text-[10.5px] text-[var(--text-muted)]">
                    {formatBytes(att.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePendingAttachment(att.id)}
                    aria-label={`Remove ${att.name}`}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-end gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-xs focus-within:ring-2 focus-within:ring-[var(--accent-soft)]"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.txt,.md,.csv"
              onChange={handleFilesSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={streaming || pendingAttachments.length >= MAX_ATTACHMENTS}
              title="Attach textbook image, PDF, or notes (max 3 files, 4 MB each)"
              aria-label="Attach file"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-40"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={1}
              placeholder="Ask anything — math, science, coding, Hindi or Hinglish… (Shift+Enter for new line)"
              disabled={streaming}
              className="max-h-44 flex-1 resize-none bg-transparent py-2 text-[13.5px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:opacity-60"
            />

            {streaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="ss-btn-secondary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="ss-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.assistant.send}</span>
              </button>
            )}
          </form>

          <p className="px-1 text-center text-[10.5px] text-[var(--text-muted)]">
            StudySprint AI uses server-side Gemini models · No hidden web search or code execution · Verify critical exam calculations.
          </p>
        </div>
      </section>
    </div>
  );
};
