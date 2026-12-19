import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AIPerformanceAnalysis,
  ChatConversation,
  ChatMessage,
  DailyQuizAttempt,
  DailyScheduleSession,
  DsaProgressRecord,
  ExamAttempt,
  ExamPrepPlan,
  ExamRecord,
  FlashcardItem,
  FocusSessionRecord,
  HomeworkItem,
  LearningProgressRecord,
  MarksheetInsight,
  MistakeEntry,
  NavSection,
  NoteDocument,
  PlannerTask,
  RevisionItem,
  SmartAlert,
  StudentProfile,
  StudyEntry,
  StudyPlanRecord,
  StudySprintBackup,
  SubjectItem,
  ThemeMode,
  TimetableSlot,
  TopicMasteryState,
  WorksheetAttempt,
  WorksheetRecord,
} from '../types/studysprint';
import { addDays, getTodayStr, parseLocalDate } from '../utils/date';
import { sanitizeCsvCell, sanitizeRichHtml } from '../utils/htmlSanitizer';
import {
  clearGuestSession,
  clearOnboardingDraftRaw,
  clearWorkspaceStorage,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_PROFILE,
  DEFAULT_SUBJECTS,
  downloadTextFile,
  ensureActiveGuestSession,
  generateId,
  getActiveGuestSessionId,
  getInitialSidebarCollapsed,
  getInitialTheme,
  getOrCreateGuestId,
  isGuestOnboardingCompleteInSession,
  loadWorkspaceFromStorage,
  markGuestOnboardingCompleteInSession,
  PersistedWorkspaceState,
  saveSidebarCollapsed,
  saveThemePreference,
  saveWelcomeDismissed,
  saveWorkspaceToStorage,
  startNewGuestSession,
  validateBackupPayload,
} from '../utils/storage';
import { getPathForSection, normalizePathname, resolveRouteFromPath } from '../utils/routing';
import {
  computeBadges,
  computeMonthlyMinutes,
  computeRevisionStreak,
  computeStrongestSubject,
  computeStudyStreak,
  computeSubjectStats,
  computeTodayMinutes,
  computeWeakestSubjects,
  computeWeeklyProgress,
  generateSmartAlerts,
  generateStudyBalanceObservations,
  SubjectStats,
  WeakestSubjectResult,
} from '../utils/analytics';
import { SAMPLE_EXAMS, SAMPLE_WORKSHEETS } from '../data/learningData';
import { AIStatusResponse, analyzePerformanceWithAI, fetchAIStatus } from '../services/aiClient';
import {
  AuthUser,
  hasFirebaseConfig,
  initAuthListener,
  signInWithGoogle,
  signOutGoogle,
} from '../services/authClient';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface StudyEntryInput {
  date: string;
  subjectId: string;
  chapter?: string;
  topic: string;
  minutes: number;
  startTime?: string;
  endTime?: string;
  activityType?: 'study' | 'practice';
  confidence: number;
  source?: 'manual' | 'focus';
  notes?: string;
  allowDuplicate?: boolean;
}

export type StartupPhase = 'initializing' | 'restoring' | 'ready' | 'error';

interface StudyContextValue {
  hydrated: boolean;
  startupPhase: StartupPhase;
  initError: string | null;
  storageWarning: string | null;
  dismissStorageWarning: () => void;
  retryInitialization: () => void;
  guestId: string;
  notFoundPath: string | null;
  clearNotFound: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  globalSearch: string;
  setGlobalSearch: (v: string) => void;

  // Authentication & Session-Scoped Onboarding
  authUser: AuthUser | null;
  authLoading: boolean;
  firebaseAuthAvailable: boolean;
  guestSessionId: string | null;
  welcomeOpen: boolean;
  setWelcomeOpen: (v: boolean) => void;
  continueAsGuest: () => void;
  signInGoogle: () => Promise<boolean>;
  logoutAccount: () => Promise<void>;
  endGuestSession: () => void;

  // Browser Fullscreen API
  isFullscreen: boolean;
  toggleFullscreen: () => Promise<void>;

  aiStatus: AIStatusResponse;
  refreshAIStatus: () => Promise<void>;
  aiPerformanceAnalysis: AIPerformanceAnalysis | null;
  aiPerformanceLoading: boolean;
  aiPerformanceError: string | null;
  runAIPerformanceAnalysis: () => Promise<void>;

  profile: StudentProfile;
  updateProfile: (patch: Partial<StudentProfile>) => void;
  subjects: SubjectItem[];
  addSubject: (data: Omit<SubjectItem, 'id' | 'archived'>) => SubjectItem;
  updateSubject: (id: string, patch: Partial<SubjectItem>) => void;
  deleteSubject: (id: string) => void;

  studyLogs: StudyEntry[];
  addStudyEntry: (input: StudyEntryInput) => { ok: boolean; error?: string; duplicateWarning?: boolean };
  updateStudyEntry: (id: string, input: StudyEntryInput) => { ok: boolean; error?: string };
  deleteStudyEntry: (id: string) => void;

  plannerTasks: PlannerTask[];
  addPlannerTask: (task: Omit<PlannerTask, 'id' | 'createdAt' | 'completed'>) => void;
  updatePlannerTask: (id: string, patch: Partial<PlannerTask>) => void;
  togglePlannerTask: (id: string) => void;
  deletePlannerTask: (id: string) => void;

  dailySessions: DailyScheduleSession[];
  addDailySession: (session: Omit<DailyScheduleSession, 'id'>) => DailyScheduleSession;
  addDailySessionsBatch: (sessions: Omit<DailyScheduleSession, 'id'>[], replaceDates?: string[]) => void;
  updateDailySession: (id: string, patch: Partial<DailyScheduleSession>) => void;
  toggleDailySessionComplete: (id: string) => void;
  deleteDailySession: (id: string) => void;

  studyPlans: StudyPlanRecord[];
  addStudyPlan: (plan: Omit<StudyPlanRecord, 'id' | 'createdAt'>) => StudyPlanRecord;
  deleteStudyPlan: (id: string) => void;

  homeworkItems: HomeworkItem[];
  addHomeworkItem: (item: Omit<HomeworkItem, 'id' | 'createdAt' | 'completed'>) => HomeworkItem;
  updateHomeworkItem: (id: string, patch: Partial<HomeworkItem>) => void;
  toggleHomeworkComplete: (id: string) => void;
  deleteHomeworkItem: (id: string) => void;

  examPrepPlans: ExamPrepPlan[];
  addExamPrepPlan: (plan: Omit<ExamPrepPlan, 'id' | 'createdAt'>) => ExamPrepPlan;
  updateExamPrepPlan: (id: string, patch: Partial<ExamPrepPlan>) => void;
  deleteExamPrepPlan: (id: string) => void;

  timetableSlots: TimetableSlot[];
  addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => void;
  updateTimetableSlot: (id: string, patch: Partial<TimetableSlot>) => void;
  deleteTimetableSlot: (id: string) => void;
  replaceTimetableSlots: (slots: Omit<TimetableSlot, 'id'>[]) => void;

  notesDocs: NoteDocument[];
  createNoteDoc: (title?: string, folder?: string, subjectId?: string, chapter?: string) => NoteDocument;
  updateNoteDoc: (id: string, patch: Partial<NoteDocument>) => void;
  duplicateNoteDoc: (id: string) => NoteDocument | null;
  deleteNoteDoc: (id: string) => void;

  learningProgress: LearningProgressRecord[];
  toggleLearningComplete: (topicId: string) => void;
  toggleLearningBookmark: (topicId: string) => void;
  setLearningState: (topicId: string, state: TopicMasteryState, score?: number) => void;

  exams: ExamRecord[];
  addExam: (exam: Omit<ExamRecord, 'id' | 'createdAt' | 'attempts'>) => ExamRecord;
  deleteExam: (id: string) => void;
  deleteExamAttempt: (examId: string, attemptId: string) => void;
  submitExamAttempt: (examId: string, attempt: Omit<ExamAttempt, 'id'>) => ExamAttempt;
  updateExamManualMarks: (examId: string, attemptId: string, manualMarks: Record<string, number>) => void;
  saveAttemptMarksheetInsight: (examId: string, attemptId: string, insight: MarksheetInsight) => void;

  selectedMarksheetRef: { examId: string; attemptId: string; animateOpen: boolean; returnSection?: NavSection } | null;
  openMarksheet: (examId: string, attemptId: string, animateOpen?: boolean, returnSection?: NavSection) => void;
  clearSelectedMarksheet: () => void;

  dailyQuizAttempts: DailyQuizAttempt[];
  submitDailyQuizAttempt: (attempt: Omit<DailyQuizAttempt, 'id'>) => DailyQuizAttempt;
  deleteDailyQuizAttempt: (id: string) => void;

  mistakeNotebook: MistakeEntry[];
  addMistakesToNotebook: (entries: Omit<MistakeEntry, 'id' | 'recordedAt' | 'retryCount' | 'mastered'>[]) => void;
  markMistakePracticed: (id: string, mastered: boolean) => void;
  deleteMistakeEntry: (id: string) => void;

  worksheets: WorksheetRecord[];
  addWorksheet: (ws: Omit<WorksheetRecord, 'id' | 'createdAt' | 'attempts'>) => void;
  updateWorksheet: (id: string, patch: Partial<WorksheetRecord>) => void;
  deleteWorksheet: (id: string) => void;
  submitWorksheetAttempt: (wsId: string, attempt: Omit<WorksheetAttempt, 'id'>) => void;

