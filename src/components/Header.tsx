import React, { useState } from 'react';
import { Bell, Menu, Moon, Plus, Search, Sun, Monitor, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { getGreeting, getTodayStr, formatDateLong } from '../utils/date';
import { NAV_ITEMS } from './Sidebar';

const AVATAR_STYLES: Record<string, string> = {
  indigo: 'bg-indigo-600 text-white',
  cyan: 'bg-cyan-600 text-white',
  emerald: 'bg-emerald-600 text-white',
  amber: 'bg-amber-600 text-white',
  rose: 'bg-rose-600 text-white',
};

export const Header: React.FC<{ onOpenMobileNav: () => void }> = ({ onOpenMobileNav }) => {
  const {
    profile,
    activeSection,
    setActiveSection,
    globalSearch,
    setGlobalSearch,
    openAddEntryModal,
    activeAlerts,
    dismissAlert,
    restoreDismissedAlerts,
    theme,
    setTheme,
  } = useStudy();

  const [notifOpen, setNotifOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection);
  const initials = (profile.name || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const cycleTheme = () => {
    const order: ('dark' | 'amoled' | 'light')[] = ['dark', 'amoled', 'light'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  };

  const themeLabel = theme === 'dark' ? 'Dark' : theme === 'amoled' ? 'AMOLED' : 'Light';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border-hairline)] ss-glass">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="truncate">
                {getGreeting()}, {profile.name || 'Student'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="hidden sm:inline whitespace-nowrap">{formatDateLong(getTodayStr())}</span>
            </div>
            <h1 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
              {currentNav?.label || 'Dashboard'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative hidden md:block w-52 lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (activeSection !== 'dashboard' && e.target.value.trim()) {
                  setActiveSection('dashboard');
                }
              }}
              placeholder="Search study logs & topics..."
              aria-label="Search study logs and topics"
              className="ss-input w-full rounded-lg py-1.5 pl-8 pr-3 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={openAddEntryModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Log Study</span>
          </button>

          <button
            type="button"
            onClick={cycleTheme}
            title={`Switch theme (Current: ${themeLabel})`}
            aria-label={`Switch theme, current ${themeLabel}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            {theme === 'light' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : theme === 'amoled' ? (
              <Monitor className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{themeLabel}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Open notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Bell className="h-4 w-4" />
              {activeAlerts.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[10px] font-bold text-slate-950">
                  {activeAlerts.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl ss-card shadow-xl p-4 z-50">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                  <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    Smart Alerts & Reminders
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={restoreDismissedAlerts}
                      className="text-xs text-[var(--accent-secondary)] hover:underline"
                    >
                      Restore all
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close notifications"
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 max-h-80 space-y-2.5 overflow-y-auto">
                  {activeAlerts.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                      All active reminders are cleared.
                    </p>
                  ) : (
                    activeAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[var(--text-primary)]">{alert.title}</span>
                          <button
                            type="button"
                            onClick={() => dismissAlert(alert.id)}
                            aria-label="Dismiss alert"
                            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-1 text-[var(--text-secondary)]">{alert.message}</p>
                        {alert.targetSection && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSection(alert.targetSection!);
                              setNotifOpen(false);
                            }}
                            className="mt-2 font-medium text-[var(--accent-primary)] hover:underline"
                          >
                            {alert.actionLabel || 'Open'}
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            title="View Profile"
            aria-label="Open Student Profile"
            className={`hidden sm:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold ${
              AVATAR_STYLES[profile.avatarId] || AVATAR_STYLES.indigo
            }`}
          >
            {initials}
          </button>
        </div>
      </div>
    </header>
  );
};
