export type ThemeMode = 'dark' | 'amoled' | 'light';
export type ThemeColorId =
  | 'aether'
  | 'mono'
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'rose'
  | 'amber'
  | 'cyan'
  | 'slate'
  | 'custom';

export type NavSection =
  | 'dashboard'
  | 'assistant'
  | 'planner'
  | 'history'
  | 'subjects'
  | 'notes'
  | 'revisions'
  | 'tests'
  | 'daily-quiz'
  | 'test-history'
  | 'marksheets'
  | 'mistakes'
  | 'test-analytics'
  | 'homework'
  | 'exams'
  | 'calendar'
  | 'analytics'
  | 'achievements'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'timetable'
  | 'learning'
  | 'periodic-table'
  | 'worksheets'
  | 'focus'
  | 'calculator'
  | 'dsa';

export type SubjectPriority = 'high' | 'medium' | 'low';

export interface SubjectItem {
  id: string;
  name: string;
  color: string;
  priority: SubjectPriority;
  topics: string[];
  chapters?: string[];
  confidenceRating?: number; // 1..5 self baseline
  archived: boolean;
}

export interface AIOnboardingAnalysis {
  interpretedGoal: string;
  recommendedWeeklyHours: number;
  subjectPriorities: {
    subjectName: string;
    priority: SubjectPriority;
    recommendedWeeklyMinutes: number;
    reason: string;
  }[];
  starterPlan: {
    title: string;
    subjectName: string;
    topic: string;
    recommendedMinutes: number;
    priority: SubjectPriority;
    learningObjective: string;
    revisionRequirement: string;
    dayOffset: number;
  }[];
  reasoning: string;
  missingInformation: string;
  nextSteps: string[];
  generatedAt: number;
}

export interface AIPerformanceAnalysis {
  recordedFacts: string[];
  aiInterpretations: string[];
  neglectedSubjects: string[];
  nextStepRecommendations: {
    recommendation: string;
    why: string;
    dataBasis: string;
    nextAction: string;
  }[];
  missingDataNotice: string;
  generatedAt: number;
}

export interface GradeBand {
  label: string;
  minPercent: number;
  remark: string;
  colorHex: string;
}

export type AvatarStyle = 'scholar' | 'creator' | 'explorer' | 'minimal' | 'athlete';
export type AvatarHairStyle = 'short' | 'wavy' | 'bob' | 'spiky' | 'curly' | 'bun' | 'parted';
export type AvatarFaceStyle = 'oval' | 'round' | 'angular';
export type AvatarEyeStyle = 'classic' | 'cheerful' | 'focused' | 'wink' | 'sparkle';
export type AvatarClothingStyle = 'hoodie' | 'blazer' | 'tshirt' | 'sweater' | 'collared';
export type AvatarAccessory = 'none' | 'glasses' | 'round_glasses' | 'headphones' | 'cap' | 'headband';
export type AvatarTheme = 'sky' | 'indigo' | 'emerald' | 'sunset' | 'violet' | 'mint';
export type AvatarFrameShape = 'circle' | 'rounded_square' | 'hexagon' | 'shield';

export interface AvatarConfig {
  style: AvatarStyle;
  skinColor: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  faceStyle: AvatarFaceStyle;
  eyes: AvatarEyeStyle;
  clothing: AvatarClothingStyle;
  clothingColor: string;
  accessory: AvatarAccessory;
  bgColor: string;
  avatarTheme: AvatarTheme;
  frameShape: AvatarFrameShape;
}

export type ExplanationStyle =
  | 'step_by_step'
  | 'conceptual_first'
  | 'example_driven'
  | 'exam_oriented'
  | 'socratic';

export type LearningFormatPreference = 'examples' | 'diagrams' | 'step-by-step' | 'short-notes';

