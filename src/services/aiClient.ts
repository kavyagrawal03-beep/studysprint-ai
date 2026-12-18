import { AIOnboardingAnalysis, AIPerformanceAnalysis } from '../types/studysprint';

export interface AIStatusResponse {
  configured: boolean;
  defaultModel: string;
  availableModels: string[];
  message: string;
}

const UNREACHABLE_STATUS: AIStatusResponse = {
  configured: false,
  defaultModel: 'gemini-4-hydrogen',
  availableModels: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
  message: 'Unable to reach StudySprint AI backend. Core tracking still works offline.',
};

function isJsonResponse(res: Response): boolean {
  return (res.headers.get('content-type') || '').includes('application/json');
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Network error: could not reach StudySprint AI. Check your connection and try again.');
  }

  // A static host returns index.html for unknown routes, which must not be treated as AI output.
  if (!isJsonResponse(res)) {
    throw new Error(
      res.ok ? 'StudySprint AI backend is not available on this deployment.' : `AI request failed (${res.status})`
    );
  }

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    const message = data && typeof data.error === 'string' ? data.error : `AI request failed (${res.status})`;
    throw new Error(message);
  }
  const hasPayload =
    !!data && Object.entries(data).some(([key, value]) => key !== 'model' && value !== null && value !== undefined);
  if (!hasPayload) {
    throw new Error('AI returned an incomplete response. Please try again.');
  }
  return data as T;
}

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  try {
    const res = await fetch('/api/ai/status', { cache: 'no-store' });
    if (!res.ok || !isJsonResponse(res)) return UNREACHABLE_STATUS;
    const data = (await res.json()) as Partial<AIStatusResponse>;
    if (typeof data?.configured !== 'boolean') return UNREACHABLE_STATUS;
    return { ...UNREACHABLE_STATUS, ...data };
  } catch {
    return UNREACHABLE_STATUS;
  }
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

export async function sendAssistantChat(params: {
  messages: { role: 'user' | 'assistant'; content: string }[];
  studentContext: Record<string, unknown>;
  subjectFocus: string;
  model: string;
}): Promise<{ reply: string; model: string }> {
  return postJson('/api/ai/chat', params);
}

export interface AIPlannedTaskProposal {
  title: string;
  subjectName: string;
  topic: string;
  recommendedMinutes: number;
  priority: 'high' | 'medium' | 'low';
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
    type: 'mcq' | 'true_false' | 'short' | 'long';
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
  chapter: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  count: number;
  format: string;
  model: string;
}): Promise<AIGeneratedQuiz> {
  const data = await postJson<{ quiz: AIGeneratedQuiz }>('/api/ai/generate-quiz', params);
  return data.quiz;
}

export async function evaluateSubjectiveWithAI(params: {
  prompt: string;
  rubric?: string;
  studentAnswer: string;
  maxMarks: number;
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
