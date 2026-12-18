import React, { useState } from 'react';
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
  History,
  LayoutDashboard,
  NotebookPen,
  RefreshCw,
  ScrollText,
  Settings,
  Timer,
  TrendingUp,
  User,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { NavSection } from '../types/studysprint';
import { useTranslation } from '../i18n/translations';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  activeBg: string;
  activeText: string;
}

export const PRIMARY_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    iconColor: 'text-[#3B82F6] dark:text-[#42C8FF]',
    activeBg: 'bg-blue-50 dark:bg-blue-500/15',
    activeText: 'text-[#1D4ED8] dark:text-[#93C5FD]',
  },
  {
    id: 'assistant',
    label: 'AI Study Assistant',
    icon: Bot,
    iconColor: 'text-[#8B5CF6] dark:text-[#A78BFA]',
    activeBg: 'bg-purple-50 dark:bg-purple-500/15',
    activeText: 'text-[#6D28D9] dark:text-[#C4B5FD]',
  },
  {
    id: 'planner',
    label: 'Study Planner',
    icon: Calendar,
    iconColor: 'text-[#6366F1] dark:text-[#8B7CFF]',
    activeBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    activeText: 'text-[#4338CA] dark:text-[#C7D2FE]',
  },
  {
    id: 'history',
    label: 'Study History',
    icon: History,
    iconColor: 'text-[#06B6D4] dark:text-[#42C8FF]',
    activeBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    activeText: 'text-[#0E7490] dark:text-[#67E8F9]',
  },
  {
    id: 'subjects',
    label: 'Subjects',
    icon: BookMarked,
    iconColor: 'text-[#10B981] dark:text-[#37D99A]',
    activeBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    activeText: 'text-[#047857] dark:text-[#6EE7B7]',
  },
  {
    id: 'notes',
    label: 'Notes Studio',
    icon: FileText,
    iconColor: 'text-[#F59E0B] dark:text-[#F5B95C]',
    activeBg: 'bg-amber-50 dark:bg-amber-500/15',
    activeText: 'text-[#B45309] dark:text-[#FDE68A]',
  },
  {
    id: 'revisions',
    label: 'Revision Centre',
    icon: RefreshCw,
    iconColor: 'text-[#EC4899] dark:text-[#F472B6]',
    activeBg: 'bg-pink-50 dark:bg-pink-500/15',
    activeText: 'text-[#BE185D] dark:text-[#F9A8D4]',
  },
  {
    id: 'tests',
    label: 'Test Centre',
    icon: Award,
    iconColor: 'text-[#6366F1] dark:text-[#8B7CFF]',
    activeBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    activeText: 'text-[#4338CA] dark:text-[#C7D2FE]',
  },
  {
    id: 'daily-quiz',
    label: 'Daily Quiz',
    icon: Zap,
    iconColor: 'text-[#F59E0B] dark:text-[#F5B95C]',
    activeBg: 'bg-amber-50 dark:bg-amber-500/15',
    activeText: 'text-[#B45309] dark:text-[#FDE68A]',
  },
  {
    id: 'test-history',
    label: 'Test History',
    icon: ScrollText,
    iconColor: 'text-[#3B82F6] dark:text-[#42C8FF]',
    activeBg: 'bg-blue-50 dark:bg-blue-500/15',
    activeText: 'text-[#1D4ED8] dark:text-[#93C5FD]',
  },
  {
    id: 'marksheets',
    label: 'Marksheets',
    icon: FileCheck2,
    iconColor: 'text-[#10B981] dark:text-[#37D99A]',
    activeBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    activeText: 'text-[#047857] dark:text-[#6EE7B7]',
  },
  {
    id: 'mistakes',
    label: 'Mistake Notebook',
    icon: NotebookPen,
    iconColor: 'text-[#EF4444] dark:text-[#FF647C]',
    activeBg: 'bg-red-50 dark:bg-red-500/15',
    activeText: 'text-[#B91C1C] dark:text-[#FCA5A5]',
  },
  {
    id: 'test-analytics',
    label: 'Performance Analytics',
    icon: TrendingUp,
    iconColor: 'text-[#8B5CF6] dark:text-[#A78BFA]',
    activeBg: 'bg-purple-50 dark:bg-purple-500/15',
    activeText: 'text-[#6D28D9] dark:text-[#C4B5FD]',
  },
  {
    id: 'homework',
    label: 'Homework',
    icon: ClipboardCheck,
    iconColor: 'text-[#3B82F6] dark:text-[#42C8FF]',
    activeBg: 'bg-blue-50 dark:bg-blue-500/15',
    activeText: 'text-[#1D4ED8] dark:text-[#93C5FD]',
  },
  {
    id: 'exams',
    label: 'Exams',
    icon: CalendarDays,
    iconColor: 'text-[#EF4444] dark:text-[#FF647C]',
    activeBg: 'bg-red-50 dark:bg-red-500/15',
    activeText: 'text-[#B91C1C] dark:text-[#FCA5A5]',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: CalendarDays,
    iconColor: 'text-[#06B6D4] dark:text-[#42C8FF]',
    activeBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    activeText: 'text-[#0E7490] dark:text-[#67E8F9]',
  },
  {
    id: 'analytics',
    label: 'Analytics & Badges',
    icon: BarChart3,
    iconColor: 'text-[#10B981] dark:text-[#37D99A]',
    activeBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    activeText: 'text-[#047857] dark:text-[#6EE7B7]',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    iconColor: 'text-[#F59E0B] dark:text-[#F5B95C]',
    activeBg: 'bg-amber-50 dark:bg-amber-500/15',
    activeText: 'text-[#B45309] dark:text-[#FDE68A]',
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: User,
    iconColor: 'text-[#8B5CF6] dark:text-[#A78BFA]',
    activeBg: 'bg-purple-50 dark:bg-purple-500/15',
    activeText: 'text-[#6D28D9] dark:text-[#C4B5FD]',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    iconColor: 'text-[#64748B] dark:text-[#A3ACC2]',
    activeBg: 'bg-slate-100 dark:bg-slate-500/20',
    activeText: 'text-[#172033] dark:text-[#F4F5FF]',
  },
];