export interface StudentProfile {
  name: string;
  preferredName?: string;
  email?: string;
  authProvider?: 'google' | 'email' | 'guest';
  age?: number;
  studentClass: '6' | '7' | '8' | '9' | '10' | '11' | '12';
  board: string;
  school: string;
  schoolName?: string;
  section?: string;
  rollNumber?: string;
  academicSession?: string;
  gradingScale?: GradeBand[];
  avatarId: string;
  avatarConfig?: AvatarConfig;
  avatarDataUrl?: string;
  bio?: string;
  academicGoals: string;
  targetExaminations: string;
  careerAspirations: string;
  favouriteSubject?: string;
  mostDifficultSubject?: string;
  subjectToImprove?: string;
  strongTopics?: string[];
  strugglingTopics?: string[];
  strongSubjects: string[];
  weakSubjects: string[];
  difficultChapters?: string;
  difficultChaptersList?: string[];
  currentPerformance: string;
  dailyAvailableHours: number;
  preferredStudyTimings: string;
  schoolTimings?: string;
  schoolStartTime?: string;
  schoolEndTime?: string;
  tuitionTimings?: string;
  tuitionStartTime?: string;
  tuitionEndTime?: string;
  sleepTimings?: string;
  sleepStartTime?: string;
  sleepEndTime?: string;
  breakPreferences?: string;
  homeworkLoad?: string;
  upcomingExamsNote: string;
  personalChallenges: string;
  studyChallenges?: string[];
  language: 'English' | 'Hindi' | 'Hinglish';
  preferredExplanationStyle?: ExplanationStyle;
  learningFormats?: LearningFormatPreference[];
  studyPreferences: string;
  improvementAreas: string[];
  interests: string[];
  weeklyGoalHours: number;
  onboardingCompleted: boolean;
  onboardingLastStep?: number;
  onboardingCompletedAt?: string;
  notificationsEnabled: boolean;
  browserNotificationsEnabled: boolean;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  defaultRevisionIntervals: number[];
  aiEnabled: boolean;
  aiModel: 'gemini-4-hydrogen' | 'gemini-helium' | 'gemini-3.5-flash-lite';
  aiProfileAnalysis?: AIOnboardingAnalysis;
  soundEffectsEnabled?: boolean;
}

export interface StudyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  subjectName: string;
  chapter?: string;
  topic: string;
  minutes: number;
  startTime?: string; // HH:MM
  endTime?: string; // HH:MM
  activityType?: 'study' | 'practice';
  confidence: number; // 1..5
  source: 'manual' | 'focus';
  notes?: string;
  isSample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export type PlannerSessionType = 'new_learning' | 'revision' | 'homework' | 'practice' | 'exam_prep';

export interface PlannerTask {
  id: string;
  title: string;
  subjectId: string;
  topic: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  priority: SubjectPriority;
  plannedMinutes: number;
  completed: boolean;
  completedAt?: number;
  sessionType?: PlannerSessionType;
  learningObjective?: string;
  revisionRequirement?: string;
  aiGenerated?: boolean;
  isSample?: boolean;
  createdAt: number;
}

export interface DailyScheduleSession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  subjectId: string;
  subjectName: string;
  chapter?: string;
  topic: string;
  durationMinutes: number;
  priority: SubjectPriority;
  sessionType: PlannerSessionType;
  isBreak: boolean;
  completed: boolean;
  completedAt?: number;
  aiGenerated?: boolean;
  reason?: string;
  notes?: string;
}

export interface SubjectTimeAllocation {
  subjectId: string;
  subjectName: string;
  plannedMinutes: number;
  priority: SubjectPriority;
  reason: string;
}

export interface StudyPlanRecord {
  id: string;
  title: string;
  horizon: 'daily' | 'weekly' | 'monthly' | 'goal';
  goalTitle?: string;
  startDate: string;
  endDate: string;
  subjectAllocations: SubjectTimeAllocation[];
  summary: string;
  reasoning: string;
  dataUsed: string[];
  missingInfo: string;
  aiGenerated: boolean;
  createdAt: number;
}

export interface HomeworkSubtask {
  id: string;
  text: string;
  done: boolean;
}

export interface HomeworkItem {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  chapter: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  priority: SubjectPriority;
  completed: boolean;
  completedAt?: number;
  subtasks?: HomeworkSubtask[];
  isSample?: boolean;
  createdAt: number;
}

