import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Atom,
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Bot,
  Calculator,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Code2,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  NotebookPen,
  RefreshCw,
  ScrollText,
  Settings,
  Timer,
  TrendingUp,
  Trophy,
  User,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { NavSection } from '../types/studysprint';
import { useTranslation } from '../i18n/translations';
import { BrandLogo } from './BrandMark';
import { AETHER_EASE } from './MotionPrimitives';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const PRIMARY_NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'history', label: 'Study Tracker', icon: History },
  { id: 'planner', label: 'Study Planner', icon: Calendar },
  { id: 'focus', label: 'Focus Mode', icon: Timer },
  { id: 'revisions', label: 'Revision Center', icon: RefreshCw },
  { id: 'assistant', label: 'AI Study Assistant', icon: Bot },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements', icon: Trophy },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const TOOL_NAV_ITEMS: NavItemConfig[] = [
  { id: 'subjects', label: 'Subjects', icon: BookMarked },
  { id: 'notes', label: 'Notes Studio', icon: FileText },
  { id: 'tests', label: 'Test Centre', icon: Award },
  { id: 'daily-quiz', label: 'Daily Quiz', icon: Zap },
  { id: 'test-history', label: 'Test History', icon: ScrollText },
  { id: 'marksheets', label: 'Marksheets', icon: FileCheck2 },
  { id: 'mistakes', label: 'Mistake Notebook', icon: NotebookPen },
  { id: 'test-analytics', label: 'Performance Analytics', icon: TrendingUp },
  { id: 'homework', label: 'Homework', icon: ClipboardCheck },
  { id: 'exams', label: 'Exams', icon: CalendarDays },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'timetable', label: 'Weekly Timetable', icon: Clock },
  { id: 'learning', label: 'Learning & Careers', icon: BookOpen },
  { id: 'worksheets', label: 'Worksheets', icon: FileSpreadsheet },
  { id: 'periodic-table', label: 'Periodic Table', icon: Atom },
  { id: 'calculator', label: 'Scientific Calc', icon: Calculator },
  { id: 'dsa', label: 'DSA Lab', icon: Code2 },
];

export const NAV_ITEMS: NavItemConfig[] = [...PRIMARY_NAV_ITEMS, ...TOOL_NAV_ITEMS];

const PRIMARY_NAV_GROUPS: { label: string; ids: NavSection[] }[] = [
  {
    label: 'Workspace',
    ids: ['dashboard', 'profile', 'history', 'planner', 'focus', 'revisions', 'assistant', 'analytics', 'achievements', 'settings'],
  },
];

export const Sidebar: React.FC<{
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenFiles: () => void;
}> = ({ mobileOpen, onCloseMobile, onOpenFiles }) => {
  const { activeSection, setActiveSection, sidebarCollapsed, setSidebarCollapsed, activeAlerts, setWelcomeOpen } = useStudy();
  const { t } = useTranslation();
  const [toolsExpanded, setToolsExpanded] = useState<boolean>(() =>
    TOOL_NAV_ITEMS.some((item) => item.id === activeSection)
  );

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    onCloseMobile();
  };

  const primaryItemMap = new Map(PRIMARY_NAV_ITEMS.map((item) => [item.id, item]));

  const renderItem = (item: NavItemConfig) => {
    const Icon = item.icon;
    const active = activeSection === item.id;
    const label = t.nav[item.id] || item.label;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelect(item.id)}
        title={sidebarCollapsed ? label : undefined}
        aria-current={active ? 'page' : undefined}
        className={`group relative flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] active:scale-[0.985] ${
          active
            ? 'text-[var(--accent-primary)] font-semibold'
            : 'text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        {active && (
          <motion.span
            layoutId={mobileOpen ? 'aether-nav-indicator-mobile' : 'aether-nav-indicator'}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]"
            aria-hidden="true"
          />
        )}
        <span className="relative z-10 flex items-center gap-2.5 min-w-0">
          <Icon
            className={`h-[16px] w-[16px] shrink-0 transition-transform duration-150 group-hover:scale-110 ${
              active
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
            }`}
          />
          {!sidebarCollapsed && <span className="truncate">{label}</span>}
        </span>
        {!sidebarCollapsed && item.id === 'notifications' && activeAlerts.length > 0 && (
          <span className="relative z-10 flex h-5 min-w-[20px] items-center justify-center rounded-md bg-[var(--accent-primary)] px-1.5 font-mono text-[10px] font-semibold tabular-nums text-[var(--accent-contrast)]">
            {activeAlerts.length}
          </span>
        )}
      </button>
    );
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      <div className="flex h-[68px] items-center justify-between border-b border-[var(--border-hairline)] px-4">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center text-left rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <BrandLogo
            size={32}
            variant="aether"
            compact={sidebarCollapsed}
            subtitle="Aether Edition"
          />
        </button>

        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
        {PRIMARY_NAV_GROUPS.map((group) => {
          const items = group.ids
            .map((id) => primaryItemMap.get(id))
            .filter((item): item is NavItemConfig => Boolean(item));
          return (
            <div key={group.label} className="space-y-0.5">
              {!sidebarCollapsed && (
                <p className="ss-eyebrow px-3 pb-1.5">{group.label}</p>
              )}
              {items.map(renderItem)}
            </div>
          );
        })}

        <div className="border-t border-[var(--border-hairline)] pt-4 space-y-0.5">
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setToolsExpanded((v) => !v)}
              aria-expanded={toolsExpanded}
              className="ss-eyebrow flex w-full items-center justify-between px-3 pb-1.5 hover:text-[var(--text-primary)] transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <Wrench className="h-3 w-3 text-[var(--text-muted)]" />
                <span>More Tools &amp; Modules</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${toolsExpanded ? 'rotate-0' : '-rotate-90'}`}
              />
            </button>
          ) : null}

          <AnimatePresence initial={false}>
            {(sidebarCollapsed || toolsExpanded) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: AETHER_EASE }}
                className="overflow-hidden space-y-0.5"
              >
                {TOOL_NAV_ITEMS.map(renderItem)}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>

      <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-3 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenFiles();
          }}
          title={sidebarCollapsed ? 'Study Files' : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/40 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
        >
          <FolderOpen className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          {!sidebarCollapsed && <span className="truncate">Study Files</span>}
        </button>
        {!sidebarCollapsed && (
          <div className="flex items-center justify-between gap-2 px-1 text-[11px] font-medium text-[var(--text-muted)]">
            <span className="truncate">Local Browser Storage</span>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                setWelcomeOpen(true);
              }}
              className="shrink-0 font-semibold text-[var(--accent-primary)] hover:underline underline-offset-2"
            >
              Tour
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`no-print hidden lg:block shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]/92 backdrop-blur-md transition-[width] duration-250 ease-out ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[258px]'
        }`}
      >
        {navContent}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="no-print fixed inset-0 z-50 flex lg:hidden"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: AETHER_EASE }}
              className="relative z-10 w-[272px] max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] h-full shadow-2xl"
            >
              {navContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
