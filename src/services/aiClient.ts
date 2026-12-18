import { AIOnboardingAnalysis, AIPerformanceAnalysis, PlannerSessionType, SubjectPriority } from '../types/studysprint';

export interface AIStatusResponse {
  configured: boolean;
  defaultModel: string;
  availableModels: string[];
  message: string;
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
      availableModels: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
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

export async function sendAssistantChat(params: {
  messages: { role: 'user' | 'assistant'; content: string }[];
  studentContext: Record<string, unknown>;
  subjectFocus: string;
  difficultyLevel?: 'foundational' | 'standard' | 'advanced';
  model: string;
}): Promise<{ reply: string; model: string }> {
  return postJson('/api/ai/chat', params);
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

