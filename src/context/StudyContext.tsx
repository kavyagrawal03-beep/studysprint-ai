import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AIPerformanceAnalysis,
  ChatConversation,
  ChatMessage,
  DsaProgressRecord,
  ExamAttempt,
  ExamRecord,
  FlashcardItem,
  FocusSessionRecord,
  LearningProgressRecord,
  NavSection,
  NoteDocument,
  PlannerTask,
  RevisionItem,
  SmartAlert,
  StudentProfile,
  StudyEntry,
  StudySprintBackup,
  SubjectItem,
  ThemeMode,
  TimetableSlot,
  TopicMasteryState,
  WorksheetAttempt,
  WorksheetRecord,
} from '../types/studysprint';
import { addDays, getTodayStr, parseLocalDate } from '../utils/date';
import {
  clearWorkspaceStorage,
  DEFAULT_PROFILE,
  DEFAULT_SUBJECTS,
  downloadTextFile,
  generateId,
  getInitialSidebarCollapsed,
  getInitialTheme,
  loadWorkspaceFromStorage,
  PersistedWorkspaceState,
  saveSidebarCollapsed,
  saveThemePreference,
  saveWorkspaceToStorage,
  validateBackupPayload,
} from '../utils/storage';
import { asArray, sanitizeStudyLogs, sanitizeSubjects } from '../utils/sanitize';
import {
  computeBadges,
  computeRevisionStreak,
  computeStudyStreak,
  computeSubjectStats,
  computeWeakestSubjects,
  computeWeeklyProgress,
  generateSmartAlerts,
  generateStudyBalanceObservations,
  SubjectStats,
  WeakestSubjectResult,
} from '../utils/analytics';
import { SAMPLE_EXAMS, SAMPLE_WORKSHEETS } from '../data/learningData';
import { AIStatusResponse, analyzePerformanceWithAI, fetchAIStatus } from '../services/aiClient';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface StudyEntryInput {
  date: string;
  subjectId: string;
  topic: string;
  minutes: number;
  confidence: number;
  source?: 'manual' | 'focus';
  notes?: string;
  allowDuplicate?: boolean;
}

interface StudyContextValue {
  hydrated: boolean;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  globalSearch: string;
  setGlobalSearch: (v: string) => void;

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

  timetableSlots: TimetableSlot[];
  addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => void;
  updateTimetableSlot: (id: string, patch: Partial<TimetableSlot>) => void;
  deleteTimetableSlot: (id: string) => void;
  replaceTimetableSlots: (slots: Omit<TimetableSlot, 'id'>[]) => void;

  notesDocs: NoteDocument[];
  createNoteDoc: (title?: string, folder?: string) => NoteDocument;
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
  submitExamAttempt: (examId: string, attempt: Omit<ExamAttempt, 'id'>) => void;
  updateExamManualMarks: (examId: string, attemptId: string, manualMarks: Record<string, number>) => void;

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
  clearChatConversation: (convId: string) => void;
  deleteChatConversation: (convId: string) => void;