export interface ExamPrepChapter {
  id: string;
  name: string;
  completed: boolean;
  revised: boolean;
  priority: SubjectPriority;
  notes?: string;
}

export interface ExamPrepPlan {
  id: string;
  examName: string;
  subjectId: string;
  subjectName: string;
  examDate: string; // YYYY-MM-DD
  chapters: ExamPrepChapter[];
  notes?: string;
  aiRecommendations?: string[];
  isSample?: boolean;
  createdAt: number;
}

export interface TimetableSlot {
  id: string;
  dayOfWeek: number; // 0 = Mon .. 6 = Sun
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  subjectId: string;
  topic: string;
  isBreak: boolean;
  notes?: string;
}

export type NotePageLayout = 'standard' | 'cornell' | 'grid' | 'lined' | 'dotted';

export type CanvasShapeType =
  | 'line'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'heart';

export interface CanvasPoint {
  x: number;
  y: number;
  pressure?: number;
}

export interface CanvasObject {
  id: string;
  kind: 'freehand' | 'shape' | 'text';
  shapeType?: CanvasShapeType;
  points?: CanvasPoint[];
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity?: number;
  text?: string;
  fontSize?: number;
  locked?: boolean;
}

export interface NotePage {
  id: string;
  htmlContent: string;
  drawingDataUrl?: string;
  drawingObjects?: CanvasObject[];
  layout: NotePageLayout;
}

export interface NoteDocument {
  id: string;
  title: string;
  folder: string;
  subjectId?: string;
  chapter?: string;
  pinned?: boolean;
  bookmarked?: boolean;
  pages: NotePage[];
  createdAt: number;
  updatedAt: number;
}

export type TopicMasteryState =
  | 'not_started'
  | 'in_progress'
  | 'practised'
  | 'completed'
  | 'needs_revision';

export interface LearningProgressRecord {
  topicId: string;
  completed: boolean;
  bookmarked: boolean;
  practicedScore?: number;
  state: TopicMasteryState;
  updatedAt: number;
}

export type QuestionType = 'mcq' | 'true_false' | 'fill_blank' | 'short' | 'numerical' | 'long';

export type TestMode =
  | 'subject'
  | 'chapter'
  | 'topic'
  | 'full_syllabus'
  | 'mixed_subject'
  | 'practice'
  | 'timed';

export interface AssessmentQuestion {
  id: string;
  subjectId: string;
  chapter?: string;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  answerKey?: string;
  numericTolerance?: number;
  explanation?: string;
  marks: number;
}

export interface MarksheetInsight {
  teacherRemark: string;
  strengths: string[];
  areasToImprove: string[];
  topicsMastered: string[];
  topicsNeedingRevision: string[];
  recommendedNextSteps: string[];
  generatedAt: number;
  aiGenerated: boolean;
}

export interface ExamAttempt {
  id: string;
  submittedAt: number;
  answers: Record<string, string | number>;
  manualMarks: Record<string, number>;
  autoMarks: number;
  totalMarksAwarded: number;
  maxMarks: number;
  timeSpentSeconds: number;
  questionTimesSeconds?: Record<string, number>;
  flaggedQuestionIds?: string[];
  autoSubmitted?: boolean;
  marksheetInsight?: MarksheetInsight;
}

export interface ExamRecord {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  totalMarks: number;
  isFridayCombined: boolean;
  testMode?: TestMode;
  difficulty?: 'easy' | 'medium' | 'hard';
  selectedChapters?: string[];
  coveredChapters?: string[];
  excludedChapters?: string[];
  randomizedOrder?: boolean;
  isSample?: boolean;
  aiGenerated?: boolean;
  subjectAllocations: { subjectId: string; maxMarks: number }[];
  questions: AssessmentQuestion[];
  attempts: ExamAttempt[];
  createdAt: number;
}

