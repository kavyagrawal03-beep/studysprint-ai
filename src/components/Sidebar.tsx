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
import { BrandMark } from './BrandMark';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const PRIMARY_NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assistant', label: 'AI Study Assistant', icon: Bot },
  { id: 'planner', label: 'Study Planner', icon: Calendar },
  { id: 'history', label: 'Study History', icon: History },
  { id: 'subjects', label: 'Subjects', icon: BookMarked },
  { id: 'notes', label: 'Notes Studio', icon: FileText },
  { id: 'revisions', label: 'Revision Centre', icon: RefreshCw },
  { id: 'tests', label: 'Test Centre', icon: Award },
  { id: 'daily-quiz', label: 'Daily Quiz', icon: Zap },
  { id: 'test-history', label: 'Test History', icon: ScrollText },
  { id: 'marksheets', label: 'Marksheets', icon: FileCheck2 },
  { id: 'mistakes', label: 'Mistake Notebook', icon: NotebookPen },
  { id: 'test-analytics', label: 'Performance Analytics', icon: TrendingUp },
  { id: 'homework', label: 'Homework', icon: ClipboardCheck },
  { id: 'exams', label: 'Exams', icon: CalendarDays },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics & Badges', icon: BarChart3 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const TOOL_NAV_ITEMS: NavItemConfig[] = [
  { id: 'focus', label: 'Focus Timer', icon: Timer },
  { id: 'timetable', label: 'Weekly Timetable', icon: Clock },
  { id: 'learning', label: 'Learning & Careers', icon: BookOpen },
  { id: 'worksheets', label: 'Worksheets', icon: FileSpreadsheet },
  { id: 'periodic-table', label: 'Periodic Table', icon: Atom },
  { id: 'calculator', label: 'Scientific Calc', icon: Calculator },
  { id: 'dsa', label: 'DSA Lab', icon: Code2 },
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
        className={`group relative flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
          active
            ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold'
            : 'text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
        }`}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[var(--accent-primary)]"
          />
        )}
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`h-4 w-4 shrink-0 transition-colors ${
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
            }`}
          />
          {!sidebarCollapsed && <span className="truncate">{label}</span>}
        </span>
        {!sidebarCollapsed && item.id === 'notifications' && activeAlerts.length > 0 && (
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-1.5 font-mono text-[10px] font-semibold tabular-nums text-[var(--text-primary)]">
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
          className="flex items-center gap-2.5 text-left rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] text-[var(--text-primary)]"
        >
          <BrandMark size={28} className="shrink-0 text-[var(--text-primary)]" />
          {!sidebarCollapsed && (
            <span className="font-display text-[15px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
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
          className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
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
            className="flex w-full items-center justify-between px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5 text-[var(--text-muted)]" />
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
            className="shrink-0 font-semibold text-[var(--text-primary)] hover:underline underline-offset-2"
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
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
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
