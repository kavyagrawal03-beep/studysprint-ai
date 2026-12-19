import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Check,
  ChevronDown,
  FolderOpen,
  Languages,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Palette,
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
import { ThemeColorId, ThemeMode } from '../types/studysprint';
import { THEME_COLOR_PRESETS } from '../utils/themeEngine';
import { AETHER_EASE } from './MotionPrimitives';

export const Header: React.FC<{ onOpenMobileNav: () => void; onOpenFiles: () => void }> = ({
  onOpenMobileNav,
  onOpenFiles,
}) => {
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
    setWelcomeOpen,
    theme,
    setTheme,
    themeColor,
    setThemeColor,
    customThemeHex,
    setCustomThemeHex,
    themePalette,
  } = useStudy();

  const { t, lang, setLanguage } = useTranslation();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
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
    'Student';

  const cycleTheme = () => {
    const order: ThemeMode[] = ['dark', 'amoled', 'light'];
    const idx = order.indexOf(theme);
    const next = order[(idx + 1) % order.length];
    setTheme(next);
  };

  const ThemeIcon = theme === 'light' ? Sun : theme === 'amoled' ? Sparkles : Moon;

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-[var(--border-hairline)] ss-glass">
        <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-8">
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
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] leading-none">
                <span className="truncate font-medium">
                  {timeGreeting}, {displayName}
                </span>
                <span aria-hidden="true" className="hidden sm:inline opacity-60">·</span>
                <span className="hidden sm:inline whitespace-nowrap">{formatDateLong(getTodayStr())}</span>
              </div>
              <h1 className="font-editorial mt-0.5 text-[20px] sm:text-[23px] font-medium tracking-[-0.025em] leading-tight text-[var(--text-primary)] truncate">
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
              <span className="hidden md:inline">{t.themes[theme]}</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setPaletteOpen((o) => !o);
                  setNotifOpen(false);
                  setProfileMenuOpen(false);
                }}
                title="Change full-app color theme"
                aria-label="Change full-app color theme"
                className="ss-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium shrink-0"
              >
                <Palette className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                <span
                  className="h-3 w-3 rounded-full border border-[var(--border-strong)] shrink-0"
                  style={{
                    background:
                      themeColor === 'mono'
                        ? 'linear-gradient(135deg, #FFFFFF 50%, #09090B 50%)'
                        : themePalette.accentHex,
                  }}
                />
              </button>

              <AnimatePresence>
                {paletteOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: AETHER_EASE }}
                    className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 shadow-2xl z-50 space-y-3"
                  >
                  <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                    <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                      App Theme &amp; Color
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(false)}
                      aria-label="Close theme picker"
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'light', label: 'Light' },
                        { id: 'dark', label: 'Dark' },
                        { id: 'amoled', label: 'OLED' },
                      ] as { id: ThemeMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setTheme(m.id)}
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-all ${
                          theme === m.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      Full-App Color
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {THEME_COLOR_PRESETS.map((preset) => {
                        const active = themeColor === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            title={preset.label}
                            aria-label={`Set theme color to ${preset.label}`}
                            onClick={() => setThemeColor(preset.id as ThemeColorId)}
                            className={`flex h-9 w-full items-center justify-center rounded-lg border transition-all ${
                              active
                                ? 'border-[var(--text-primary)] ring-2 ring-[var(--accent-primary)] scale-105'
                                : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                            }`}
                            style={{
                              background:
                                preset.id === 'mono'
                                  ? 'linear-gradient(135deg, #FFFFFF 50%, #09090B 50%)'
                                  : preset.swatch,
                            }}
                          >
                            {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[11px] font-semibold text-[var(--text-primary)]">
                    <span>Custom Color</span>
                    <input
                      type="color"
                      value={customThemeHex}
                      onChange={(e) => setCustomThemeHex(e.target.value)}
                      aria-label="Choose custom full-app color"
                      className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={onOpenFiles}
              title="Open Study Files"
              aria-label="Open Study Files"
              className="ss-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium shrink-0"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span className="hidden md:inline">Files</span>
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

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: AETHER_EASE }}
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] sm:w-96 origin-top-right rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-4 z-50"
                  >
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
                  </motion.div>
                )}
              </AnimatePresence>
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
                <StudentAvatar
                  config={profile.avatarConfig}
                  imageUrl={profile.avatarDataUrl}
                  name={displayName}
                  size={26}
                />
                <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-[var(--text-muted)]" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: AETHER_EASE }}
                    className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-2xl z-50"
                  >
                  <div className="border-b border-[var(--border-hairline)] px-3 py-2.5">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{displayName}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {`${t.common.classLabel} ${profile.studentClass} · ${profile.board}`}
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
                  </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {mobileSearchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: AETHER_EASE }}
              className="overflow-hidden border-t border-[var(--border-hairline)] px-4 py-2.5 xl:hidden"
            >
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
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
};