export interface DailyQuizAttempt {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: number;
  mode: 'quick' | 'standard' | 'challenge';
  style: 'topic' | 'mixed';
  subjectId: string;
  subjectName: string;
  topic: string;
  aiRecommendedSubject?: boolean;
  containsRepeatedFallback?: boolean;
  questions: AssessmentQuestion[];
  answers: Record<string, string | number>;
  scoreMarks: number;
  maxMarks: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  accuracyPercent: number;
  timeSpentSeconds: number;
}

export interface MistakeEntry {
  id: string;
  source: 'test' | 'daily_quiz';
  sourceTitle: string;
  subjectId: string;
  subjectName: string;
  chapter?: string;
  topic?: string;
  question: AssessmentQuestion;
  studentAnswer: string | number | undefined;
  recordedAt: number;
  retryCount: number;
  mastered: boolean;
  masteredAt?: number;
}

export interface WorksheetAttempt {
  id: string;
  submittedAt: number;
  answers: Record<string, string | number>;
  autoMarks: number;
  gradableMaxMarks: number;
}

export interface WorksheetRecord {
  id: string;
  title: string;
  subjectId: string;
  topic: string;
  isSample: boolean;
  questions: AssessmentQuestion[];
  attempts: WorksheetAttempt[];
  createdAt: number;
}

export interface FlashcardItem {
  id: string;
  subjectId?: string;
  topic: string;
  front: string;
  back: string;
  aiGenerated?: boolean;
  createdAt: number;
}

export interface RevisionHistoryItem {
  date: string;
  stageIndex: number;
  confidence: number;
  completedAt: number;
}

export interface RevisionItem {
  id: string;
  subjectId: string;
  topic: string;
  stageIndex: number;
  intervals: number[];
  nextDueDate: string; // YYYY-MM-DD
  completed: boolean;
  history: RevisionHistoryItem[];
  isSample?: boolean;
  createdAt: number;
}

export interface FocusSessionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  mode: 'focus' | 'shortBreak' | 'longBreak';
  durationMinutes: number;
  subjectId?: string;
  topic?: string;
  completedAt: number;
}

export interface DsaProgressRecord {
  topicId: string;
  completed: boolean;
  solvedExercises: string[];
  notes: string;
  updatedAt: number;
}

export type AssistantIntelligenceMode = 'foundational' | 'standard' | 'advanced';

export interface ChatAttachmentMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  modelUsed?: string;
  mode?: AssistantIntelligenceMode;
  latencyMs?: number;
  compactedCount?: number;
  status?: 'complete' | 'stopped' | 'error';
  errorMessage?: string;
  attachments?: ChatAttachmentMeta[];
}

export interface ChatConversation {
  id: string;
  title: string;
  subjectFocus: string;
  mode?: AssistantIntelligenceMode;
  model?: 'gemini-4-hydrogen' | 'gemini-helium' | 'gemini-3.5-flash-lite';
  messages: ChatMessage[];
  updatedAt: number;
  createdAt: number;
}

export interface SmartAlert {
  id: string;
  type: 'warning' | 'info' | 'success' | 'danger';
  title: string;
  message: string;
  ruleExplanation: string;
  actionLabel?: string;
  targetSection?: NavSection;
}

export interface StudySprintBackup {
  schemaVersion: number;
  exportedAt: string;
  theme: ThemeMode;
  profile: StudentProfile;
  subjects: SubjectItem[];
  studyLogs: StudyEntry[];
  plannerTasks: PlannerTask[];
  dailySessions?: DailyScheduleSession[];
  studyPlans?: StudyPlanRecord[];
  homeworkItems?: HomeworkItem[];
  examPrepPlans?: ExamPrepPlan[];
  timetableSlots: TimetableSlot[];
  notesDocs: NoteDocument[];
  learningProgress: LearningProgressRecord[];
  exams: ExamRecord[];
  worksheets: WorksheetRecord[];
  revisions: RevisionItem[];
  focusSessions: FocusSessionRecord[];
  dsaProgress: DsaProgressRecord[];
  chatConversations?: ChatConversation[];
  flashcards?: FlashcardItem[];
  dailyQuizAttempts?: DailyQuizAttempt[];
  mistakeNotebook?: MistakeEntry[];
  dismissedAlerts: string[];
}
