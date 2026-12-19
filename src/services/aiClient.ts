import { AIOnboardingAnalysis, AIPerformanceAnalysis, PlannerSessionType, SubjectPriority } from '../types/studysprint';

export interface AIModelCatalogItem {
  id: string;
  label: string;
  tier: 'standard' | 'fast';
  summary: string;
  bestFor: string;
  supportsThinkingLevels: ('minimal' | 'low' | 'medium' | 'high')[];
  requiresPaidKey: boolean;
}

export interface AIStatusResponse {
  configured: boolean;
  defaultModel: string;
  availableModels: string[];
  modelCatalog?: AIModelCatalogItem[];
  paidTierNote?: string;
  capabilities?: {
    streaming: boolean;
    multimodalImages: boolean;
    multimodalPdf: boolean;
    latexMath: boolean;
    safeMathVerifier: boolean;
    liveWebSearch: boolean;
    codeExecutionSandbox: boolean;
  };
  message: string;
}

export interface AssistantAttachmentPayload {
  name: string;
  mimeType: string;
  data: string; // base64
}

export interface AssistantChatRequest {
  messages: { role: 'user' | 'assistant'; content: string }[];
  studentContext: Record<string, unknown>;
  subjectFocus: string;
  difficultyLevel?: 'foundational' | 'standard' | 'advanced';
  model: string;
  attachments?: AssistantAttachmentPayload[];
}

export interface StreamMetaEvent {
  modelUsed: string;
  fallbackFrom?: string;
  mode: 'foundational' | 'standard' | 'advanced';
  thinkingLevel: string;
  compactedCount: number;
  startedAt: number;
}

