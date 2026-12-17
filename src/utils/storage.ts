import {
  ChatConversation,
  DsaProgressRecord,
  ExamRecord,
  FlashcardItem,
  FocusSessionRecord,
  LearningProgressRecord,
  NoteDocument,
  PlannerTask,
  RevisionItem,
  StudentProfile,
  StudyEntry,
  StudySprintBackup,
  SubjectItem,
  ThemeMode,
  TimetableSlot,
  WorksheetRecord,
} from '../types/studysprint';

const DB_NAME = 'studysprint_db';
const DB_VERSION = 1;
const STORE_KEY = 'workspace_state';
const LS_THEME_KEY = 'studysprint_theme';
const LS_SIDEBAR_KEY = 'studysprint_sidebar_collapsed';
const LS_FALLBACK_KEY = 'studysprint_idb_fallback';

export const DEFAULT_SUBJECTS: SubjectItem[] = [
  {
    id: 'sub-math',
    name: 'Mathematics',
    color: '#6366f1',
    priority: 'high',
    topics: ['Quadratic Equations', 'Trigonometry', 'Calculus Basics', 'Probability'],
    archived: false,
  },
  {
    id: 'sub-phy',
    name: 'Physics',
    color: '#06b6d4',
    priority: 'high',
    topics: ['Kinematics', 'Laws of Motion', 'Optics', 'Current Electricity'],
    archived: false,
  },
  {
    id: 'sub-chem',
    name: 'Chemistry',
    color: '#10b981',
    priority: 'medium',
    topics: ['Atomic Structure', 'Chemical Bonding', 'Thermodynamics', 'Organic Chemistry'],
    archived: false,
  },
  {
    id: 'sub-cs',
    name: 'Computer Science',
    color: '#8b5cf6',
    priority: 'medium',
    topics: ['Arrays & Strings', 'Recursion', 'Sorting Algorithms', 'SQL & Databases'],
    archived: false,
  },
  {
    id: 'sub-eng',
    name: 'English',
    color: '#f59e0b',
    priority: 'low',
    topics: ['Reading Comprehension', 'Essay Structure', 'Grammar & Editing'],
    archived: false,
  },
];

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Student',
  studentClass: '11',
  board: 'CBSE',
  school: '',
  avatarId: 'indigo',
  academicGoals: 'Build steady daily study momentum and stay ahead of weekly revisions.',
  targetExaminations: '',
  careerAspirations: '',
  strongSubjects: [],
  weakSubjects: [],
  currentPerformance: '',
  dailyAvailableHours: 2.5,
  preferredStudyTimings: 'Morning concept study, evening problem solving',
  upcomingExamsNote: '',
  personalChallenges: '',
  language: 'English',
  studyPreferences: '45-minute focused blocks with concise summary notes',
  improvementAreas: ['Time Management', 'Regular Revision'],
  interests: ['Science', 'Programming'],
  weeklyGoalHours: 14,
  onboardingCompleted: false,
  notificationsEnabled: true,
  browserNotificationsEnabled: false,
  defaultRevisionIntervals: [1, 3, 7, 14, 30],
  aiEnabled: true,
  aiModel: 'gemini-4-hydrogen',
};

export interface PersistedWorkspaceState {
  schemaVersion: number;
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

export function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(LS_THEME_KEY);
    if (saved === 'dark' || saved === 'amoled' || saved === 'light') return saved;
  } catch {
    // ignore storage access error
  }
  return 'dark';
}

export function saveThemePreference(theme: ThemeMode): void {
  try {
    localStorage.setItem(LS_THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function getInitialSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(LS_SIDEBAR_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(LS_SIDEBAR_KEY, String(collapsed));
  } catch {
    // ignore
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KEY)) {
        db.createObjectStore(STORE_KEY);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function loadWorkspaceFromStorage(): Promise<PersistedWorkspaceState | null> {
  try {
    const db = await openDB();
    const result = await new Promise<PersistedWorkspaceState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KEY, 'readonly');
      const store = tx.objectStore(STORE_KEY);
      const getReq = store.get('main');
      getReq.onsuccess = () => resolve((getReq.result as PersistedWorkspaceState) || null);
      getReq.onerror = () => reject(getReq.error);
    });
    if (result) return result;
  } catch {
    // fallback to localStorage if IndexedDB blocked (e.g. restricted private mode)
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedWorkspaceState;
    }
  } catch {
    // ignore corrupt fallback
  }
  return null;
}

export async function saveWorkspaceToStorage(state: PersistedWorkspaceState): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KEY, 'readwrite');
      const store = tx.objectStore(STORE_KEY);
      const putReq = store.put(state, 'main');
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
  } catch {
    // ignore IDB error and mirror to localStorage below
  }

  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // quota exceeded or unavailable
  }
}

export async function clearWorkspaceStorage(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_KEY, 'readwrite');
      tx.objectStore(STORE_KEY).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(LS_FALLBACK_KEY);
  } catch {
    // ignore
  }
}

export function validateBackupPayload(raw: unknown): raw is StudySprintBackup {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.schemaVersion !== 'number') return false;
  if (!obj.profile || typeof obj.profile !== 'object') return false;
  if (!Array.isArray(obj.subjects) || !Array.isArray(obj.studyLogs)) return false;
  return true;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
