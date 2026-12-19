import {
  AvatarConfig,
  ChatConversation,
  DailyQuizAttempt,
  DailyScheduleSession,
  DsaProgressRecord,
  ExamPrepPlan,
  ExamRecord,
  FlashcardItem,
  FocusSessionRecord,
  GradeBand,
  HomeworkItem,
  LearningProgressRecord,
  MistakeEntry,
  NoteDocument,
  PlannerTask,
  RevisionItem,
  StudentProfile,
  StudyEntry,
  StudyPlanRecord,
  StudySprintBackup,
  SubjectItem,
  ThemeColorId,
  ThemeMode,
  TimetableSlot,
  WorksheetRecord,
} from '../types/studysprint';

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  style: 'scholar',
  skinColor: '#F3C9A5',
  hairStyle: 'parted',
  hairColor: '#1E293B',
  faceStyle: 'oval',
  eyes: 'classic',
  clothing: 'hoodie',
  clothingColor: '#4F46E5',
  accessory: 'none',
  bgColor: '#EEF2FF',
  avatarTheme: 'indigo',
  frameShape: 'rounded_square',
};

export const DEFAULT_GRADING_SCALE: GradeBand[] = [
  { label: 'A1', minPercent: 91, remark: 'Outstanding', colorHex: '#10B981' },
  { label: 'A2', minPercent: 81, remark: 'Excellent', colorHex: '#06B6D4' },
  { label: 'B1', minPercent: 71, remark: 'Very Good', colorHex: '#3B82F6' },
  { label: 'B2', minPercent: 61, remark: 'Good', colorHex: '#6366F1' },
  { label: 'C1', minPercent: 51, remark: 'Satisfactory', colorHex: '#8B5CF6' },
  { label: 'C2', minPercent: 41, remark: 'Developing', colorHex: '#F59E0B' },
  { label: 'D', minPercent: 33, remark: 'Pass / Needs Practice', colorHex: '#F97316' },
  { label: 'E', minPercent: 0, remark: 'Needs Intensive Support', colorHex: '#EF4444' },
];

const DB_NAME = 'studysprint_db';
const DB_VERSION = 1;
const STORE_KEY = 'workspace_state';
const LS_THEME_KEY = 'studysprint_theme';
const LS_THEME_COLOR_KEY = 'studysprint_theme_color';
const LS_THEME_CUSTOM_HEX_KEY = 'studysprint_theme_custom_hex';
const LS_SIDEBAR_KEY = 'studysprint_sidebar_collapsed';
const LS_FALLBACK_KEY = 'studysprint_idb_fallback';
const LS_WELCOME_DISMISSED_KEY = 'studysprint_auth_welcome_dismissed';
const LS_GUEST_ID_KEY = 'studysprint_guest_id';
const SS_GUEST_SESSION_ID_KEY = 'studysprint_guest_session_id';
const SS_GUEST_ONBOARDING_DONE_KEY = 'studysprint_guest_onboarding_done';
const LS_ONBOARDING_DRAFT_PREFIX = 'studysprint_onboarding_draft_v2_';

export function getOrCreateGuestId(): string {
  try {
    const existing = localStorage.getItem(LS_GUEST_ID_KEY);
    if (existing && existing.startsWith('guest-')) {
      return existing;
    }
    const created = generateId('guest');
    localStorage.setItem(LS_GUEST_ID_KEY, created);
    return created;
  } catch {
    return 'guest-ephemeral';
  }
}

