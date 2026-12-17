export type ThemeMode = 'dark' | 'amoled' | 'light';

export type NavSection =
  | 'dashboard'
  | 'assistant'
  | 'planner'
  | 'timetable'
  | 'learning'
  | 'notes'
  | 'periodic-table'
  | 'tests'
  | 'worksheets'
  | 'revisions'
  | 'focus'
  | 'calculator'
  | 'dsa'
  | 'analytics'
  | 'profile'
  | 'settings';

export type SubjectPriority = 'high' | 'medium' | 'low';

export interface SubjectItem {
  id: string;
  name: string;
  color: string;
  priority: SubjectPriority;
  topics: string[];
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

export interface StudentProfile {
  name: string;
  studentClass: '9' | '10' | '11' | '12';
  board: string;
  school: string;
  avatarId: string;
  academicGoals: string;
  targetExaminations: string;
  careerAspirations: string;
  strongSubjects: string[];
  weakSubjects: string[];
  currentPerformance: string;
  dailyAvailableHours: number;
  preferredStudyTimings: string;
  upcomingExamsNote: string;
  personalChallenges: string;
  language: 'English' | 'Hindi';
  studyPreferences: string;
  improvementAreas: string[];
  interests: string[];
  weeklyGoalHours: number;
  onboardingCompleted: boolean;
  notificationsEnabled: boolean;
  browserNotificationsEnabled: boolean;
  defaultRevisionIntervals: number[];
  aiEnabled: boolean;
  aiModel: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  aiProfileAnalysis?: AIOnboardingAnalysis;
}

export interface StudyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  subjectName: string;
  topic: string;
  minutes: number;
  confidence: number; // 1..5
  source: 'manual' | 'focus';
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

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
  learningObjective?: string;
  revisionRequirement?: string;
  aiGenerated?: boolean;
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

export type NotePageLayout = 'standard' | 'cornell' | 'grid' | 'lined';

export interface NotePage {
  id: string;
  htmlContent: string;
  drawingDataUrl?: string;
  layout: NotePageLayout;
}

export interface NoteDocument {
  id: string;
  title: string;
  folder: string;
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

export type QuestionType = 'mcq' | 'true_false' | 'short' | 'long';

export interface AssessmentQuestion {
  id: string;
  subjectId: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  answerKey?: string;
  explanation?: string;
  marks: number;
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
}

export interface ExamRecord {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  totalMarks: number;
  isFridayCombined: boolean;
  isSample?: boolean;
  aiGenerated?: boolean;
  subjectAllocations: { subjectId: string; maxMarks: number }[];
  questions: AssessmentQuestion[];
  attempts: ExamAttempt[];
  createdAt: number;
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

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
}

export interface ChatConversation {
  id: string;
  title: string;
  subjectFocus: string;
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
  dismissedAlerts: string[];
}
