import { NavSection } from '../types/studysprint';

export type RouteResolution =
  | { kind: 'app'; section: NavSection }
  | { kind: 'welcome' }
  | { kind: 'showcase' }
  | { kind: 'onboarding' }
  | { kind: 'not_found'; path: string };

const PATH_TO_SECTION: Record<string, NavSection> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
  '/auth': 'dashboard',
  '/login': 'dashboard',
  '/signin': 'dashboard',
  '/signup': 'dashboard',
  '/register': 'dashboard',
  '/assistant': 'assistant',
  '/planner': 'planner',
  '/history': 'history',
  '/study-log': 'history',
  '/subjects': 'subjects',
  '/notes': 'notes',
  '/revisions': 'revisions',
  '/tests': 'tests',
  '/daily-quiz': 'daily-quiz',
  '/test-history': 'test-history',
  '/marksheets': 'marksheets',
  '/results': 'marksheets',
  '/mistakes': 'mistakes',
  '/test-analytics': 'test-analytics',
  '/homework': 'homework',
  '/exams': 'exams',
  '/calendar': 'calendar',
  '/analytics': 'analytics',
  '/achievements': 'achievements',
  '/notifications': 'notifications',
  '/profile': 'profile',
  '/settings': 'settings',
  '/focus': 'focus',
  '/timetable': 'timetable',
  '/learning': 'learning',
  '/careers': 'learning',
  '/worksheets': 'worksheets',
  '/periodic-table': 'periodic-table',
  '/calculator': 'calculator',
  '/dsa': 'dsa',
};

const SECTION_TO_PATH: Record<NavSection, string> = {
  dashboard: '/',
  assistant: '/assistant',
  planner: '/planner',
  history: '/history',
  subjects: '/subjects',
  notes: '/notes',
  revisions: '/revisions',
  tests: '/tests',
  'daily-quiz': '/daily-quiz',
  'test-history': '/test-history',
  marksheets: '/marksheets',
  mistakes: '/mistakes',
  'test-analytics': '/test-analytics',
  homework: '/homework',
  exams: '/exams',
  calendar: '/calendar',
  analytics: '/analytics',
  achievements: '/achievements',
  notifications: '/notifications',
  profile: '/profile',
  settings: '/settings',
  focus: '/focus',
  timetable: '/timetable',
  learning: '/learning',
  worksheets: '/worksheets',
  'periodic-table': '/periodic-table',
  calculator: '/calculator',
  dsa: '/dsa',
};

export function normalizePathname(pathname: string): string {
  const trimmed = (pathname || '/').trim().toLowerCase();
  if (trimmed === '/' || trimmed === '') return '/';
  return trimmed.replace(/\/+$/, '');
}

export function isLegacyAuthPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return (
    normalized === '/auth' ||
    normalized === '/login' ||
    normalized === '/signin' ||
    normalized === '/signup' ||
    normalized === '/register'
  );
}

export function resolveRouteFromPath(pathname: string): RouteResolution {
  const normalized = normalizePathname(pathname);
  if (normalized === '/welcome') {
    return { kind: 'welcome' };
  }
  if (isLegacyAuthPath(normalized)) {
    return { kind: 'app', section: 'dashboard' };
  }
  if (normalized === '/showcase' || normalized === '/sculpture') {
    return { kind: 'showcase' };
  }
  if (normalized === '/onboarding' || normalized === '/setup') {
    return { kind: 'onboarding' };
  }
  const matched = PATH_TO_SECTION[normalized];
  if (matched) {
    return { kind: 'app', section: matched };
  }
  return { kind: 'not_found', path: pathname || '/' };
}

export function getPathForSection(section: NavSection): string {
  return SECTION_TO_PATH[section] || '/';
}