export function getActiveGuestSessionId(): string | null {
  try {
    const id = sessionStorage.getItem(SS_GUEST_SESSION_ID_KEY);
    return id && id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

export function startNewGuestSession(): string {
  const newSessionId = generateId('gsess');
  try {
    sessionStorage.setItem(SS_GUEST_SESSION_ID_KEY, newSessionId);
    sessionStorage.setItem(SS_GUEST_ONBOARDING_DONE_KEY, 'false');
  } catch {
    // ignore storage errors
  }
  return newSessionId;
}

export function ensureActiveGuestSession(): string {
  const existing = getActiveGuestSessionId();
  if (existing) return existing;
  return startNewGuestSession();
}

export function isGuestOnboardingCompleteInSession(): boolean {
  try {
    return (
      Boolean(sessionStorage.getItem(SS_GUEST_SESSION_ID_KEY)) &&
      sessionStorage.getItem(SS_GUEST_ONBOARDING_DONE_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

export function markGuestOnboardingCompleteInSession(): void {
  try {
    if (!sessionStorage.getItem(SS_GUEST_SESSION_ID_KEY)) {
      sessionStorage.setItem(SS_GUEST_SESSION_ID_KEY, generateId('gsess'));
    }
    sessionStorage.setItem(SS_GUEST_ONBOARDING_DONE_KEY, 'true');
  } catch {
    // ignore
  }
}

export function clearGuestSession(): void {
  try {
    const oldSessionId = sessionStorage.getItem(SS_GUEST_SESSION_ID_KEY);
    if (oldSessionId) {
      sessionStorage.removeItem(`${LS_ONBOARDING_DRAFT_PREFIX}guest_${oldSessionId}`);
    }
    sessionStorage.removeItem(SS_GUEST_SESSION_ID_KEY);
    sessionStorage.removeItem(SS_GUEST_ONBOARDING_DONE_KEY);
  } catch {
    // ignore
  }
}

export function getOnboardingDraftKey(scope: string, guestSessionId?: string | null): string {
  if (scope === 'guest' || !scope) {
    return `${LS_ONBOARDING_DRAFT_PREFIX}guest_${guestSessionId || 'active'}`;
  }
  return `${LS_ONBOARDING_DRAFT_PREFIX}user_${scope}`;
}

export function loadOnboardingDraftRaw<T>(scope: string, guestSessionId?: string | null): T | null {
  try {
    const key = getOnboardingDraftKey(scope, guestSessionId);
    const store = scope === 'guest' || !scope ? sessionStorage : localStorage;
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveOnboardingDraftRaw<T>(scope: string, data: T, guestSessionId?: string | null): void {
  try {
    const key = getOnboardingDraftKey(scope, guestSessionId);
    const store = scope === 'guest' || !scope ? sessionStorage : localStorage;
    store.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function clearOnboardingDraftRaw(scope: string, guestSessionId?: string | null): void {
  try {
    const key = getOnboardingDraftKey(scope, guestSessionId);
    const store = scope === 'guest' || !scope ? sessionStorage : localStorage;
    store.removeItem(key);
  } catch {
    // ignore
  }
}

function getStorageKeyForScope(scope: string): string {
  return scope === 'guest' || !scope ? 'main' : `user:${scope}`;
}

function getLsFallbackKeyForScope(scope: string): string {
  return scope === 'guest' || !scope ? LS_FALLBACK_KEY : `${LS_FALLBACK_KEY}_${scope}`;
}

export const DEFAULT_SUBJECTS: SubjectItem[] = [
  {
    id: 'sub-math',
    name: 'Mathematics',
    color: '#6366F1',
    priority: 'high',
    topics: ['Number Systems', 'Linear Equations', 'Geometry Basics', 'Probability'],
    chapters: ['Number Systems', 'Algebra & Equations', 'Geometry & Mensuration', 'Statistics & Probability'],
    confidenceRating: 3,
    archived: false,
  },
  {
    id: 'sub-phy',
    name: 'Physics',
    color: '#06B6D4',
    priority: 'high',
    topics: ['Motion & Graphs', 'Force & Laws of Motion', 'Work & Energy', 'Sound & Optics'],
    chapters: ['Motion', 'Force & Laws of Motion', 'Gravitation & Energy', 'Waves & Optics'],
    confidenceRating: 3,
    archived: false,
  },
  {
    id: 'sub-chem',
    name: 'Chemistry',
    color: '#10B981',
    priority: 'medium',
    topics: ['Matter & Properties', 'Atoms & Molecules', 'Structure of Atom', 'Chemical Reactions'],
    chapters: ['Matter Around Us', 'Atoms & Molecules', 'Atomic Structure', 'Chemical Reactions'],
    confidenceRating: 3,
    archived: false,
  },
  {
    id: 'sub-cs',
    name: 'Computer Science',
    color: '#8B5CF6',
    priority: 'medium',
    topics: ['Problem Solving', 'Arrays & Strings', 'Python / Logic Building', 'Data Basics'],
    chapters: ['Digital Literacy & Logic', 'Programming Fundamentals', 'Data Structures Intro', 'Databases'],
    confidenceRating: 4,
    archived: false,
  },
  {
    id: 'sub-eng',
    name: 'English',
    color: '#F59E0B',
    priority: 'low',
    topics: ['Reading Comprehension', 'Essay & Letter Writing', 'Grammar & Editing'],
    chapters: ['Reading Skills', 'Writing & Expression', 'Grammar & Literature'],
    confidenceRating: 4,
    archived: false,
  },
  {
    id: 'sub-sst',
    name: 'Social Science',
    color: '#EC4899',
    priority: 'medium',
    topics: ['Modern History', 'Geography & Climate', 'Civics & Constitution'],
    chapters: ['History', 'Geography', 'Political Science'],
    confidenceRating: 3,
    archived: false,
  },
  {
    id: 'sub-eco',
    name: 'Economics',
    color: '#3B82F6',
    priority: 'medium',
    topics: ['Basic Economic Concepts', 'Resources & People', 'Markets & Production'],
    chapters: ['Understanding Economy', 'Human Capital & Sectors', 'Poverty & Growth'],
    confidenceRating: 3,
    archived: false,
  },
  {
    id: 'sub-bio',
    name: 'Biology',
    color: '#14B8A6',
    priority: 'medium',
    topics: ['Cell Structure', 'Tissues', 'Life Processes', 'Diversity & Environment'],
    chapters: ['Fundamental Unit of Life', 'Tissues & Systems', 'Natural Resources'],
    confidenceRating: 3,
    archived: false,
  },
];

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Student',
  preferredName: '',
  email: '',
  authProvider: 'guest',
  studentClass: '11',
  board: 'CBSE',
  school: '',
  schoolName: 'StudySprint Academy (Configurable)',
  section: 'A',
  rollNumber: '',
  academicSession: '2026–27',
  gradingScale: DEFAULT_GRADING_SCALE,
  avatarId: 'indigo',
  avatarConfig: DEFAULT_AVATAR_CONFIG,
  academicGoals: 'Build steady daily study momentum and stay ahead of weekly revisions.',
  targetExaminations: '',
  careerAspirations: '',
  favouriteSubject: '',
  mostDifficultSubject: '',
  subjectToImprove: '',
  strongTopics: [],
  strugglingTopics: [],
  strongSubjects: [],
  weakSubjects: [],
  difficultChapters: '',
  difficultChaptersList: [],
  currentPerformance: '',
  dailyAvailableHours: 2.5,
  preferredStudyTimings: 'Morning concept study, evening problem solving',
  schoolTimings: '08:00 AM - 02:30 PM',
  schoolStartTime: '08:00',
  schoolEndTime: '14:30',
  tuitionTimings: '',
  tuitionStartTime: '',
  tuitionEndTime: '',
  sleepTimings: '11:00 PM - 06:30 AM',
  sleepStartTime: '23:00',
  sleepEndTime: '06:30',
  breakPreferences: '10 min break after every 45 min block',
  homeworkLoad: 'Moderate daily assignments (~45 mins)',
  upcomingExamsNote: '',
  personalChallenges: '',
  studyChallenges: [],
  language: 'English',
  preferredExplanationStyle: 'step_by_step',
  learningFormats: ['examples', 'step-by-step'],
  studyPreferences: '45-minute focused blocks with concise summary notes',
  improvementAreas: ['Time Management', 'Regular Revision'],
  interests: ['Science', 'Programming'],
  weeklyGoalHours: 14,
  onboardingCompleted: false,
  onboardingLastStep: 0,
  notificationsEnabled: true,
  browserNotificationsEnabled: false,
  quietHoursEnabled: false,
  quietHoursStart: '22:30',
  quietHoursEnd: '06:30',
  defaultRevisionIntervals: [1, 3, 7, 14, 30],
  aiEnabled: true,
  aiModel: 'gemini-4-hydrogen',
  soundEffectsEnabled: false,
};

export interface PersistedWorkspaceState {
  schemaVersion: number;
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

export function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(LS_THEME_KEY);
    if (saved === 'dark' || saved === 'amoled' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore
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

const VALID_THEME_COLORS: ReadonlySet<ThemeColorId> = new Set([
  'aether',
  'mono',
  'blue',
  'emerald',
  'violet',
  'rose',
  'amber',
  'cyan',
  'slate',
  'custom',
]);

export function getInitialThemeColor(): ThemeColorId {
  try {
    const saved = localStorage.getItem(LS_THEME_COLOR_KEY) as ThemeColorId | null;
    if (saved && VALID_THEME_COLORS.has(saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'aether';
}

export function saveThemeColorPreference(colorId: ThemeColorId): void {
  try {
    localStorage.setItem(LS_THEME_COLOR_KEY, colorId);
  } catch {
    // ignore
  }
}

export function getInitialCustomThemeHex(): string {
  try {
    const saved = localStorage.getItem(LS_THEME_CUSTOM_HEX_KEY);
    if (saved && /^#[0-9a-fA-F]{6}$/.test(saved)) {
      return saved.toUpperCase();
    }
  } catch {
    // ignore
  }
  return '#6B8AFD';
}

export function saveCustomThemeHex(hex: string): void {
  try {
    localStorage.setItem(LS_THEME_CUSTOM_HEX_KEY, hex.toUpperCase());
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

export function getInitialWelcomeDismissed(): boolean {
  try {
    return localStorage.getItem(LS_WELCOME_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveWelcomeDismissed(dismissed: boolean): void {
  try {
    localStorage.setItem(LS_WELCOME_DISMISSED_KEY, String(dismissed));
  } catch {
    // ignore
  }
}

export function hasExistingLocalWorkspaceSync(): boolean {
  try {
    if (localStorage.getItem(LS_FALLBACK_KEY)) return true;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_FALLBACK_KEY)) return true;
    }
    return false;
  } catch {
    return false;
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

export async function loadWorkspaceFromStorage(
  scope = 'guest'
): Promise<{ data: PersistedWorkspaceState | null; storageWarning: string | null }> {
  const idbKey = getStorageKeyForScope(scope);
  const lsKey = getLsFallbackKeyForScope(scope);
  let idbFailed = false;

  try {
    const db = await openDB();
    const result = await new Promise<PersistedWorkspaceState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KEY, 'readonly');
      const store = tx.objectStore(STORE_KEY);
      const getReq = store.get(idbKey);
      getReq.onsuccess = () => resolve((getReq.result as PersistedWorkspaceState) || null);
      getReq.onerror = () => reject(getReq.error);
    });
    if (result) {
      return { data: result, storageWarning: null };
    }
  } catch {
    idbFailed = true;
  }

  try {
    const raw = localStorage.getItem(lsKey);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedWorkspaceState;
      return { data: parsed, storageWarning: idbFailed ? 'IndexedDB unavailable; restored from browser backup storage.' : null };
    }
    return { data: null, storageWarning: null };
  } catch {
    return {
      data: null,
      storageWarning: idbFailed
        ? 'Browser storage appears unavailable or corrupted. You can still use StudySprint and export backups manually.'
        : 'Saved local backup data was corrupted and skipped safely.',
    };
  }
}

export async function saveWorkspaceToStorage(
  state: PersistedWorkspaceState,
  scope = 'guest'
): Promise<boolean> {
  const idbKey = getStorageKeyForScope(scope);
  const lsKey = getLsFallbackKeyForScope(scope);
  let savedAny = false;

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KEY, 'readwrite');
      const store = tx.objectStore(STORE_KEY);
      const putReq = store.put(state, idbKey);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
    savedAny = true;
  } catch {
    // ignore IDB error and mirror to localStorage below
  }

  try {
    localStorage.setItem(lsKey, JSON.stringify(state));
    savedAny = true;
  } catch {
    // quota exceeded or unavailable
  }

  return savedAny;
}

export async function clearWorkspaceStorage(scope = 'guest'): Promise<void> {
  const idbKey = getStorageKeyForScope(scope);
  const lsKey = getLsFallbackKeyForScope(scope);
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_KEY, 'readwrite');
      tx.objectStore(STORE_KEY).delete(idbKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(lsKey);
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
