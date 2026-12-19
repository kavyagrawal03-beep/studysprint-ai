import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  Languages,
  LogIn,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatDateLong, getTodayStr } from '../utils/date';
import { StudentAvatar } from './AvatarCreator';
import { AppLanguage, useTranslation } from '../i18n/translations';
import { ThemeMode } from '../types/studysprint';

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
    isFullscreen,
    toggleFullscreen,
    authUser,
    setWelcomeOpen,
    logoutAccount,
    endGuestSession,
    theme,
    setTheme,
  } = useStudy();

  const { t, lang, setLanguage } = useTranslation();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const hourNow = new Date().getHours();
  const timeGreeting =
    hourNow < 12
      ? t.header.greetings.morning
      : hourNow < 17
      ? t.header.greetings.afternoon
      : t.header.greetings.evening;

  const displayName =
    profile.preferredName?.trim() ||
    (profile.name && profile.name !== 'Student' ? profile.name : '') ||
    authUser?.displayName ||
    'Student';

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'amoled'];
    const idx = order.indexOf(theme);
    const next = order[(idx + 1) % order.length];
    setTheme(next);
  };

  const ThemeIcon = theme === 'light' ? Sun : theme === 'amoled' ? Sparkles : Moon;

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-[var(--border-hairline)] ss-glass">
        <div className="flex h-16 items-center justify-between gap-2.5 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileNav}
              aria-label="Open navigation menu"
              className="ss-btn-secondary inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="truncate font-medium">
                  {timeGreeting}, {displayName}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline whitespace-nowrap">{formatDateLong(getTodayStr())}</span>
              </div>
              <h1 className="font-display text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)] truncate">
                {t.nav[activeSection] || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative hidden xl:block w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (activeSection !== 'history' && activeSection !== 'dashboard' && e.target.value.trim()) {
                    setActiveSection('history');
                  }
                }}
                placeholder={t.header.searchPlaceholder}
                aria-label={t.header.searchPlaceholder}
                className="ss-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((s) => !s)}
              aria-label={t.header.searchPlaceholder}
              title={t.header.searchPlaceholder}
              className="ss-btn-secondary inline-flex xl:hidden h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
            >
              <Search className="h-4 w-4" />
            </button>

            <label className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-2.5 h-9 text-xs font-medium cursor-pointer shrink-0">
              <Languages className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
              <select
                value={lang}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                aria-label={t.languageLabel}
                className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none cursor-pointer pr-0.5"
              >
                <option value="English" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  EN
                </option>
                <option value="Hindi" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  हिन्दी
                </option>
                <option value="Hinglish" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  Hinglish
                </option>
              </select>
            </label>

            <button
              type="button"
              onClick={cycleTheme}
              title={`${t.themeLabel}: ${t.themes[theme]}`}
              aria-label={`${t.themeLabel}: ${t.themes[theme]}`}
              className="ss-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium shrink-0 whitespace-nowrap"
            >
              <ThemeIcon className="h-3.5 w-3.5 text-[var(--text-primary)]" />
              <span className="hidden md:inline">{t.themes[theme].split(' ')[0]}</span>
            </button>

            <button
              type="button"
              onClick={openAddEntryModal}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 h-9 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.header.logStudy}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? t.header.fullscreenExit : t.header.fullscreenEnter}
              aria-label={isFullscreen ? t.header.fullscreenExit : t.header.fullscreenEnter}
              className="ss-btn-secondary hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-[var(--text-primary)]" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileMenuOpen(false);
                }}
                aria-label={t.header.notificationsTitle}
                className="ss-btn-secondary relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Bell className="h-4 w-4" />
                {activeAlerts.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 font-mono text-[10px] font-bold tabular-nums text-[var(--accent-contrast)] shadow-xs">
                    {activeAlerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] sm:w-96 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-4 z-50">
                  <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                    <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {t.header.notificationsTitle}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={restoreDismissedAlerts}
                        className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline underline-offset-2"
                      >
                        {t.header.restoreAll}
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label={t.common.close}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 max-h-80 space-y-2.5 overflow-y-auto">
                    {activeAlerts.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                        {t.header.allCleared}
                      </p>
                    ) : (
                      activeAlerts.map((alert) => (
                        <div
                          key={alert.id}
                          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[var(--text-primary)]">{alert.title}</span>
                            <button
                              type="button"
                              onClick={() => dismissAlert(alert.id)}
                              aria-label={t.common.close}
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
                              className="mt-2 font-semibold text-[var(--text-primary)] hover:underline underline-offset-2"
                            >
                              {alert.actionLabel || 'Open'}
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                  <div className="mt-3 border-t border-[var(--border-hairline)] pt-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('notifications');
                        setNotifOpen(false);
                      }}
                      className="text-xs font-semibold text-[var(--text-primary)] hover:underline underline-offset-2"
                    >
                      {t.header.openNotificationsCentre}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                className="ss-btn-secondary flex h-9 items-center gap-2 rounded-xl px-2 transition-colors"
              >
                <StudentAvatar config={profile.avatarConfig} name={displayName} size={26} />
                <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-[var(--text-muted)]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-2xl z-50">
                  <div className="border-b border-[var(--border-hairline)] px-3 py-2.5">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{displayName}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {authUser
                        ? authUser.email
                        : `${t.header.guestMode} · ${t.common.classLabel} ${profile.studentClass}`}
                    </p>
                  </div>
                  <div className="py-1 space-y-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('profile');
                        setProfileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      <span>{t.header.studentProfile}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('settings');
                        setProfileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      <span>{t.header.settingsBackup}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setWelcomeOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      <span>Welcome Showcase</span>
                    </button>
                    {authUser ? (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setLogoutConfirmOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--color-error)] hover:bg-red-500/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{t.header.signOut}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setWelcomeOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                        >
                          <LogIn className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          <span>{t.header.signInGoogle}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            endGuestSession();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <LogOut className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          <span>End Guest Session</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="border-t border-[var(--border-hairline)] px-4 py-2.5 xl:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (activeSection !== 'history' && activeSection !== 'dashboard' && e.target.value.trim()) {
                    setActiveSection('history');
                  }
                }}
                placeholder={t.header.searchPlaceholder}
                aria-label={t.header.searchPlaceholder}
                className="ss-input w-full rounded-xl py-2 pl-8 pr-8 text-xs"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Sign Out Confirmation Modal */}
      {logoutConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm sign out"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {t.header.signOutModalTitle}
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">{t.header.signOutModalBody}</p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setLogoutConfirmOpen(false);
                  await logoutAccount();
                }}
                className="rounded-xl bg-[var(--color-error)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                {t.header.signOut}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