  revisions: RevisionItem[];
  addRevisionItem: (subjectId: string, topic: string, intervals?: number[], firstDueDate?: string) => void;
  completeRevisionRound: (id: string, confidence: number) => void;
  deleteRevisionItem: (id: string) => void;
  updateRevisionIntervals: (id: string, intervals: number[]) => void;

  flashcards: FlashcardItem[];
  addFlashcards: (cards: Omit<FlashcardItem, 'id' | 'createdAt'>[]) => void;
  deleteFlashcard: (id: string) => void;

  focusSessions: FocusSessionRecord[];
  recordFocusSession: (
    session: Omit<FocusSessionRecord, 'id' | 'completedAt'>,
    alsoLogStudy: boolean,
    confidence?: number
  ) => void;

  dsaProgress: DsaProgressRecord[];
  toggleDsaComplete: (topicId: string) => void;
  markDsaExerciseSolved: (topicId: string, exerciseId: string) => void;
  saveDsaNotes: (topicId: string, notes: string) => void;

  chatConversations: ChatConversation[];
  createChatConversation: (subjectFocus?: string) => ChatConversation;
  appendChatMessages: (convId: string, messages: Omit<ChatMessage, 'id' | 'createdAt'>[], titleOverride?: string) => void;
  replaceLastAssistantMessage: (convId: string, content: string) => void;
  clearChatConversation: (convId: string) => void;
  deleteChatConversation: (convId: string) => void;

  // Derived analytics
  todayMinutes: number;
  monthlyMinutes: number;
  weeklyProgress: ReturnType<typeof computeWeeklyProgress>;
  studyStreak: number;
  revisionStreak: number;
  subjectStats: SubjectStats[];
  strongestSubject: SubjectStats | null;
  weakestSubjects: WeakestSubjectResult;
  smartAlerts: SmartAlert[];
  activeAlerts: SmartAlert[];
  dismissAlert: (id: string) => void;
  restoreDismissedAlerts: () => void;
  balanceObservations: ReturnType<typeof generateStudyBalanceObservations>;
  badges: ReturnType<typeof computeBadges>;