export const TOOL_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'focus',
    label: 'Focus Timer',
    icon: Timer,
    iconColor: 'text-[#EC4899] dark:text-[#F472B6]',
    activeBg: 'bg-pink-50 dark:bg-pink-500/15',
    activeText: 'text-[#BE185D] dark:text-[#F9A8D4]',
  },
  {
    id: 'timetable',
    label: 'Weekly Timetable',
    icon: Clock,
    iconColor: 'text-[#3B82F6] dark:text-[#42C8FF]',
    activeBg: 'bg-blue-50 dark:bg-blue-500/15',
    activeText: 'text-[#1D4ED8] dark:text-[#93C5FD]',
  },
  {
    id: 'learning',
    label: 'Learning & Careers',
    icon: BookOpen,
    iconColor: 'text-[#10B981] dark:text-[#37D99A]',
    activeBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    activeText: 'text-[#047857] dark:text-[#6EE7B7]',
  },
  {
    id: 'worksheets',
    label: 'Worksheets',
    icon: FileSpreadsheet,
    iconColor: 'text-[#6366F1] dark:text-[#8B7CFF]',
    activeBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    activeText: 'text-[#4338CA] dark:text-[#C7D2FE]',
  },
  {
    id: 'periodic-table',
    label: 'Periodic Table',
    icon: Atom,
    iconColor: 'text-[#06B6D4] dark:text-[#42C8FF]',
    activeBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    activeText: 'text-[#0E7490] dark:text-[#67E8F9]',
  },
  {
    id: 'calculator',
    label: 'Scientific Calc',
    icon: Calculator,
    iconColor: 'text-[#F59E0B] dark:text-[#F5B95C]',
    activeBg: 'bg-amber-50 dark:bg-amber-500/15',
    activeText: 'text-[#B45309] dark:text-[#FDE68A]',
  },
  {
    id: 'dsa',
    label: 'DSA Lab',
    icon: Code2,
    iconColor: 'text-[#8B5CF6] dark:text-[#A78BFA]',
    activeBg: 'bg-purple-50 dark:bg-purple-500/15',
    activeText: 'text-[#6D28D9] dark:text-[#C4B5FD]',
  },
];

export const NAV_ITEMS: NavItemConfig[] = [...PRIMARY_NAV_ITEMS, ...TOOL_NAV_ITEMS];

export const Sidebar: React.FC<{
  mobileOpen: boolean;
  onCloseMobile: () => void;
}> = ({ mobileOpen, onCloseMobile }) => {
  const { activeSection, setActiveSection, sidebarCollapsed, setSidebarCollapsed, activeAlerts, setWelcomeOpen } = useStudy();
  const { t } = useTranslation();
  const [toolsExpanded, setToolsExpanded] = useState(true);

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    onCloseMobile();
  };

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
        className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all whitespace-nowrap ${
          active
            ? `${item.activeBg} ${item.activeText} font-semibold shadow-2xs`
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className={`h-4 w-4 shrink-0 ${item.iconColor}`} />
          {!sidebarCollapsed && <span className="truncate">{label}</span>}
        </span>
        {!sidebarCollapsed && item.id === 'notifications' && activeAlerts.length > 0 && (
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-100 dark:bg-amber-500/20 px-1.5 font-mono text-[10px] font-bold tabular-nums text-amber-800 dark:text-amber-300">
            {activeAlerts.length}
          </span>
        )}
      </button>
    );
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[var(--bg-secondary)]">
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-4">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B7CFF] via-[#6366F1] to-[#42C8FF] text-white font-display font-bold text-sm shadow-xs">
            S
          </div>
          {!sidebarCollapsed && (
            <span className="font-display text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              StudySprint
            </span>
          )}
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
          className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Primary navigation">
        {PRIMARY_NAV_ITEMS.map(renderItem)}

        <div className="my-3 border-t border-[var(--border-hairline)]" />

        {!sidebarCollapsed ? (
          <button
            type="button"
            onClick={() => setToolsExpanded((v) => !v)}
            aria-expanded={toolsExpanded}
            className="flex w-full items-center justify-between px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <span className="flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{t.studyToolsLabel}</span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${toolsExpanded ? 'rotate-0' : '-rotate-90'}`}
            />
          </button>
        ) : null}

        {(sidebarCollapsed || toolsExpanded) && (
          <div className="space-y-0.5">{TOOL_NAV_ITEMS.map(renderItem)}</div>
        )}
      </nav>

      {!sidebarCollapsed && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--text-muted)]">
          <span className="truncate">{t.brandTagline}</span>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              setWelcomeOpen(true);
            }}
            className="shrink-0 font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Tour
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={`no-print hidden lg:block shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-secondary)] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[70px]' : 'w-[252px]'
        }`}
      >
        {navContent}
      </aside>

      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="no-print fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] bg-[var(--bg-secondary)] border-r border-[var(--border-hairline)] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