export interface StreamDoneEvent {
  fullText: string;
  modelUsed: string;
  mode: 'foundational' | 'standard' | 'advanced';
  compactedCount: number;
  latencyMs: number;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `AI request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  const res = await fetch('/api/ai/status');
  if (!res.ok) {
    return {
      configured: false,
      defaultModel: 'gemini-4-hydrogen',
      availableModels: ['gemini-4-hydrogen', 'gemini-helium', 'gemini-3.5-flash-lite'],
      message: 'Unable to reach StudySprint AI backend.',
    };
  }
  return res.json();
}

export async function analyzeOnboardingWithAI(params: {
  profileData: Record<string, unknown>;
  subjects: string[];
  model: string;
}): Promise<AIOnboardingAnalysis> {
  const data = await postJson<{ result: Omit<AIOnboardingAnalysis, 'generatedAt'> }>(
    '/api/ai/onboarding-analyze',
    params
  );
  return { ...data.result, generatedAt: Date.now() };
}

export async function sendAssistantChat(params: AssistantChatRequest): Promise<{
  reply: string;
  model: string;
  mode?: 'foundational' | 'standard' | 'advanced';
  compactedCount?: number;
  latencyMs?: number;
}> {
  return postJson('/api/ai/chat', params);
}

export async function streamAssistantChat(
  params: AssistantChatRequest,
  callbacks: {
    onMeta?: (meta: StreamMetaEvent) => void;
    onDelta?: (deltaText: string) => void;
    onDone?: (done: StreamDoneEvent) => void;
  },
  signal?: AbortSignal
): Promise<StreamDoneEvent> {
  const res = await fetch('/api/ai/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal,
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson?.error || `Streaming AI request failed (${res.status})`);
  }
  if (!res.body) {
    throw new Error('Streaming response body was unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';
  let donePayload: StreamDoneEvent | null = null;
  let metaModel = params.model;
  let metaMode: 'foundational' | 'standard' | 'advanced' = params.difficultyLevel || 'standard';
  let metaCompacted = 0;

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split('\n');
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawData) as Record<string, unknown>;
    } catch {
      return;
    }

    if (eventName === 'meta') {
      const m = parsed as unknown as StreamMetaEvent;
      metaModel = m.modelUsed || metaModel;
      metaMode = m.mode || metaMode;
      metaCompacted = m.compactedCount || 0;
      callbacks.onMeta?.(m);
    } else if (eventName === 'delta') {
      const t = typeof parsed.text === 'string' ? parsed.text : '';
      if (t) {
        accumulated += t;
        callbacks.onDelta?.(t);
      }
    } else if (eventName === 'done') {
      const d = parsed as unknown as StreamDoneEvent;
      donePayload = {
        fullText: d.fullText || accumulated,
        modelUsed: d.modelUsed || metaModel,
        mode: d.mode || metaMode,
        compactedCount: d.compactedCount ?? metaCompacted,
        latencyMs: d.latencyMs ?? 0,
      };
      callbacks.onDone?.(donePayload);
    } else if (eventName === 'error') {
      throw new Error(typeof parsed.message === 'string' ? parsed.message : 'Streaming AI error.');
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let sepIdx = buffer.indexOf('\n\n');
    while (sepIdx !== -1) {
      const block = buffer.slice(0, sepIdx).trim();
      buffer = buffer.slice(sepIdx + 2);
      if (block) processBlock(block);
      sepIdx = buffer.indexOf('\n\n');
    }
  }

  if (buffer.trim()) {
    processBlock(buffer.trim());
  }

  return (
    donePayload || {
      fullText: accumulated,
      modelUsed: metaModel,
      mode: metaMode,
      compactedCount: metaCompacted,
      latencyMs: 0,
    }
  );
}

export async function evaluateSafeMath(expression: string): Promise<{
  expression: string;
  value: number;
  formatted: string;
}> {
  return postJson('/api/ai/eval-math', { expression });
}

export interface AIPlannedTaskProposal {
  title: string;
  subjectName: string;
  topic: string;
  recommendedMinutes: number;
  priority: SubjectPriority;
  learningObjective: string;
  revisionRequirement: string;
  dayOffset: number;
  rationale: string;
}

export interface AIStudyPlanResponse {
  summary: string;
  reasoning: string;
  dataUsed: string[];
  missingInfo: string;
  tasks: AIPlannedTaskProposal[];
}

export async function generateAIStudyPlan(params: {
  context: Record<string, unknown>;
  timeframe: 'daily' | 'weekly' | 'monthly';
  model: string;
}): Promise<AIStudyPlanResponse> {
  const data = await postJson<{ plan: AIStudyPlanResponse }>('/api/ai/study-plan', params);
  return data.plan;
}

export interface AIAdvancedDailySession {
  dayOffset: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  chapter?: string;
  topic: string;
  durationMinutes: number;
  priority: SubjectPriority;
  sessionType: PlannerSessionType;
  isBreak: boolean;
  reason: string;
}

export interface AIAdvancedPlanResponse {
  title: string;
  summary: string;
  reasoning: string;
  dataUsed: string[];
  missingInfo: string;
  subjectAllocations: {
    subjectName: string;
    plannedMinutes: number;
    priority: SubjectPriority;
    reason: string;
  }[];
  dailySessions: AIAdvancedDailySession[];
}

export async function generateAdvancedStudyPlanWithAI(params: {
  context: Record<string, unknown>;
  horizon: 'daily' | 'weekly' | 'monthly' | 'goal';
  goalTitle?: string;
  model: string;
}): Promise<AIAdvancedPlanResponse> {
  const data = await postJson<{ plan: AIAdvancedPlanResponse }>('/api/ai/advanced-study-plan', params);
  return data.plan;
}

export interface AIAdaptiveRebalanceResponse {
  summary: string;
  reasoning: string;
  suggestedSessions: Omit<AIAdvancedDailySession, 'isBreak' | 'chapter'>[];
}

export async function requestAdaptiveRebalanceWithAI(params: {
  missedSessions: unknown[];
  pendingHomework: unknown[];
  upcomingExams: unknown[];
  profileSummary: Record<string, unknown>;
  language?: string;
  model: string;
}): Promise<AIAdaptiveRebalanceResponse> {
  const data = await postJson<{ rebalance: AIAdaptiveRebalanceResponse }>('/api/ai/adaptive-rebalance', params);
  return data.rebalance;
}

export async function analyzePerformanceWithAI(params: {
  snapshot: Record<string, unknown>;
  model: string;
}): Promise<AIPerformanceAnalysis> {
  const data = await postJson<{ analysis: Omit<AIPerformanceAnalysis, 'generatedAt'> }>(
    '/api/ai/analyze-performance',
    params
  );
  return { ...data.analysis, generatedAt: Date.now() };
}

export interface AIGeneratedQuiz {
  title: string;
  questions: {
    type: 'mcq' | 'true_false' | 'fill_blank' | 'short' | 'numerical' | 'long';
    subjectName?: string;
    chapter?: string;
    topic?: string;
    prompt: string;
    options?: string[];
    correctIndex?: number;
    answerKey?: string;
    explanation: string;
    marks: number;
  }[];
}

export async function generateQuizWithAI(params: {
  studentClass: string;
  board: string;
  subjectName: string;
  subjectsList?: string[];
  chapter: string;
  chapters?: string[];
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  count: number;
  format: string;
  questionTypes?: string[];
  testMode?: string;
  durationMinutes?: number;
  targetTotalMarks?: number;
  avoidPrompts?: string[];
  performanceHint?: string;
  language?: string;
  model: string;
}): Promise<AIGeneratedQuiz> {
  const data = await postJson<{ quiz: AIGeneratedQuiz }>('/api/ai/generate-quiz', params);
  return data.quiz;
}

export async function recommendQuizSubjectWithAI(params: {
  snapshot: Record<string, unknown>;
  studentClass: string;
  board: string;
  language?: string;
  model: string;
}): Promise<{
  subjectName: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  reason: string;
}> {
  const data = await postJson<{
    recommendation: {
      subjectName: string;
      topic: string;
      difficulty: 'easy' | 'medium' | 'hard';
      reason: string;
    };
  }>('/api/ai/recommend-quiz-subject', params);
  return data.recommendation;
}

export async function generateMarksheetRemarkWithAI(params: {
  marksheetSnapshot: Record<string, unknown>;
  studentClass: string;
  board: string;
  language?: string;
  model: string;
}): Promise<{
  teacherRemark: string;
  strengths: string[];
  areasToImprove: string[];
  topicsMastered: string[];
  topicsNeedingRevision: string[];
  recommendedNextSteps: string[];
}> {
  const data = await postJson<{
    remark: {
      teacherRemark: string;
      strengths: string[];
      areasToImprove: string[];
      topicsMastered: string[];
      topicsNeedingRevision: string[];
      recommendedNextSteps: string[];
    };
  }>('/api/ai/marksheet-remark', params);
  return data.remark;
}

export async function evaluateSubjectiveWithAI(params: {
  prompt: string;
  rubric?: string;
  studentAnswer: string;
  maxMarks: number;
  language?: string;
  model: string;
}): Promise<{
  suggestedMarks: number;
  strengths: string;
  gaps: string;
  limitationNote: string;
}> {
  const data = await postJson<{
    feedback: { suggestedMarks: number; strengths: string; gaps: string; limitationNote: string };
  }>('/api/ai/evaluate-subjective', params);
  return data.feedback;
}

export async function assistNotesWithAI(params: {
  action: 'summarize' | 'explain' | 'revision_notes' | 'extract_concepts' | 'flashcards' | 'practice_questions';
  noteTitle: string;
  noteText: string;
  studentClass: string;
  language?: string;
  model: string;
}): Promise<{
  heading: string;
  bodyMarkdown: string;
  keyConcepts: string[];
  flashcards: { front: string; back: string }[];
}> {
  const data = await postJson<{
    assist: {
      heading: string;
      bodyMarkdown: string;
      keyConcepts: string[];
      flashcards: { front: string; back: string }[];
    };
  }>('/api/ai/notes-assist', params);
  return data.assist;
}

export async function coachRevisionsWithAI(params: {
  revisionSnapshot: Record<string, unknown>;
  topicForCards: string;
  subjectName: string;
  studentClass: string;
  language?: string;
  model: string;
}): Promise<{
  recommendations: {
    topic: string;
    priority: string;
    masteryEstimate: string;
    uncertaintyNote: string;
    reason: string;
  }[];
  flashcards: { front: string; back: string }[];
}> {
  const data = await postJson<{
    coach: {
      recommendations: {
        topic: string;
        priority: string;
        masteryEstimate: string;
        uncertaintyNote: string;
        reason: string;
      }[];
      flashcards: { front: string; back: string }[];
    };
  }>('/api/ai/revision-coach', params);
  return data.coach;
}

export async function generateExamPrepPlanWithAI(params: {
  examName: string;
  subjectName: string;
  examDate: string;
  syllabusHint: string;
  studentClass: string;
  board: string;
  language?: string;
  model: string;
}): Promise<{
  chapters: { name: string; priority: SubjectPriority; notes: string }[];
  recommendations: string[];
}> {
  const data = await postJson<{
    roadmap: {
      chapters: { name: string; priority: SubjectPriority; notes: string }[];
      recommendations: string[];
    };
  }>('/api/ai/exam-prep-plan', params);
  return data.roadmap;
}

export async function breakdownHomeworkWithAI(params: {
  title: string;
  subjectName: string;
  chapter: string;
  description: string;
  studentClass: string;
  language?: string;
  model: string;
}): Promise<{ steps: string[]; strategyTip: string }> {
  const data = await postJson<{ breakdown: { steps: string[]; strategyTip: string } }>(
    '/api/ai/homework-breakdown',
    params
  );
  return data.breakdown;
}

export async function fetchSubjectIntelligenceWithAI(params: {
  subjectSnapshot: Record<string, unknown>;
  studentClass: string;
  board: string;
  language?: string;
  model: string;
}): Promise<{
  assessment: string;
  chapterPriorities: string[];
  studyTips: string[];
  missingDataNote: string;
}> {
  const data = await postJson<{
    intelligence: {
      assessment: string;
      chapterPriorities: string[];
      studyTips: string[];
      missingDataNote: string;
    };
  }>('/api/ai/subject-intelligence', params);
  return data.intelligence;
}

export interface AIMistakeCoaching {
  conceptGap: string;
  whyItHappens: string;
  stepByStepFix: string[];
  memoryHook: string;
  practiceTip: string;
}

export async function fetchMistakeCoachWithAI(params: {
  mistake: Record<string, unknown>;
  studentContext: Record<string, unknown>;
  model: string;
}): Promise<AIMistakeCoaching> {
  const data = await postJson<{ coaching: AIMistakeCoaching }>('/api/ai/mistake-coach', params);
  return data.coaching;
}

export interface AICareerPathway {
  title: string;
  streamFit: string;
  whyItFits: string;
  coreSubjects: string[];
  starterSkills: string[];
  firstStepThisMonth: string;
}

export interface AICareerExplorationResponse {
  summary: string;
  pathways: AICareerPathway[];
  guidanceNote: string;
}

export async function exploreCareersWithAI(params: {
  studentProfile: Record<string, unknown>;
  focusQuestion?: string;
  model: string;
}): Promise<AICareerExplorationResponse> {
  const data = await postJson<{ exploration: AICareerExplorationResponse }>('/api/ai/career-explore', params);
  return data.exploration;
}