  // Modals & notifications
  entryModalOpen: boolean;
  editingEntry: StudyEntry | null;
  openAddEntryModal: () => void;
  openEditEntryModal: (entry: StudyEntry) => void;
  closeEntryModal: () => void;
  onboardingOpen: boolean;
  onboardingMode: 'onboarding' | 'edit';
  setOnboardingOpen: (v: boolean) => void;
  openOnboardingEdit: () => void;
  completeOnboarding: (profilePatch: Partial<StudentProfile>) => void;

  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], text: string) => void;

  // Data portability
  exportBackupJson: () => void;
  exportStudyLogsCsv: () => void;
  importBackupJson: (raw: unknown) => { ok: boolean; error?: string };
  hasSampleData: boolean;
  loadSampleDemoWeek: () => void;
  clearSampleDemoData: () => void;
  resetAllData: () => Promise<void>;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRoute = useMemo(
    () =>
      resolveRouteFromPath(
        typeof window !== 'undefined' ? window.location.pathname : '/'
      ),
    []
  );

  const [hydrated, setHydrated] = useState(false);
  const [startupPhase, setStartupPhase] = useState<StartupPhase>('initializing');
  const [initError, setInitError] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [initNonce, setInitNonce] = useState(0);
  const [guestId] = useState<string>(getOrCreateGuestId);

  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [activeSection, setActiveSectionState] = useState<NavSection>(
    initialRoute.kind === 'app' ? initialRoute.section : 'dashboard'
  );
  const [notFoundPath, setNotFoundPath] = useState<string | null>(
    initialRoute.kind === 'not_found' ? initialRoute.path : null
  );
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(getInitialSidebarCollapsed);
  const [globalSearch, setGlobalSearch] = useState('');

  // Auth & Fullscreen state — New visitors and new sessions see Welcome; active sessions resume cleanly
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(() => !hasFirebaseConfig());
  const [authLoading, setAuthLoading] = useState(false);
  const [guestSessionId, setGuestSessionId] = useState<string | null>(() => getActiveGuestSessionId());
  const [welcomeOpen, setWelcomeOpenState] = useState<boolean>(() => {
    if (initialRoute.kind === 'welcome') return true;
    if (initialRoute.kind === 'onboarding') return false;
    if (isGuestOnboardingCompleteInSession()) return false;
    return true;
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  const [aiStatus, setAiStatus] = useState<AIStatusResponse>({
    configured: false,
    defaultModel: 'gemini-4-hydrogen',
    availableModels: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
    message: 'Checking AI service...',
  });
  const [aiPerformanceAnalysis, setAiPerformanceAnalysis] = useState<AIPerformanceAnalysis | null>(null);
  const [aiPerformanceLoading, setAiPerformanceLoading] = useState(false);
  const [aiPerformanceError, setAiPerformanceError] = useState<string | null>(null);

  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [subjects, setSubjects] = useState<SubjectItem[]>(DEFAULT_SUBJECTS);
  const [studyLogs, setStudyLogs] = useState<StudyEntry[]>([]);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [dailySessions, setDailySessions] = useState<DailyScheduleSession[]>([]);
  const [studyPlans, setStudyPlans] = useState<StudyPlanRecord[]>([]);
  const [homeworkItems, setHomeworkItems] = useState<HomeworkItem[]>([]);
  const [examPrepPlans, setExamPrepPlans] = useState<ExamPrepPlan[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [notesDocs, setNotesDocs] = useState<NoteDocument[]>([]);
  const [learningProgress, setLearningProgress] = useState<LearningProgressRecord[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>(SAMPLE_EXAMS);
  const [dailyQuizAttempts, setDailyQuizAttempts] = useState<DailyQuizAttempt[]>([]);
  const [mistakeNotebook, setMistakeNotebook] = useState<MistakeEntry[]>([]);
  const [selectedMarksheetRef, setSelectedMarksheetRef] = useState<{
    examId: string;
    attemptId: string;
    animateOpen: boolean;
    returnSection?: NavSection;
  } | null>(null);
  const [worksheets, setWorksheets] = useState<WorksheetRecord[]>(SAMPLE_WORKSHEETS);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSessionRecord[]>([]);
  const [dsaProgress, setDsaProgress] = useState<DsaProgressRecord[]>([]);
  const [chatConversations, setChatConversations] = useState<ChatConversation[]>([]);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<StudyEntry | null>(null);
  const [onboardingOpen, setOnboardingOpenState] = useState<boolean>(() => initialRoute.kind === 'onboarding');
  const [onboardingMode, setOnboardingMode] = useState<'onboarding' | 'edit'>('onboarding');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const lastSubmitRef = useRef<{ signature: string; time: number } | null>(null);
  const loadedScopeRef = useRef<string | null>(null);
  const explicitAuthEntryRef = useRef<boolean>(false);

  const activeScope = authUser?.uid || 'guest';

  const setOnboardingOpen = useCallback((v: boolean) => {
    setOnboardingOpenState(v);
    if (!v && typeof window !== 'undefined' && normalizePathname(window.location.pathname) === '/onboarding') {
      window.history.pushState({ section: 'dashboard' }, '', getPathForSection('dashboard'));
    }
  }, []);

  const openOnboardingEdit = useCallback(() => {
    setOnboardingMode('edit');
    setOnboardingOpenState(true);
  }, []);

  const setActiveSection = useCallback((section: NavSection) => {
    setNotFoundPath(null);
    setWelcomeOpenState(false);
    setActiveSectionState(section);
    if (typeof window !== 'undefined') {
      const targetPath = getPathForSection(section);
      const currentPath = normalizePathname(window.location.pathname);
      if (currentPath !== targetPath) {
        window.history.pushState({ section }, '', targetPath);
      }
    }
  }, []);

  const setWelcomeOpen = useCallback(
    (open: boolean) => {
      setWelcomeOpenState(open);
      if (typeof window !== 'undefined') {
        if (open) {
          if (normalizePathname(window.location.pathname) !== '/welcome') {
            window.history.pushState({ welcome: true }, '', '/welcome');
          }
        } else {
          setNotFoundPath(null);
          const targetPath = getPathForSection(activeSection);
          if (
            normalizePathname(window.location.pathname) === '/welcome' ||
            normalizePathname(window.location.pathname) === '/login'
          ) {
            window.history.pushState({ section: activeSection }, '', targetPath);
          }
        }
      }
    },
    [activeSection]
  );

  const clearNotFound = useCallback(() => {
    setActiveSection('dashboard');
  }, [setActiveSection]);

  // Browser Back/Forward synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const resolved = resolveRouteFromPath(window.location.pathname);
      if (resolved.kind === 'welcome') {
        setNotFoundPath(null);
        setOnboardingOpenState(false);
        setWelcomeOpenState(true);
      } else if (resolved.kind === 'onboarding') {
        setNotFoundPath(null);
        setWelcomeOpenState(false);
        setOnboardingMode('onboarding');
        setOnboardingOpenState(true);
      } else if (resolved.kind === 'not_found') {
        setWelcomeOpenState(false);
        setOnboardingOpenState(false);
        setNotFoundPath(resolved.path);
      } else {
        setNotFoundPath(null);
        setWelcomeOpenState(false);
        setOnboardingOpenState(false);
        setActiveSectionState(resolved.section);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  const retryInitialization = useCallback(() => {
    loadedScopeRef.current = null;
    setInitError(null);
    setStartupPhase('initializing');
    setHydrated(false);
    setInitNonce((n) => n + 1);
  }, []);

  // Firebase Auth Listener with safety timeout so offline browsers never hang
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setAuthReady(true);
    }, 1500);

    const unsubscribe = initAuthListener((user) => {
      window.clearTimeout(timeoutId);
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        saveWelcomeDismissed(true);
      }
    });

    return () => {
      window.clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  const continueAsGuest = useCallback(() => {
    saveWelcomeDismissed(true);
    if (isGuestOnboardingCompleteInSession()) {
      const activeId = ensureActiveGuestSession();
      setGuestSessionId(activeId);
      setWelcomeOpenState(false);
      setOnboardingOpenState(false);
      setActiveSection('dashboard');
      pushToast('info', 'Continuing your active guest session — data stays saved locally in this browser.');
      return;
    }

    const newSess = startNewGuestSession();
    setGuestSessionId(newSess);
    setWelcomeOpenState(false);
    setOnboardingMode('onboarding');
    setOnboardingOpenState(true);
    if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) !== '/onboarding') {
      window.history.pushState({ onboarding: true }, '', '/onboarding');
    }
    pushToast('info', 'Set up your profile for this guest session. Existing local study records are preserved.');
  }, [pushToast, setActiveSection]);

  const signInGoogle = useCallback(async () => {
    setAuthLoading(true);
    explicitAuthEntryRef.current = true;
    try {
      const user = await signInWithGoogle();
      setAuthUser(user);
      saveWelcomeDismissed(true);
      setWelcomeOpenState(false);
      pushToast('success', `Signed in as ${user.displayName}`);
      return true;
    } catch (err) {
      explicitAuthEntryRef.current = false;
      pushToast('error', err instanceof Error ? err.message : 'Google sign-in failed');
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, [pushToast]);

  const logoutAccount = useCallback(async () => {
    const wasGoogle = Boolean(authUser);
    await signOutGoogle();
    explicitAuthEntryRef.current = false;
    clearGuestSession();
    setGuestSessionId(null);
    setAuthUser(null);
    setOnboardingOpenState(false);
    setWelcomeOpenState(true);
    if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) !== '/welcome') {
      window.history.pushState({ welcome: true }, '', '/welcome');
    }
    pushToast(
      'info',
      wasGoogle
        ? 'Signed out safely. Your saved account and local guest records remain intact on this device.'
        : 'Guest session ended. Start a new guest session anytime — your local study records are preserved.'
    );
  }, [authUser, pushToast]);

  const endGuestSession = useCallback(() => {
    clearGuestSession();
    setGuestSessionId(null);
    setOnboardingOpenState(false);
    setWelcomeOpenState(true);
    if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) !== '/welcome') {
      window.history.pushState({ welcome: true }, '', '/welcome');
    }
    pushToast('info', 'Guest session ended. Your local study history remains safely saved in this browser.');
  }, [pushToast]);

  // Browser Fullscreen API Listener + Shortcut (Shift+F)
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        if (!document.documentElement.requestFullscreen) {
          pushToast('info', 'Fullscreen mode is not supported by this browser frame.');
          return;
        }
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      pushToast('info', 'Browser prevented entering fullscreen in this embedded preview window.');
    }
  }, [pushToast]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }
      if (e.shiftKey && (e.key === 'F' || e.key === 'f')) {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggleFullscreen]);

  const refreshAIStatus = useCallback(async () => {
    try {
      const status = await fetchAIStatus();
      setAiStatus(status);
    } catch {
      setAiStatus((prev) => ({
        ...prev,
        configured: false,
        message: 'Could not connect to AI backend.',
      }));
    }
  }, []);

  useEffect(() => {
    refreshAIStatus();
  }, [refreshAIStatus]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'amoled', 'light');
    root.classList.add(theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'amoled' ? '#000000' : theme === 'light' ? '#F5F5F3' : '#050505'
      );
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const lang = profile.language === 'Hindi' || profile.language === 'Hinglish' ? profile.language : 'English';
    root.lang = lang === 'Hindi' ? 'hi' : 'en';
    root.dataset.lang = lang;
  }, [profile.language]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    saveThemePreference(next);
  }, []);

  const setSidebarCollapsed = useCallback((v: boolean) => {
    setSidebarCollapsedState(v);
    saveSidebarCollapsed(v);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setStartupPhase('restoring');
    setHydrated(false);
    setInitError(null);

    loadWorkspaceFromStorage(activeScope)
      .then(({ data: saved, storageWarning: warning }) => {
        if (!active) return;
        setStorageWarning(warning);
        if (saved) {
          const loadedProfile: StudentProfile = {
            ...DEFAULT_PROFILE,
            ...saved.profile,
            name:
              authUser && (!saved.profile?.name || saved.profile.name === 'Student')
                ? authUser.displayName || saved.profile?.name || 'Student'
                : saved.profile?.name || DEFAULT_PROFILE.name,
            email: authUser?.email || saved.profile?.email || '',
            authProvider: authUser ? 'google' : 'guest',
            avatarConfig: {
              ...DEFAULT_AVATAR_CONFIG,
              ...(saved.profile?.avatarConfig || {}),
            },
          };
          setProfile(loadedProfile);
          setSubjects(saved.subjects?.length ? saved.subjects : DEFAULT_SUBJECTS);
          setStudyLogs(saved.studyLogs || []);
          setPlannerTasks(saved.plannerTasks || []);
          setDailySessions(saved.dailySessions || []);
          setStudyPlans(saved.studyPlans || []);
          setHomeworkItems(saved.homeworkItems || []);
          setExamPrepPlans(saved.examPrepPlans || []);
          setTimetableSlots(saved.timetableSlots || []);
          setNotesDocs(saved.notesDocs || []);
          setLearningProgress(saved.learningProgress || []);
          setExams(saved.exams?.length ? saved.exams : SAMPLE_EXAMS);
          setDailyQuizAttempts(saved.dailyQuizAttempts || []);
          setMistakeNotebook(saved.mistakeNotebook || []);
          setWorksheets(saved.worksheets?.length ? saved.worksheets : SAMPLE_WORKSHEETS);
          setRevisions(saved.revisions || []);
          setFlashcards(saved.flashcards || []);
          setFocusSessions(saved.focusSessions || []);
          setDsaProgress(saved.dsaProgress || []);
          setChatConversations(saved.chatConversations || []);
          setDismissedAlerts(saved.dismissedAlerts || []);

          // Route decision based on auth identity + onboarding completion
          const shouldStayOnWelcome = initialRoute.kind === 'welcome' && !explicitAuthEntryRef.current;
          if (authUser) {
            explicitAuthEntryRef.current = false;
            if (!shouldStayOnWelcome) {
              if (loadedProfile.onboardingCompleted) {
                setWelcomeOpenState(false);
                setOnboardingOpenState(false);
                if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) === '/onboarding') {
                  window.history.replaceState({ section: 'dashboard' }, '', '/');
                }
              } else {
                setWelcomeOpenState(false);
                setOnboardingMode('onboarding');
                setOnboardingOpenState(true);
                if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) !== '/onboarding') {
                  window.history.replaceState({ onboarding: true }, '', '/onboarding');
                }
              }
            }
          } else {
            // Guest scope: per-session onboarding rule (never overwrite saved study logs/subjects)
            const doneInSession = isGuestOnboardingCompleteInSession();
            if (initialRoute.kind === 'onboarding') {
              const activeId = ensureActiveGuestSession();
              setGuestSessionId(activeId);
              setWelcomeOpenState(false);
              setOnboardingMode('onboarding');
              setOnboardingOpenState(true);
            } else if (doneInSession && initialRoute.kind !== 'welcome') {
              setWelcomeOpenState(false);
              setOnboardingOpenState(false);
            } else {
              // New guest session or /welcome route: show welcome screen cleanly
              setOnboardingOpenState(false);
              setWelcomeOpenState(true);
            }
          }
        } else {
          // Initialize clean scoped workspace without deleting other scopes
          const freshProfile: StudentProfile = {
            ...DEFAULT_PROFILE,
            name: authUser?.displayName || DEFAULT_PROFILE.name,
            email: authUser?.email || '',
            authProvider: authUser ? 'google' : 'guest',
          };
          setProfile(freshProfile);
          setSubjects(DEFAULT_SUBJECTS);
          setStudyLogs([]);
          setPlannerTasks([]);
          setDailySessions([]);
          setStudyPlans([]);
          setHomeworkItems([]);
          setExamPrepPlans([]);
          setTimetableSlots([]);
          setNotesDocs([]);
          setLearningProgress([]);
          setExams(SAMPLE_EXAMS);
          setDailyQuizAttempts([]);
          setMistakeNotebook([]);
          setWorksheets(SAMPLE_WORKSHEETS);
          setRevisions([]);
          setFlashcards([]);
          setFocusSessions([]);
          setDsaProgress([]);
          setChatConversations([]);
          setDismissedAlerts([]);

          if (authUser) {
            explicitAuthEntryRef.current = false;
            setWelcomeOpenState(false);
            setOnboardingMode('onboarding');
            setOnboardingOpenState(true);
            if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) !== '/onboarding') {
              window.history.replaceState({ onboarding: true }, '', '/onboarding');
            }
          } else if (initialRoute.kind === 'onboarding') {
            const activeId = ensureActiveGuestSession();
            setGuestSessionId(activeId);
            setWelcomeOpenState(false);
            setOnboardingMode('onboarding');
            setOnboardingOpenState(true);
          } else if (isGuestOnboardingCompleteInSession() && initialRoute.kind !== 'welcome') {
            setWelcomeOpenState(false);
            setOnboardingOpenState(false);
          } else {
            setOnboardingOpenState(false);
            setWelcomeOpenState(true);
          }
        }
        loadedScopeRef.current = activeScope;
        setStartupPhase('ready');
        setHydrated(true);
      })
      .catch((err) => {
        if (!active) return;
        setInitError(err instanceof Error ? err.message : 'Unable to restore local study workspace.');
        setStartupPhase('error');
      });

    return () => {
      active = false;
    };
  }, [authReady, activeScope, authUser?.uid, authUser?.displayName, authUser?.email, initNonce, initialRoute.kind]);

  useEffect(() => {
    if (!hydrated || loadedScopeRef.current !== activeScope) return;
    const snapshot: PersistedWorkspaceState = {
      schemaVersion: 3,
      profile,
      subjects,
      studyLogs,
      plannerTasks,
      dailySessions,
      studyPlans,
      homeworkItems,
      examPrepPlans,
      timetableSlots,
      notesDocs,
      learningProgress,
      exams,
      worksheets,
      revisions,
      focusSessions,
      dsaProgress,
      chatConversations,
      flashcards,
      dailyQuizAttempts,
      mistakeNotebook,
      dismissedAlerts,
    };
    const handle = setTimeout(() => {
      saveWorkspaceToStorage(snapshot, activeScope).then((ok) => {
        if (!ok) {
          setStorageWarning('Changes could not be saved automatically to browser storage.');
        }
      });
    }, 120);
    return () => clearTimeout(handle);
  }, [
    hydrated,
    activeScope,
    profile,
    subjects,
    studyLogs,
    plannerTasks,
    dailySessions,
    studyPlans,
    homeworkItems,
    examPrepPlans,
    timetableSlots,
    notesDocs,
    learningProgress,
    exams,
    worksheets,
    revisions,
    focusSessions,
    dsaProgress,
    chatConversations,
    flashcards,
    dailyQuizAttempts,
    mistakeNotebook,
    dismissedAlerts,
  ]);

  const updateProfile = useCallback((patch: Partial<StudentProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const addSubject = useCallback((data: Omit<SubjectItem, 'id' | 'archived'>) => {
    const newSub: SubjectItem = {
      ...data,
      id: generateId('sub'),
      archived: false,
    };
    setSubjects((prev) => [...prev, newSub]);
    return newSub;
  }, []);

  const updateSubject = useCallback((id: string, patch: Partial<SubjectItem>) => {
    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    if (patch.name) {
      setStudyLogs((prev) =>
        prev.map((l) => (l.subjectId === id ? { ...l, subjectName: patch.name! } : l))
      );
      setDailySessions((prev) =>
        prev.map((d) => (d.subjectId === id ? { ...d, subjectName: patch.name! } : d))
      );
      setHomeworkItems((prev) =>
        prev.map((h) => (h.subjectId === id ? { ...h, subjectName: patch.name! } : h))
      );
    }
  }, []);

  const deleteSubject = useCallback((id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const validateStudyEntry = useCallback(
    (input: StudyEntryInput): string | null => {
      if (!input.date || !parseLocalDate(input.date)) {
        return 'Please enter a valid calendar date (YYYY-MM-DD).';
      }
      const today = getTodayStr();
      if (input.date > addDays(today, 1)) {
        return 'Study date cannot be in the distant future.';
      }
      const subject = subjects.find((s) => s.id === input.subjectId);
      if (!input.subjectId.trim() || !subject) {
        return 'Please select a valid subject.';
      }
      if (!input.topic.trim()) {
        return 'Please enter the topic you studied.';
      }
      if (!Number.isFinite(input.minutes) || input.minutes <= 0) {
        return 'Study duration must be a positive number of minutes (at least 1).';
      }
      if (input.minutes > 1440) {
        return 'A single study entry cannot exceed 1,440 minutes (24 hours).';
      }
      if (!Number.isInteger(input.confidence) || input.confidence < 1 || input.confidence > 5) {
        return 'Confidence rating must be a whole number from 1 to 5.';
      }
      return null;
    },
    [subjects]
  );

  const addStudyEntry = useCallback(
    (input: StudyEntryInput) => {
      const err = validateStudyEntry(input);
      if (err) return { ok: false, error: err };

      const sig = `${input.date}|${input.subjectId}|${input.topic.trim().toLowerCase()}|${Math.round(
        input.minutes
      )}|${input.confidence}`;
      const now = Date.now();
      if (!input.allowDuplicate) {
        if (
          lastSubmitRef.current &&
          lastSubmitRef.current.signature === sig &&
          now - lastSubmitRef.current.time < 15000
        ) {
          return {
            ok: false,
            error: 'Duplicate submission blocked: an identical entry was just saved seconds ago.',
            duplicateWarning: true,
          };
        }
        const existingRecent = studyLogs.find(
          (l) =>
            l.date === input.date &&
            l.subjectId === input.subjectId &&
            l.topic.trim().toLowerCase() === input.topic.trim().toLowerCase() &&
            l.minutes === Math.round(input.minutes) &&
            now - l.createdAt < 60000
        );
        if (existingRecent) {
          return {
            ok: false,
            error: 'An identical study session was logged within the last minute.',
            duplicateWarning: true,
          };
        }
      }

      const subject = subjects.find((s) => s.id === input.subjectId)!;
      const entry: StudyEntry = {
        id: generateId('log'),
        date: input.date,
        subjectId: subject.id,
        subjectName: subject.name,
        chapter: input.chapter?.trim() || undefined,
        topic: input.topic.trim(),
        minutes: Math.round(input.minutes),
        startTime: input.startTime?.trim() || undefined,
        endTime: input.endTime?.trim() || undefined,
        activityType: input.activityType || 'study',
        confidence: input.confidence,
        source: input.source || 'manual',
        notes: input.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      lastSubmitRef.current = { signature: sig, time: now };
      setStudyLogs((prev) => [entry, ...prev]);
      pushToast('success', `Saved ${entry.minutes}m in ${entry.subjectName}`);
      return { ok: true };
    },
    [validateStudyEntry, studyLogs, subjects, pushToast]
  );

  const updateStudyEntry = useCallback(
    (id: string, input: StudyEntryInput) => {
      const err = validateStudyEntry(input);
      if (err) return { ok: false, error: err };
      const subject = subjects.find((s) => s.id === input.subjectId)!;
      setStudyLogs((prev) =>
        prev.map((l) =>
          l.id === id
            ? {
                ...l,
                date: input.date,
                subjectId: subject.id,
                subjectName: subject.name,
                chapter: input.chapter?.trim() || undefined,
                topic: input.topic.trim(),
                minutes: Math.round(input.minutes),
                startTime: input.startTime?.trim() || undefined,
                endTime: input.endTime?.trim() || undefined,
                activityType: input.activityType || l.activityType || 'study',
                confidence: input.confidence,
                notes: input.notes?.trim() || undefined,
                updatedAt: Date.now(),
              }
            : l
        )
      );
      pushToast('success', 'Study entry updated');
      return { ok: true };
    },
    [validateStudyEntry, subjects, pushToast]
  );

  const deleteStudyEntry = useCallback(
    (id: string) => {
      setStudyLogs((prev) => prev.filter((l) => l.id !== id));
      pushToast('info', 'Study entry deleted');
    },
    [pushToast]
  );

  const addPlannerTask = useCallback((task: Omit<PlannerTask, 'id' | 'createdAt' | 'completed'>) => {
    setPlannerTasks((prev) => [
      { ...task, id: generateId('task'), completed: false, createdAt: Date.now() },
      ...prev,
    ]);
  }, []);

  const updatePlannerTask = useCallback((id: string, patch: Partial<PlannerTask>) => {
    setPlannerTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const togglePlannerTask = useCallback((id: string) => {
    setPlannerTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? Date.now() : undefined,
            }
          : t
      )
    );
  }, []);

  const deletePlannerTask = useCallback((id: string) => {
    setPlannerTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Daily Schedule Sessions
  const addDailySession = useCallback((session: Omit<DailyScheduleSession, 'id'>) => {
    const rec: DailyScheduleSession = { ...session, id: generateId('dsess') };
    setDailySessions((prev) => [...prev, rec]);
    return rec;
  }, []);

  const addDailySessionsBatch = useCallback(
    (sessions: Omit<DailyScheduleSession, 'id'>[], replaceDates?: string[]) => {
      const replaceSet = replaceDates ? new Set(replaceDates) : null;
      const created = sessions.map((s) => ({ ...s, id: generateId('dsess') }));
      setDailySessions((prev) => {
        const filtered = replaceSet ? prev.filter((p) => !replaceSet.has(p.date)) : prev;
        return [...filtered, ...created];
      });
    },
    []
  );

  const updateDailySession = useCallback((id: string, patch: Partial<DailyScheduleSession>) => {
    setDailySessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const toggleDailySessionComplete = useCallback((id: string) => {
    setDailySessions((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, completed: !s.completed, completedAt: !s.completed ? Date.now() : undefined }
          : s
      )
    );
  }, []);

  const deleteDailySession = useCallback((id: string) => {
    setDailySessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // Study Plan Records
  const addStudyPlan = useCallback((plan: Omit<StudyPlanRecord, 'id' | 'createdAt'>) => {
    const rec: StudyPlanRecord = { ...plan, id: generateId('plan'), createdAt: Date.now() };
    setStudyPlans((prev) => [rec, ...prev]);
    return rec;
  }, []);

  const deleteStudyPlan = useCallback((id: string) => {
    setStudyPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Homework Items
  const addHomeworkItem = useCallback((item: Omit<HomeworkItem, 'id' | 'createdAt' | 'completed'>) => {
    const rec: HomeworkItem = {
      ...item,
      id: generateId('hw'),
      completed: false,
      createdAt: Date.now(),
    };
    setHomeworkItems((prev) => [rec, ...prev]);
    return rec;
  }, []);

  const updateHomeworkItem = useCallback((id: string, patch: Partial<HomeworkItem>) => {
    setHomeworkItems((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  }, []);

  const toggleHomeworkComplete = useCallback((id: string) => {
    setHomeworkItems((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, completed: !h.completed, completedAt: !h.completed ? Date.now() : undefined }
          : h
      )
    );
  }, []);

  const deleteHomeworkItem = useCallback((id: string) => {
    setHomeworkItems((prev) => prev.filter((h) => h.id !== id));
  }, []);

  // Exam Prep Plans
  const addExamPrepPlan = useCallback((plan: Omit<ExamPrepPlan, 'id' | 'createdAt'>) => {
    const rec: ExamPrepPlan = { ...plan, id: generateId('eprep'), createdAt: Date.now() };
    setExamPrepPlans((prev) => [rec, ...prev]);
    return rec;
  }, []);

  const updateExamPrepPlan = useCallback((id: string, patch: Partial<ExamPrepPlan>) => {
    setExamPrepPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const deleteExamPrepPlan = useCallback((id: string) => {
    setExamPrepPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addTimetableSlot = useCallback((slot: Omit<TimetableSlot, 'id'>) => {
    setTimetableSlots((prev) => [...prev, { ...slot, id: generateId('slot') }]);
  }, []);

  const updateTimetableSlot = useCallback((id: string, patch: Partial<TimetableSlot>) => {
    setTimetableSlots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const deleteTimetableSlot = useCallback((id: string) => {
    setTimetableSlots((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const replaceTimetableSlots = useCallback((slots: Omit<TimetableSlot, 'id'>[]) => {
    setTimetableSlots(slots.map((s) => ({ ...s, id: generateId('slot') })));
  }, []);

  const createNoteDoc = useCallback(
    (title = 'Untitled Study Note', folder = 'General', subjectId?: string, chapter?: string) => {
      const now = Date.now();
      const doc: NoteDocument = {
        id: generateId('doc'),
        title,
        folder,
        subjectId,
        chapter,
        pinned: false,
        bookmarked: false,
        pages: [
          {
            id: generateId('page'),
            htmlContent: '<p>Start writing structured notes, formulas, or insert diagrams here...</p>',
            layout: 'standard',
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      setNotesDocs((prev) => [doc, ...prev]);
      return doc;
    },
    []
  );

  const updateNoteDoc = useCallback((id: string, patch: Partial<NoteDocument>) => {
    setNotesDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d))
    );
  }, []);

  const duplicateNoteDoc = useCallback(
    (id: string) => {
      const target = notesDocs.find((d) => d.id === id);
      if (!target) return null;
      const now = Date.now();
      const copy: NoteDocument = {
        ...target,
        id: generateId('doc'),
        title: `${target.title} (Copy)`,
        pages: target.pages.map((p) => ({ ...p, id: generateId('page') })),
        createdAt: now,
        updatedAt: now,
      };
      setNotesDocs((prev) => [copy, ...prev]);
      return copy;
    },
    [notesDocs]
  );

  const deleteNoteDoc = useCallback((id: string) => {
    setNotesDocs((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const toggleLearningComplete = useCallback((topicId: string) => {
    setLearningProgress((prev) => {
      const existing = prev.find((p) => p.topicId === topicId);
      if (existing) {
        const nextComp = !existing.completed;
        return prev.map((p) =>
          p.topicId === topicId
            ? {
                ...p,
                completed: nextComp,
                state: nextComp ? 'completed' : 'in_progress',
                updatedAt: Date.now(),
              }
            : p
        );
      }
      return [
        ...prev,
        {
          topicId,
          completed: true,
          bookmarked: false,
          state: 'completed',
          updatedAt: Date.now(),
        },
      ];
    });
  }, []);

  const toggleLearningBookmark = useCallback((topicId: string) => {
    setLearningProgress((prev) => {
      const existing = prev.find((p) => p.topicId === topicId);
      if (existing) {
        return prev.map((p) =>
          p.topicId === topicId ? { ...p, bookmarked: !p.bookmarked, updatedAt: Date.now() } : p
        );
      }
      return [
        ...prev,
        {
          topicId,
          completed: false,
          bookmarked: true,
          state: 'in_progress',
          updatedAt: Date.now(),
        },
      ];
    });
  }, []);

  const setLearningState = useCallback(
    (topicId: string, state: TopicMasteryState, score?: number) => {
      setLearningProgress((prev) => {
        const existing = prev.find((p) => p.topicId === topicId);
        if (existing) {
          return prev.map((p) =>
            p.topicId === topicId
              ? {
                  ...p,
                  state,
                  completed: state === 'completed',
                  practicedScore: score ?? p.practicedScore,
                  updatedAt: Date.now(),
                }
              : p
          );
        }
        return [
          ...prev,
          {
            topicId,
            completed: state === 'completed',
            bookmarked: false,
            practicedScore: score,
            state,
            updatedAt: Date.now(),
          },
        ];
      });
    },
    []
  );

  const addExam = useCallback((exam: Omit<ExamRecord, 'id' | 'createdAt' | 'attempts'>) => {
    const newExam: ExamRecord = { ...exam, id: generateId('exam'), attempts: [], createdAt: Date.now() };
    setExams((prev) => [newExam, ...prev]);
    return newExam;
  }, []);

  const deleteExam = useCallback((id: string) => {
    setExams((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const deleteExamAttempt = useCallback((examId: string, attemptId: string) => {
    setExams((prev) =>
      prev.map((e) =>
        e.id === examId ? { ...e, attempts: e.attempts.filter((a) => a.id !== attemptId) } : e
      )
    );
  }, []);

  const submitExamAttempt = useCallback((examId: string, attempt: Omit<ExamAttempt, 'id'>) => {
    const created: ExamAttempt = { ...attempt, id: generateId('att') };
    setExams((prev) =>
      prev.map((e) => (e.id === examId ? { ...e, attempts: [...e.attempts, created] } : e))
    );
    return created;
  }, []);

  const updateExamManualMarks = useCallback(
    (examId: string, attemptId: string, manualMarks: Record<string, number>) => {
      setExams((prev) =>
        prev.map((e) => {
          if (e.id !== examId) return e;
          return {
            ...e,
            attempts: e.attempts.map((a) => {
              if (a.id !== attemptId) return a;
              const manualSum = Object.values(manualMarks).reduce((s, v) => s + v, 0);
              return {
                ...a,
                manualMarks,
                totalMarksAwarded: Math.min(a.maxMarks, a.autoMarks + manualSum),
              };
            }),
          };
        })
      );
    },
    []
  );

  const saveAttemptMarksheetInsight = useCallback(
    (examId: string, attemptId: string, insight: MarksheetInsight) => {
      setExams((prev) =>
        prev.map((e) =>
          e.id === examId
            ? {
                ...e,
                attempts: e.attempts.map((a) =>
                  a.id === attemptId ? { ...a, marksheetInsight: insight } : a
                ),
              }
            : e
        )
      );
    },
    []
  );

  const openMarksheet = useCallback(
    (examId: string, attemptId: string, animateOpen = true, returnSection?: NavSection) => {
      setSelectedMarksheetRef({ examId, attemptId, animateOpen, returnSection });
      setActiveSection('marksheets');
    },
    []
  );

  const clearSelectedMarksheet = useCallback(() => {
    setSelectedMarksheetRef(null);
  }, []);

  const submitDailyQuizAttempt = useCallback((attempt: Omit<DailyQuizAttempt, 'id'>) => {
    const rec: DailyQuizAttempt = { ...attempt, id: generateId('dq') };
    setDailyQuizAttempts((prev) => [rec, ...prev]);
    return rec;
  }, []);

  const deleteDailyQuizAttempt = useCallback((id: string) => {
    setDailyQuizAttempts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const addMistakesToNotebook = useCallback(
    (entries: Omit<MistakeEntry, 'id' | 'recordedAt' | 'retryCount' | 'mastered'>[]) => {
      if (entries.length === 0) return;
      const now = Date.now();
      setMistakeNotebook((prev) => {
        const existingPrompts = new Set(prev.map((m) => `${m.subjectId}|${m.question.prompt.trim().toLowerCase()}`));
        const fresh: MistakeEntry[] = [];
        entries.forEach((e, idx) => {
          const key = `${e.subjectId}|${e.question.prompt.trim().toLowerCase()}`;
          if (!existingPrompts.has(key)) {
            existingPrompts.add(key);
            fresh.push({
              ...e,
              id: generateId('mist') + idx,
              recordedAt: now + idx,
              retryCount: 0,
              mastered: false,
            });
          }
        });
        return [...fresh, ...prev];
      });
    },
    []
  );

  const markMistakePracticed = useCallback((id: string, mastered: boolean) => {
    setMistakeNotebook((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              retryCount: m.retryCount + 1,
              mastered,
              masteredAt: mastered ? Date.now() : undefined,
            }
          : m
      )
    );
  }, []);

  const deleteMistakeEntry = useCallback((id: string) => {
    setMistakeNotebook((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const addWorksheet = useCallback((ws: Omit<WorksheetRecord, 'id' | 'createdAt' | 'attempts'>) => {
    setWorksheets((prev) => [
      { ...ws, id: generateId('ws'), attempts: [], createdAt: Date.now() },
      ...prev,
    ]);
  }, []);

  const updateWorksheet = useCallback((id: string, patch: Partial<WorksheetRecord>) => {
    setWorksheets((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  }, []);

  const deleteWorksheet = useCallback((id: string) => {
    setWorksheets((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const submitWorksheetAttempt = useCallback(
    (wsId: string, attempt: Omit<WorksheetAttempt, 'id'>) => {
      setWorksheets((prev) =>
        prev.map((w) =>
          w.id === wsId
            ? { ...w, attempts: [...w.attempts, { ...attempt, id: generateId('wsatt') }] }
            : w
        )
      );
    },
    []
  );

  const addRevisionItem = useCallback(
    (subjectId: string, topic: string, intervals?: number[], firstDueDate?: string) => {
      const usedIntervals =
        intervals && intervals.length > 0 ? intervals : profile.defaultRevisionIntervals;
      const startDue = firstDueDate || addDays(getTodayStr(), usedIntervals[0] || 1);
      const item: RevisionItem = {
        id: generateId('rev'),
        subjectId,
        topic: topic.trim(),
        stageIndex: 0,
        intervals: usedIntervals,
        nextDueDate: startDue,
        completed: false,
        history: [],
        createdAt: Date.now(),
      };
      setRevisions((prev) => [item, ...prev]);
    },
    [profile.defaultRevisionIntervals]
  );

  const completeRevisionRound = useCallback((id: string, confidence: number) => {
    const today = getTodayStr();
    setRevisions((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextStage = r.stageIndex + 1;
        const finishedAll = nextStage >= r.intervals.length;
        const deltaDays = finishedAll ? 0 : r.intervals[nextStage];
        return {
          ...r,
          stageIndex: nextStage,
          completed: finishedAll,
          nextDueDate: finishedAll ? today : addDays(today, deltaDays),
          history: [
            ...r.history,
            {
              date: today,
              stageIndex: r.stageIndex,
              confidence,
              completedAt: Date.now(),
            },
          ],
        };
      })
    );
  }, []);

  const deleteRevisionItem = useCallback((id: string) => {
    setRevisions((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateRevisionIntervals = useCallback((id: string, intervals: number[]) => {
    setRevisions((prev) => prev.map((r) => (r.id === id ? { ...r, intervals } : r)));
  }, []);

  const addFlashcards = useCallback((cards: Omit<FlashcardItem, 'id' | 'createdAt'>[]) => {
    const now = Date.now();
    setFlashcards((prev) => [
      ...cards.map((c) => ({ ...c, id: generateId('fc'), createdAt: now })),
      ...prev,
    ]);
  }, []);

  const deleteFlashcard = useCallback((id: string) => {
    setFlashcards((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const recordFocusSession = useCallback(
    (
      session: Omit<FocusSessionRecord, 'id' | 'completedAt'>,
      alsoLogStudy: boolean,
      confidence = 4
    ) => {
      const rec: FocusSessionRecord = {
        ...session,
        id: generateId('focus'),
        completedAt: Date.now(),
      };
      setFocusSessions((prev) => [rec, ...prev]);

      if (alsoLogStudy && session.mode === 'focus' && session.subjectId) {
        const subject = subjects.find((s) => s.id === session.subjectId);
        if (subject) {
          const entry: StudyEntry = {
            id: generateId('log'),
            date: session.date,
            subjectId: subject.id,
            subjectName: subject.name,
            topic: session.topic?.trim() || 'Focused Study Sprint',
            minutes: session.durationMinutes,
            confidence,
            source: 'focus',
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          setStudyLogs((prev) => [entry, ...prev]);
        }
      }
    },
    [subjects]
  );

  const toggleDsaComplete = useCallback((topicId: string) => {
    setDsaProgress((prev) => {
      const existing = prev.find((d) => d.topicId === topicId);
      if (existing) {
        return prev.map((d) =>
          d.topicId === topicId ? { ...d, completed: !d.completed, updatedAt: Date.now() } : d
        );
      }
      return [
        ...prev,
        { topicId, completed: true, solvedExercises: [], notes: '', updatedAt: Date.now() },
      ];
    });
  }, []);

  const markDsaExerciseSolved = useCallback((topicId: string, exerciseId: string) => {
    setDsaProgress((prev) => {
      const existing = prev.find((d) => d.topicId === topicId);
      if (existing) {
        const solved = existing.solvedExercises.includes(exerciseId)
          ? existing.solvedExercises
          : [...existing.solvedExercises, exerciseId];
        return prev.map((d) =>
          d.topicId === topicId ? { ...d, solvedExercises: solved, updatedAt: Date.now() } : d
        );
      }
      return [
        ...prev,
        {
          topicId,
          completed: false,
          solvedExercises: [exerciseId],
          notes: '',
          updatedAt: Date.now(),
        },
      ];
    });
  }, []);

  const saveDsaNotes = useCallback((topicId: string, notes: string) => {
    setDsaProgress((prev) => {
      const existing = prev.find((d) => d.topicId === topicId);
      if (existing) {
        return prev.map((d) =>
          d.topicId === topicId ? { ...d, notes, updatedAt: Date.now() } : d
        );
      }
      return [
        ...prev,
        { topicId, completed: false, solvedExercises: [], notes, updatedAt: Date.now() },
      ];
    });
  }, []);

  const createChatConversation = useCallback((subjectFocus = 'General') => {
    const now = Date.now();
    const conv: ChatConversation = {
      id: generateId('chat'),
      title: 'New Study Conversation',
      subjectFocus,
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    setChatConversations((prev) => [conv, ...prev]);
    return conv;
  }, []);

  const appendChatMessages = useCallback(
    (convId: string, messages: Omit<ChatMessage, 'id' | 'createdAt'>[], titleOverride?: string) => {
      const now = Date.now();
      setChatConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                title: titleOverride || c.title,
                updatedAt: now,
                messages: [
                  ...c.messages,
                  ...messages.map((m, idx) => ({
                    ...m,
                    id: generateId('msg') + idx,
                    createdAt: now + idx,
                  })),
                ],
              }
            : c
        )
      );
    },
    []
  );

  const replaceLastAssistantMessage = useCallback((convId: string, content: string) => {
    const now = Date.now();
    setChatConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c;
        const idx = [...c.messages].reverse().findIndex((m) => m.role === 'assistant');
        if (idx === -1) return c;
        const realIdx = c.messages.length - 1 - idx;
        const updated = [...c.messages];
        updated[realIdx] = { ...updated[realIdx], content, createdAt: now };
        return { ...c, messages: updated, updatedAt: now };
      })
    );
  }, []);

  const clearChatConversation = useCallback((convId: string) => {
    setChatConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, messages: [], updatedAt: Date.now() } : c))
    );
  }, []);

  const deleteChatConversation = useCallback((convId: string) => {
    setChatConversations((prev) => prev.filter((c) => c.id !== convId));
  }, []);

  // Derived analytics
  const todayMinutes = useMemo(() => computeTodayMinutes(studyLogs), [studyLogs]);
  const monthlyMinutes = useMemo(() => computeMonthlyMinutes(studyLogs), [studyLogs]);
  const weeklyProgress = useMemo(
    () => computeWeeklyProgress(studyLogs, profile.weeklyGoalHours),
    [studyLogs, profile.weeklyGoalHours]
  );

  const studyStreak = useMemo(() => computeStudyStreak(studyLogs), [studyLogs]);
  const revisionStreak = useMemo(() => computeRevisionStreak(revisions), [revisions]);

  const subjectStats = useMemo(
    () => computeSubjectStats(subjects, studyLogs, revisions, exams),
    [subjects, studyLogs, revisions, exams]
  );

  const strongestSubject = useMemo(() => computeStrongestSubject(subjectStats), [subjectStats]);
  const weakestSubjects = useMemo(() => computeWeakestSubjects(subjectStats), [subjectStats]);

  const smartAlerts = useMemo(
    () =>
      generateSmartAlerts({
        profile,
        subjects,
        studyLogs,
        revisions,
        plannerTasks,
        exams,
        homeworkItems,
        examPrepPlans,
      }),
    [profile, subjects, studyLogs, revisions, plannerTasks, exams, homeworkItems, examPrepPlans]
  );

  const activeAlerts = useMemo(
    () => smartAlerts.filter((a) => !dismissedAlerts.includes(a.id)),
    [smartAlerts, dismissedAlerts]
  );

  const dismissAlert = useCallback((id: string) => {
    setDismissedAlerts((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const restoreDismissedAlerts = useCallback(() => {
    setDismissedAlerts([]);
  }, []);

  const balanceObservations = useMemo(
    () => generateStudyBalanceObservations(subjectStats, profile.weeklyGoalHours),
    [subjectStats, profile.weeklyGoalHours]
  );

  const badges = useMemo(
    () =>
      computeBadges({
        studyLogs,
        focusSessions,
        revisions,
        exams,
        plannerTasks,
        weeklyGoalHours: profile.weeklyGoalHours,
      }),
    [studyLogs, focusSessions, revisions, exams, plannerTasks, profile.weeklyGoalHours]
  );

  const runAIPerformanceAnalysis = useCallback(async () => {
    if (!profile.aiEnabled) {
      setAiPerformanceError('AI assistance is currently disabled in Settings.');
      return;
    }
    setAiPerformanceLoading(true);
    setAiPerformanceError(null);
    try {
      const snapshot = {
        preferredName: profile.preferredName || profile.name,
        studentClass: profile.studentClass,
        board: profile.board,
        academicYear: profile.academicSession,
        academicGoals: profile.academicGoals,
        targetExaminations: profile.targetExaminations,
        favouriteSubject: profile.favouriteSubject,
        mostDifficultSubject: profile.mostDifficultSubject,
        subjectToImprove: profile.subjectToImprove,
        strongTopics: profile.strongTopics,
        strugglingTopics: profile.strugglingTopics,
        preferredExplanationStyle: profile.preferredExplanationStyle,
        preferredLanguage: profile.language,
        learningFormats: profile.learningFormats,
        weeklyGoalHours: profile.weeklyGoalHours,
        weeklyCompletedHours: Number(weeklyProgress.completedHours.toFixed(2)),
        weeklyPercentage: weeklyProgress.percentage,
        studyStreakDays: studyStreak,
        totalLoggedSessions: studyLogs.length,
        subjectBreakdown: subjectStats.map((s) => ({
          subject: s.subject.name,
          priority: s.subject.priority,
          weeklyMinutes: s.weeklyMinutes,
          totalMinutes: s.totalMinutes,
          sessions: s.totalSessions,
          avgConfidence: s.averageConfidence,
          daysSinceLastStudied: s.daysSinceLastStudied,
          examPercent: s.examAveragePercent,
        })),
        overdueRevisions: revisions.filter((r) => !r.completed && r.nextDueDate < getTodayStr()).length,
        overdueTasks: plannerTasks.filter((t) => !t.completed && t.dueDate < getTodayStr()).length,
        pendingHomework: homeworkItems.filter((h) => !h.completed).length,
      };
      const result = await analyzePerformanceWithAI({ snapshot, model: profile.aiModel });
      setAiPerformanceAnalysis(result);
    } catch (err) {
      setAiPerformanceError(err instanceof Error ? err.message : 'Unable to run AI performance analysis.');
    } finally {
      setAiPerformanceLoading(false);
    }
  }, [profile, weeklyProgress, studyStreak, studyLogs.length, subjectStats, revisions, plannerTasks, homeworkItems]);

  const openAddEntryModal = useCallback(() => {
    setEditingEntry(null);
    setEntryModalOpen(true);
  }, []);

  const openEditEntryModal = useCallback((entry: StudyEntry) => {
    setEditingEntry(entry);
    setEntryModalOpen(true);
  }, []);

  const closeEntryModal = useCallback(() => {
    setEntryModalOpen(false);
    setEditingEntry(null);
  }, []);

  const exportBackupJson = useCallback(() => {
    const payload: StudySprintBackup = {
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      theme: 'light',
      profile,
      subjects,
      studyLogs,
      plannerTasks,
      dailySessions,
      studyPlans,
      homeworkItems,
      examPrepPlans,
      timetableSlots,
      notesDocs,
      learningProgress,
      exams,
      worksheets,
      revisions,
      focusSessions,
      dsaProgress,
      chatConversations,
      flashcards,
      dailyQuizAttempts,
      mistakeNotebook,
      dismissedAlerts,
    };
    downloadTextFile(
      `studysprint-backup-${getTodayStr()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    pushToast('success', 'Full backup JSON downloaded');
  }, [
    profile,
    subjects,
    studyLogs,
    plannerTasks,
    dailySessions,
    studyPlans,
    homeworkItems,
    examPrepPlans,
    timetableSlots,
    notesDocs,
    learningProgress,
    exams,
    worksheets,
    revisions,
    focusSessions,
    dsaProgress,
    chatConversations,
    flashcards,
    dailyQuizAttempts,
    mistakeNotebook,
    dismissedAlerts,
    pushToast,
  ]);

  const exportStudyLogsCsv = useCallback(() => {
    const header = ['Date', 'Subject', 'Chapter', 'Topic', 'Type', 'Minutes', 'Confidence', 'Source'];
    const rows = studyLogs.map((l) => [
      sanitizeCsvCell(l.date),
      sanitizeCsvCell(l.subjectName),
      sanitizeCsvCell(l.chapter || ''),
      sanitizeCsvCell(l.topic),
      sanitizeCsvCell(l.activityType || 'study'),
      String(l.minutes),
      String(l.confidence),
      sanitizeCsvCell(l.source),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadTextFile(`studysprint-study-logs-${getTodayStr()}.csv`, csv, 'text/csv');
    pushToast('success', 'Study logs CSV exported');
  }, [studyLogs, pushToast]);

  const importBackupJson = useCallback(
    (raw: unknown) => {
      if (!validateBackupPayload(raw)) {
        return { ok: false, error: 'Invalid StudySprint backup file format.' };
      }
      setProfile({
        ...DEFAULT_PROFILE,
        ...raw.profile,
        avatarConfig: {
          ...DEFAULT_AVATAR_CONFIG,
          ...(raw.profile?.avatarConfig || {}),
        },
      });
      setSubjects(raw.subjects.length ? raw.subjects : DEFAULT_SUBJECTS);
      setStudyLogs(raw.studyLogs || []);
      setPlannerTasks(raw.plannerTasks || []);
      setDailySessions(raw.dailySessions || []);
      setStudyPlans(raw.studyPlans || []);
      setHomeworkItems(raw.homeworkItems || []);
      setExamPrepPlans(raw.examPrepPlans || []);
      setTimetableSlots(raw.timetableSlots || []);
      const sanitizedNotes = (raw.notesDocs || []).map((doc) => ({
        ...doc,
        pages: Array.isArray(doc.pages)
          ? doc.pages.map((pg) => ({
              ...pg,
              htmlContent: sanitizeRichHtml(pg.htmlContent || ''),
            }))
          : [],
      }));
      setNotesDocs(sanitizedNotes);
      setLearningProgress(raw.learningProgress || []);
      setExams(raw.exams?.length ? raw.exams : SAMPLE_EXAMS);
      setDailyQuizAttempts(raw.dailyQuizAttempts || []);
      setMistakeNotebook(raw.mistakeNotebook || []);
      setWorksheets(raw.worksheets?.length ? raw.worksheets : SAMPLE_WORKSHEETS);
      setRevisions(raw.revisions || []);
      setFlashcards(raw.flashcards || []);
      setFocusSessions(raw.focusSessions || []);
      setDsaProgress(raw.dsaProgress || []);
      setChatConversations(raw.chatConversations || []);
      setDismissedAlerts(raw.dismissedAlerts || []);
      pushToast('success', 'Backup restored successfully');
      return { ok: true };
    },
    [pushToast]
  );

  const hasSampleData = useMemo(
    () =>
      studyLogs.some((l) => l.isSample) ||
      homeworkItems.some((h) => h.isSample) ||
      examPrepPlans.some((e) => e.isSample) ||
      revisions.some((r) => r.isSample) ||
      plannerTasks.some((t) => t.isSample),
    [studyLogs, homeworkItems, examPrepPlans, revisions, plannerTasks]
  );

  const loadSampleDemoWeek = useCallback(() => {
    const today = getTodayStr();
    const now = Date.now();
    const sampleLogs: StudyEntry[] = [
      {
        id: generateId('log'),
        date: today,
        subjectId: 'sub-math',
        subjectName: 'Mathematics',
        topic: 'Quadratic Equations (Sample)',
        minutes: 75,
        confidence: 4,
        source: 'manual',
        notes: 'Sample demonstration entry',
        isSample: true,
        createdAt: now - 10000,
        updatedAt: now - 10000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -1),
        subjectId: 'sub-phy',
        subjectName: 'Physics',
        topic: 'Kinematics (Sample)',
        minutes: 60,
        confidence: 3,
        source: 'focus',
        notes: 'Sample demonstration entry',
        isSample: true,
        createdAt: now - 86400000,
        updatedAt: now - 86400000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -2),
        subjectId: 'sub-cs',
        subjectName: 'Computer Science',
        topic: 'Sorting Algorithms (Sample)',
        minutes: 90,
        confidence: 5,
        source: 'manual',
        notes: 'Sample demonstration entry',
        isSample: true,
        createdAt: now - 172800000,
        updatedAt: now - 172800000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -4),
        subjectId: 'sub-chem',
        subjectName: 'Chemistry',
        topic: 'Atomic Structure (Sample)',
        minutes: 45,
        confidence: 2,
        source: 'manual',
        notes: 'Sample demonstration entry',
        isSample: true,
        createdAt: now - 345600000,
        updatedAt: now - 345600000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -5),
        subjectId: 'sub-math',
        subjectName: 'Mathematics',
        topic: 'Trigonometry (Sample)',
        minutes: 80,
        confidence: 4,
        source: 'manual',
        notes: 'Sample demonstration entry',
        isSample: true,
        createdAt: now - 432000000,
        updatedAt: now - 432000000,
      },
    ];
    // Preserve all real user entries by filtering out prior sample entries only and keeping real entries untouched
    setStudyLogs((prev) => [...prev.filter((l) => !l.isSample), ...sampleLogs]);
    setHomeworkItems((prev) => [
      ...prev.filter((h) => !h.isSample),
      ...(prev.some((h) => !h.isSample)
        ? []
        : [
            {
              id: generateId('hw'),
              title: 'Solve NCERT Quadratic Equations Exercise 4.2 (Sample)',
              subjectId: 'sub-math',
              subjectName: 'Mathematics',
              chapter: 'Quadratic Equations',
              description: 'Sample assignment: Complete problems 1–10 with verification steps.',
              dueDate: addDays(today, 1),
              priority: 'high' as const,
              completed: false,
              isSample: true,
              createdAt: now,
            },
          ]),
    ]);
    setExamPrepPlans((prev) => [
      ...prev.filter((e) => !e.isSample),
      ...(prev.some((e) => !e.isSample)
        ? []
        : [
            {
              id: generateId('eprep'),
              examName: 'Unit Test 1 — Physics (Sample)',
              subjectId: 'sub-phy',
              subjectName: 'Physics',
              examDate: addDays(today, 8),
              chapters: [
                { id: generateId('ch'), name: 'Motion in a Straight Line', completed: true, revised: false, priority: 'high' as const },
                { id: generateId('ch'), name: 'Laws of Motion', completed: false, revised: false, priority: 'high' as const },
              ],
              isSample: true,
              createdAt: now,
            },
          ]),
    ]);
    setRevisions((prev) => [
      ...prev.filter((r) => !r.isSample),
      ...(prev.some((r) => !r.isSample)
        ? []
        : [
            {
              id: generateId('rev'),
              subjectId: 'sub-chem',
              topic: 'Quantum Numbers & Orbitals (Sample)',
              stageIndex: 1,
              intervals: [1, 3, 7, 14, 30],
              nextDueDate: today,
              completed: false,
              history: [
                { date: addDays(today, -3), stageIndex: 0, confidence: 3, completedAt: now - 259200000 },
              ],
              isSample: true,
              createdAt: now - 345600000,
            },
          ]),
    ]);
    setPlannerTasks((prev) => [
      ...prev.filter((t) => !t.isSample),
      ...(prev.some((t) => !t.isSample)
        ? []
        : [
            {
              id: generateId('task'),
              title: 'Solve 15 Kinematics numericals (Sample)',
              subjectId: 'sub-phy',
              topic: 'Kinematics',
              dueDate: today,
              priority: 'high' as const,
              plannedMinutes: 45,
              completed: false,
              isSample: true,
              createdAt: now,
            },
            {
              id: generateId('task'),
              title: 'Revise Periodic Trends notes (Sample)',
              subjectId: 'sub-chem',
              topic: 'Atomic Structure',
              dueDate: addDays(today, 1),
              priority: 'medium' as const,
              plannedMinutes: 30,
              completed: false,
              isSample: true,
              createdAt: now,
            },
          ]),
    ]);
    pushToast('info', 'Loaded sample week (labeled as Sample; real entries preserved)');
  }, [pushToast]);

  const clearSampleDemoData = useCallback(() => {
    setStudyLogs((prev) => prev.filter((l) => !l.isSample));
    setHomeworkItems((prev) => prev.filter((h) => !h.isSample));
    setExamPrepPlans((prev) => prev.filter((e) => !e.isSample));
    setRevisions((prev) => prev.filter((r) => !r.isSample));
    setPlannerTasks((prev) => prev.filter((t) => !t.isSample));
    pushToast('info', 'Cleared sample demonstration data; real study records preserved');
  }, [pushToast]);

  const resetAllData = useCallback(async () => {
    await clearWorkspaceStorage(activeScope);
    setProfile({
      ...DEFAULT_PROFILE,
      name: authUser?.displayName || DEFAULT_PROFILE.name,
    });
    setSubjects(DEFAULT_SUBJECTS);
    setStudyLogs([]);
    setPlannerTasks([]);
    setDailySessions([]);
    setStudyPlans([]);
    setHomeworkItems([]);
    setExamPrepPlans([]);
    setTimetableSlots([]);
    setNotesDocs([]);
    setLearningProgress([]);
    setExams(SAMPLE_EXAMS);
    setDailyQuizAttempts([]);
    setMistakeNotebook([]);
    setSelectedMarksheetRef(null);
    setWorksheets(SAMPLE_WORKSHEETS);
    setRevisions([]);
    setFlashcards([]);
    setFocusSessions([]);
    setDsaProgress([]);
    setChatConversations([]);
    setDismissedAlerts([]);
    setAiPerformanceAnalysis(null);
    pushToast('info', 'Application data reset to clean initial state');
  }, [activeScope, authUser?.displayName, pushToast]);

  const completeOnboarding = useCallback(
    (profilePatch: Partial<StudentProfile>) => {
      const completedAt = new Date().toISOString();
      setProfile((prev) => ({
        ...prev,
        ...profilePatch,
        email: authUser?.email || profilePatch.email || prev.email || '',
        authProvider: authUser ? 'google' : 'guest',
        onboardingCompleted: true,
        onboardingCompletedAt: completedAt,
        onboardingLastStep: 5,
      }));
      clearOnboardingDraftRaw(activeScope, guestSessionId);
      if (!authUser) {
        markGuestOnboardingCompleteInSession();
      }
      saveWelcomeDismissed(true);
      setWelcomeOpenState(false);
      setOnboardingOpenState(false);
      setActiveSection('dashboard');
      pushToast('success', 'Learning profile saved — welcome to your personalized Dashboard!');
    },
    [activeScope, authUser, guestSessionId, pushToast, setActiveSection]
  );

  const value: StudyContextValue = {
    hydrated,
    startupPhase,
    initError,
    storageWarning,
    dismissStorageWarning,
    retryInitialization,
    guestId,
    notFoundPath,
    clearNotFound,
    theme,
    setTheme,
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    globalSearch,
    setGlobalSearch,
    authUser,
    authLoading,
    firebaseAuthAvailable: hasFirebaseConfig(),
    guestSessionId,
    welcomeOpen,
    setWelcomeOpen,
    continueAsGuest,
    signInGoogle,
    logoutAccount,
    endGuestSession,
    isFullscreen,
    toggleFullscreen,
    aiStatus,
    refreshAIStatus,
    aiPerformanceAnalysis,
    aiPerformanceLoading,
    aiPerformanceError,
    runAIPerformanceAnalysis,
    profile,
    updateProfile,
    subjects,
    addSubject,
    updateSubject,
    deleteSubject,
    studyLogs,
    addStudyEntry,
    updateStudyEntry,
    deleteStudyEntry,
    plannerTasks,
    addPlannerTask,
    updatePlannerTask,
    togglePlannerTask,
    deletePlannerTask,
    dailySessions,
    addDailySession,
    addDailySessionsBatch,
    updateDailySession,
    toggleDailySessionComplete,
    deleteDailySession,
    studyPlans,
    addStudyPlan,
    deleteStudyPlan,
    homeworkItems,
    addHomeworkItem,
    updateHomeworkItem,
    toggleHomeworkComplete,
    deleteHomeworkItem,
    examPrepPlans,
    addExamPrepPlan,
    updateExamPrepPlan,
    deleteExamPrepPlan,
    timetableSlots,
    addTimetableSlot,
    updateTimetableSlot,
    deleteTimetableSlot,
    replaceTimetableSlots,
    notesDocs,
    createNoteDoc,
    updateNoteDoc,
    duplicateNoteDoc,
    deleteNoteDoc,
    learningProgress,
    toggleLearningComplete,
    toggleLearningBookmark,
    setLearningState,
    exams,
    addExam,
    deleteExam,
    deleteExamAttempt,
    submitExamAttempt,
    updateExamManualMarks,
    saveAttemptMarksheetInsight,
    selectedMarksheetRef,
    openMarksheet,
    clearSelectedMarksheet,
    dailyQuizAttempts,
    submitDailyQuizAttempt,
    deleteDailyQuizAttempt,
    mistakeNotebook,
    addMistakesToNotebook,
    markMistakePracticed,
    deleteMistakeEntry,
    worksheets,
    addWorksheet,
    updateWorksheet,
    deleteWorksheet,
    submitWorksheetAttempt,
    revisions,
    addRevisionItem,
    completeRevisionRound,
    deleteRevisionItem,
    updateRevisionIntervals,
    flashcards,
    addFlashcards,
    deleteFlashcard,
    focusSessions,
    recordFocusSession,
    dsaProgress,
    toggleDsaComplete,
    markDsaExerciseSolved,
    saveDsaNotes,
    chatConversations,
    createChatConversation,
    appendChatMessages,
    replaceLastAssistantMessage,
    clearChatConversation,
    deleteChatConversation,
    todayMinutes,
    monthlyMinutes,
    weeklyProgress,
    studyStreak,
    revisionStreak,
    subjectStats,
    strongestSubject,
    weakestSubjects,
    smartAlerts,
    activeAlerts,
    dismissAlert,
    restoreDismissedAlerts,
    balanceObservations,
    badges,
    entryModalOpen,
    editingEntry,
    openAddEntryModal,
    openEditEntryModal,
    closeEntryModal,
    onboardingOpen,
    onboardingMode,
    setOnboardingOpen,
    openOnboardingEdit,
    completeOnboarding,
    toasts,
    pushToast,
    exportBackupJson,
    exportStudyLogsCsv,
    importBackupJson,
    hasSampleData,
    loadSampleDemoWeek,
    clearSampleDemoData,
    resetAllData,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