  // Derived analytics
  weeklyProgress: ReturnType<typeof computeWeeklyProgress>;
  studyStreak: number;
  revisionStreak: number;
  subjectStats: SubjectStats[];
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
  setOnboardingOpen: (v: boolean) => void;

  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], text: string) => void;

  // Data portability
  exportBackupJson: () => void;
  exportStudyLogsCsv: () => void;
  importBackupJson: (raw: unknown) => { ok: boolean; error?: string };
  loadSampleDemoWeek: () => void;
  resetAllData: () => Promise<void>;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hydrated, setHydrated] = useState(false);
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(getInitialSidebarCollapsed);
  const [globalSearch, setGlobalSearch] = useState('');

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
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [notesDocs, setNotesDocs] = useState<NoteDocument[]>([]);
  const [learningProgress, setLearningProgress] = useState<LearningProgressRecord[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>(SAMPLE_EXAMS);
  const [worksheets, setWorksheets] = useState<WorksheetRecord[]>(SAMPLE_WORKSHEETS);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSessionRecord[]>([]);
  const [dsaProgress, setDsaProgress] = useState<DsaProgressRecord[]>([]);
  const [chatConversations, setChatConversations] = useState<ChatConversation[]>([]);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<StudyEntry | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const lastSubmitRef = useRef<{ signature: string; time: number } | null>(null);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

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
        theme === 'amoled' ? '#000000' : theme === 'dark' ? '#0b0f19' : '#f6f8fc'
      );
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    saveThemePreference(next);
  }, []);

  const setSidebarCollapsed = useCallback((v: boolean) => {
    setSidebarCollapsedState(v);
    saveSidebarCollapsed(v);
  }, []);

  useEffect(() => {
    let active = true;
    loadWorkspaceFromStorage().then((saved) => {
      if (!active) return;
      if (saved) {
        setProfile({ ...DEFAULT_PROFILE, ...saved.profile });
        setSubjects(sanitizeSubjects(saved.subjects).length ? sanitizeSubjects(saved.subjects) : DEFAULT_SUBJECTS);
        setStudyLogs(sanitizeStudyLogs(saved.studyLogs));
        setPlannerTasks(asArray(saved.plannerTasks));
        setTimetableSlots(asArray(saved.timetableSlots));
        setNotesDocs(asArray(saved.notesDocs));
        setLearningProgress(asArray(saved.learningProgress));
        setExams(asArray(saved.exams).length ? asArray(saved.exams) : SAMPLE_EXAMS);
        setWorksheets(asArray(saved.worksheets).length ? asArray(saved.worksheets) : SAMPLE_WORKSHEETS);
        setRevisions(asArray(saved.revisions));
        setFlashcards(asArray(saved.flashcards));
        setFocusSessions(asArray(saved.focusSessions));
        setDsaProgress(asArray(saved.dsaProgress));
        setChatConversations(asArray(saved.chatConversations));
        setDismissedAlerts(asArray(saved.dismissedAlerts));
        if (!saved.profile?.onboardingCompleted) {
          setOnboardingOpen(true);
        }
      } else {
        setOnboardingOpen(true);
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const snapshot: PersistedWorkspaceState = {
      schemaVersion: 1,
      profile,
      subjects,
      studyLogs,
      plannerTasks,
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
      dismissedAlerts,
    };
    const handle = setTimeout(() => {
      saveWorkspaceToStorage(snapshot);
    }, 120);
    return () => clearTimeout(handle);
  }, [
    hydrated,
    profile,
    subjects,
    studyLogs,
    plannerTasks,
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
  if (input.date > today) {
  return 'Study date cannot be in the future.';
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
        topic: input.topic.trim(),
        minutes: Math.round(input.minutes),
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
                topic: input.topic.trim(),
                minutes: Math.round(input.minutes),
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

  const createNoteDoc = useCallback((title = 'Untitled Study Note', folder = 'General') => {
    const now = Date.now();
    const doc: NoteDocument = {
      id: generateId('doc'),
      title,
      folder,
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
  }, []);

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

  const submitExamAttempt = useCallback((examId: string, attempt: Omit<ExamAttempt, 'id'>) => {
    setExams((prev) =>
      prev.map((e) =>
        e.id === examId
          ? { ...e, attempts: [...e.attempts, { ...attempt, id: generateId('att') }] }
          : e
      )
    );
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

  const clearChatConversation = useCallback((convId: string) => {
    setChatConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, messages: [], updatedAt: Date.now() } : c))
    );
  }, []);

  const deleteChatConversation = useCallback((convId: string) => {
    setChatConversations((prev) => prev.filter((c) => c.id !== convId));
  }, []);

  // Derived analytics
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
      }),
    [profile, subjects, studyLogs, revisions, plannerTasks, exams]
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
        studentClass: profile.studentClass,
        board: profile.board,
        academicGoals: profile.academicGoals,
        targetExaminations: profile.targetExaminations,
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
      };
      const result = await analyzePerformanceWithAI({ snapshot, model: profile.aiModel });
      setAiPerformanceAnalysis(result);
    } catch (err) {
      setAiPerformanceError(err instanceof Error ? err.message : 'Unable to run AI performance analysis.');
    } finally {
      setAiPerformanceLoading(false);
    }
  }, [profile, weeklyProgress, studyStreak, studyLogs.length, subjectStats, revisions, plannerTasks]);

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
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      theme,
      profile,
      subjects,
      studyLogs,
      plannerTasks,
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
      dismissedAlerts,
    };
    downloadTextFile(
      `studysprint-backup-${getTodayStr()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    pushToast('success', 'Full backup JSON downloaded');
  }, [
    theme,
    profile,
    subjects,
    studyLogs,
    plannerTasks,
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
    dismissedAlerts,
    pushToast,
  ]);

  const exportStudyLogsCsv = useCallback(() => {
    const header = ['Date', 'Subject', 'Topic', 'Minutes', 'Confidence', 'Source'];
    const rows = studyLogs.map((l) => [
      l.date,
      `"${l.subjectName.replace(/"/g, '""')}"`,
      `"${l.topic.replace(/"/g, '""')}"`,
      String(l.minutes),
      String(l.confidence),
      l.source,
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
      if (raw.theme === 'dark' || raw.theme === 'amoled' || raw.theme === 'light') {
        setTheme(raw.theme);
      }
      setProfile({ ...DEFAULT_PROFILE, ...raw.profile });
      setSubjects(sanitizeSubjects(raw.subjects).length ? sanitizeSubjects(raw.subjects) : DEFAULT_SUBJECTS);
      setStudyLogs(sanitizeStudyLogs(raw.studyLogs));
      setPlannerTasks(asArray(raw.plannerTasks));
      setTimetableSlots(asArray(raw.timetableSlots));
      setNotesDocs(asArray(raw.notesDocs));
      setLearningProgress(asArray(raw.learningProgress));
      setExams(asArray(raw.exams).length ? asArray(raw.exams) : SAMPLE_EXAMS);
      setWorksheets(asArray(raw.worksheets).length ? asArray(raw.worksheets) : SAMPLE_WORKSHEETS);
      setRevisions(asArray(raw.revisions));
      setFlashcards(asArray(raw.flashcards));
      setFocusSessions(asArray(raw.focusSessions));
      setDsaProgress(asArray(raw.dsaProgress));
      setChatConversations(asArray(raw.chatConversations));
      setDismissedAlerts(asArray(raw.dismissedAlerts));
      pushToast('success', 'Backup restored successfully');
      return { ok: true };
    },
    [setTheme, pushToast]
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
        topic: 'Quadratic Equations',
        minutes: 75,
        confidence: 4,
        source: 'manual',
        createdAt: now - 10000,
        updatedAt: now - 10000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -1),
        subjectId: 'sub-phy',
        subjectName: 'Physics',
        topic: 'Kinematics',
        minutes: 60,
        confidence: 3,
        source: 'focus',
        createdAt: now - 86400000,
        updatedAt: now - 86400000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -2),
        subjectId: 'sub-cs',
        subjectName: 'Computer Science',
        topic: 'Sorting Algorithms',
        minutes: 90,
        confidence: 5,
        source: 'manual',
        createdAt: now - 172800000,
        updatedAt: now - 172800000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -4),
        subjectId: 'sub-chem',
        subjectName: 'Chemistry',
        topic: 'Atomic Structure',
        minutes: 45,
        confidence: 2,
        source: 'manual',
        createdAt: now - 345600000,
        updatedAt: now - 345600000,
      },
      {
        id: generateId('log'),
        date: addDays(today, -5),
        subjectId: 'sub-math',
        subjectName: 'Mathematics',
        topic: 'Trigonometry',
        minutes: 80,
        confidence: 4,
        source: 'manual',
        createdAt: now - 432000000,
        updatedAt: now - 432000000,
      },
    ];
    setStudyLogs((prev) => [...sampleLogs, ...prev]);
    setRevisions((prev) =>
      prev.length > 0
        ? prev
        : [
            {
              id: generateId('rev'),
              subjectId: 'sub-chem',
              topic: 'Quantum Numbers & Orbitals',
              stageIndex: 1,
              intervals: [1, 3, 7, 14, 30],
              nextDueDate: today,
              completed: false,
              history: [
                { date: addDays(today, -3), stageIndex: 0, confidence: 3, completedAt: now - 259200000 },
              ],
              createdAt: now - 345600000,
            },
          ]
    );
    setPlannerTasks((prev) =>
      prev.length > 0
        ? prev
        : [
            {
              id: generateId('task'),
              title: 'Solve 15 Kinematics numericals',
              subjectId: 'sub-phy',
              topic: 'Kinematics',
              dueDate: today,
              priority: 'high',
              plannedMinutes: 45,
              completed: false,
              createdAt: now,
            },
            {
              id: generateId('task'),
              title: 'Revise Periodic Trends notes',
              subjectId: 'sub-chem',
              topic: 'Atomic Structure',
              dueDate: addDays(today, 1),
              priority: 'medium',
              plannedMinutes: 30,
              completed: false,
              createdAt: now,
            },
          ]
    );
    pushToast('info', 'Loaded sample study records for demonstration');
  }, [pushToast]);

  const resetAllData = useCallback(async () => {
    await clearWorkspaceStorage();
    setProfile(DEFAULT_PROFILE);
    setSubjects(DEFAULT_SUBJECTS);
    setStudyLogs([]);
    setPlannerTasks([]);
    setTimetableSlots([]);
    setNotesDocs([]);
    setLearningProgress([]);
    setExams(SAMPLE_EXAMS);
    setWorksheets(SAMPLE_WORKSHEETS);
    setRevisions([]);
    setFlashcards([]);
    setFocusSessions([]);
    setDsaProgress([]);
    setChatConversations([]);
    setDismissedAlerts([]);
    setAiPerformanceAnalysis(null);
    pushToast('info', 'Application data reset to clean initial state');
  }, [pushToast]);

  const value: StudyContextValue = {
    hydrated,
    theme,
    setTheme,
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    globalSearch,
    setGlobalSearch,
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
    submitExamAttempt,
    updateExamManualMarks,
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
    clearChatConversation,
    deleteChatConversation,
    weeklyProgress,
    studyStreak,
    revisionStreak,
    subjectStats,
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
    setOnboardingOpen,
    toasts,
    pushToast,
    exportBackupJson,
    exportStudyLogsCsv,
    importBackupJson,
    loadSampleDemoWeek,
    resetAllData,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
