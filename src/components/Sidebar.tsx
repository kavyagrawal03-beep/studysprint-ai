import React from 'react';
import {
  Atom,
  BarChart3,
  BookOpen,
  Bot,
  Calculator,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  LayoutDashboard,
  RefreshCw,
  Settings,
  Timer,
  User,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { NavSection } from '../types/studysprint';

export const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assistant', label: 'AI Study Assistant', icon: Bot },
  { id: 'planner', label: 'Study Planner', icon: Calendar },
  { id: 'timetable', label: 'Timetable', icon: Clock },
  { id: 'learning', label: 'Learning Center', icon: BookOpen },
  { id: 'notes', label: 'Notes Studio', icon: FileText },
  { id: 'periodic-table', label: 'Periodic Table', icon: Atom },
  { id: 'tests', label: 'Test Center', icon: GraduationCap },
  { id: 'worksheets', label: 'Worksheet Center', icon: FileSpreadsheet },
  { id: 'revisions', label: 'Revision Center', icon: RefreshCw },
  { id: 'focus', label: 'Focus Center', icon: Timer },
  { id: 'calculator', label: 'Calculator', icon: Calculator },
  { id: 'dsa', label: 'DSA Learning Lab', icon: Code2 },
  { id: 'analytics', label: 'Analytics & Marksheet', icon: BarChart3 },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<{
  mobileOpen: boolean;
  onCloseMobile: () => void;
}> = ({ mobileOpen, onCloseMobile }) => {
  const { activeSection, setActiveSection, sidebarCollapsed, setSidebarCollapsed } = useStudy();

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-4">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] rounded-lg"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white font-display font-bold text-sm">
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
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              aria-current={active ? 'page' : undefined}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {!sidebarCollapsed && (
        <div className="border-t border-[var(--border-hairline)] px-4 py-3 text-xs text-[var(--text-muted)]">
          Plan Better. Study Smarter.
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={`no-print hidden lg:block shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] h-full">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
