import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bot,
  Check,
  CheckCircle2,
  Database,
  Download,
  Palette,
  RefreshCw,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';

import { DEFAULT_GRADING_SCALE } from '../utils/storage';
import { StudentAvatar } from '../components/AvatarCreator';
import { AppLanguage, useTranslation } from '../i18n/translations';
import { ThemeColorId, ThemeMode } from '../types/studysprint';
import { THEME_COLOR_PRESETS } from '../utils/themeEngine';
import { playStudySound, StudySoundEffect } from '../utils/soundEngine';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const SettingsPage: React.FC = () => {
  const {
    guestId,
    theme,
    setTheme,
    themeColor,
    setThemeColor,
    customThemeHex,
    setCustomThemeHex,
    themePalette,
    profile,
    updateProfile,
    setActiveSection,
    setOnboardingOpen,
    aiStatus,
    refreshAIStatus,
    restoreDismissedAlerts,
    exportBackupJson,
    exportStudyLogsCsv,
    importBackupJson,
    loadSampleDemoWeek,
    resetAllData,
    pushToast,
  } = useStudy();
  const { t, lang, setLanguage } = useTranslation();

  const [weeklyGoalInput, setWeeklyGoalInput] = useState(String(profile.weeklyGoalHours));
  const [intervalsInput, setIntervalsInput] = useState(profile.defaultRevisionIntervals.join(', '));
  const [schoolNameInput, setSchoolNameInput] = useState(profile.schoolName || profile.school || '');
  const [sectionInput, setSectionInput] = useState(profile.section || '');
  const [rollNumberInput, setRollNumberInput] = useState(profile.rollNumber || '');
  const [academicSessionInput, setAcademicSessionInput] = useState(profile.academicSession || '2026–27');
  const [gradingBands, setGradingBands] = useState(
    profile.gradingScale && profile.gradingScale.length > 0 ? profile.gradingScale : DEFAULT_GRADING_SCALE
  );
  const [confirmResetStep, setConfirmResetStep] = useState<0 | 1 | 2>(0);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleSaveAcademicDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    const goal = Math.max(1, Math.min(100, Number(weeklyGoalInput) || 14));
    const intervals = intervalsInput
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    updateProfile({
      weeklyGoalHours: goal,
      defaultRevisionIntervals: intervals.length > 0 ? intervals : [1, 3, 7, 14, 30],
    });
    pushToast('success', 'Academic defaults saved');
  };

  const handleSaveReportCardConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = gradingBands
      .map((b) => ({
        ...b,
        label: b.label.trim() || 'Grade',
        minPercent: Math.max(0, Math.min(100, Number(b.minPercent) || 0)),
        remark: b.remark.trim() || 'Evaluated',
      }))
      .sort((a, b) => b.minPercent - a.minPercent);
    updateProfile({
      schoolName: schoolNameInput.trim() || 'StudySprint Academy (Configurable)',
      section: sectionInput.trim() || 'A',
      rollNumber: rollNumberInput.trim(),
      academicSession: academicSessionInput.trim() || '2026–27',
      gradingScale: cleaned,
    });
    setGradingBands(cleaned);
    pushToast('success', 'School report card & grading scale saved');
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      pushToast('error', 'Browser notifications are not supported in this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      updateProfile({ browserNotificationsEnabled: true });
      pushToast('success', 'Browser study notifications enabled');
    } else {
      updateProfile({ browserNotificationsEnabled: false });
      pushToast('info', 'Browser notification permission was not granted.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = importBackupJson(parsed);
      if (!res.ok) {
        pushToast('error', res.error || 'Backup file is invalid.');
      }
    } catch {
      pushToast('error', 'Could not read backup JSON file.');
    }
    e.target.value = '';
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      pushToast('success', 'StudySprint installed for offline use');
    }
    setInstallPrompt(null);
  };

  return (
    <div className="space-y-6 ss-enter max-w-5xl">
      {/* Student Identity & Custom Avatar Card */}
      <section className="ss-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <StudentAvatar
            config={profile.avatarConfig}
            name={profile.preferredName || profile.name}
            size={56}
          />
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {profile.name || 'Student'}
              {profile.preferredName && profile.preferredName !== profile.name
                ? ` (${profile.preferredName})`
                : ''}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {t.common.classLabel} {profile.studentClass} · {profile.board} · {profile.academicSession || '2026–27'} · {t.languageLabel}:{' '}
              {profile.language}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Palette className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>{t.header.studentProfile}</span>
          </button>
          <button
            type="button"
            onClick={() => setOnboardingOpen(true)}
            className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Quick Guided Setup</span>
          </button>
        </div>
      </section>

      {/* Appearance Studio: Theme & Language */}
      <section className="ss-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {t.settings.appearanceTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Default is pure White with crisp Black &amp; White styling. Choose Black, Pure Black, or any color below to recolor the entire app.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
            <span
              className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)]"
              style={{ backgroundColor: themePalette.accentHex }}
            />
            <span>
              {t.themes[theme]} ·{' '}
              {themeColor === 'custom'
                ? customThemeHex
                : THEME_COLOR_PRESETS.find((p) => p.id === themeColor)?.label || 'StudySprint Blue'}
            </span>
          </span>
        </div>

        {/* Base Polarity: Aether Dark (Default), AMOLED Black, Crisp Light */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Base Mode
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                {
                  id: 'dark' as ThemeMode,
                  label: 'Aether Dark (Default)',
                  swatch: '#090B10',
                  accent: '#6B8AFD',
                  desc: 'Deep obsidian-indigo surfaces with calm cobalt-indigo accents',
                },
                {
                  id: 'amoled' as ThemeMode,
                  label: 'AMOLED Black',
                  swatch: '#000000',
                  accent: '#6B8AFD',
                  desc: 'True #000000 OLED black with crisp accessible contrast',
                },
                {
                  id: 'light' as ThemeMode,
                  label: 'Crisp Light',
                  swatch: '#F5F7FB',
                  accent: '#2D52C4',
                  desc: 'Clean daylight surfaces with refined slate-blue accents',
                },
              ]
            ).map((item) => {
              const active = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {item.label}
                    </span>
                    <span
                      className="h-5 w-5 rounded-full border border-[var(--border-strong)] shrink-0"
                      style={{ background: `linear-gradient(135deg, ${item.swatch} 55%, ${item.accent} 55%)` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Full-App Color Theme Picker */}
        <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                Full-App Color Theme
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                When you choose Black &amp; White or any color, the entire app — canvas, cards, navigation, borders, buttons, and highlights — shifts to that color only.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTheme('light');
                setThemeColor('mono');
              }}
              className="ss-btn-secondary rounded-lg px-2.5 py-1 text-[11px] font-semibold"
            >
              Reset to Default White
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {THEME_COLOR_PRESETS.map((preset) => {
              const active = themeColor === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setThemeColor(preset.id as ThemeColorId)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-md ring-2 ring-[var(--accent-border)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-black/20"
                    style={{
                      background:
                        preset.id === 'mono'
                          ? 'linear-gradient(135deg, #FFFFFF 50%, #09090B 50%)'
                          : preset.swatch,
                    }}
                  >
                    {active && (
                      <Check
                        className="h-2.5 w-2.5"
                        style={{ color: preset.id === 'mono' ? '#FFFFFF' : '#FFFFFF' }}
                      />
                    )}
                  </span>
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}

            {/* Custom Color Wheel Picker */}
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                themeColor === 'custom'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-md ring-2 ring-[var(--accent-border)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <input
                type="color"
                value={customThemeHex}
                onChange={(e) => setCustomThemeHex(e.target.value)}
                aria-label="Pick custom app theme color"
                className="h-4 w-4 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
              <span className="truncate">
                {themeColor === 'custom' ? customThemeHex : 'Custom Color'}
              </span>
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {t.settings.languageSectionTitle}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {t.settings.languageSectionDesc}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
            {(
              [
                { id: 'English', label: 'English' },
                { id: 'Hindi', label: 'हिन्दी (Devanagari)' },
                { id: 'Hinglish', label: 'Hinglish' },
              ] as { id: AppLanguage; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLanguage(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  lang === opt.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Education-Themed Sound Effects (Opt-In, Disabled by Default) */}
      <section className="ss-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>Interface Sound Design</span>
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Subtle synthesized chimes for study starts, task completion, achievements, and focus timers. Disabled by default; never autoplays music.
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(profile.soundEffectsEnabled)}
              onChange={(e) => {
                const next = e.target.checked;
                updateProfile({ soundEffectsEnabled: next });
                if (next) playStudySound('sessionStart', true);
              }}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            <span>{profile.soundEffectsEnabled ? 'Enabled' : 'Muted (Default)'}</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['sessionStart', 'Session Start'],
              ['taskComplete', 'Task Complete'],
              ['achievementUnlock', 'Achievement'],
              ['timerComplete', 'Timer Complete'],
            ] as [StudySoundEffect, string][]
          ).map(([effect, label]) => (
            <button
              key={effect}
              type="button"
              onClick={() => playStudySound(effect, true)}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
            >
              <Volume2 className="h-3 w-3 text-[var(--accent-primary)]" />
              <span>Preview {label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* AI Configuration & Privacy Controls */}
      <section className="ss-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>AI Assistant & Model Controls</span>
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              AI requests are handled securely on the server. When disabled or offline, all core StudySprint tools continue working normally.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refreshAIStatus()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Check AI Status</span>
          </button>
        </div>

        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            aiStatus.configured
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-500'
          }`}
        >
          {aiStatus.configured ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-semibold">
              {aiStatus.configured ? 'Gemini AI Backend Connected' : 'AI Backend Not Configured'}
            </p>
            <p className="mt-0.5 text-[var(--text-secondary)]">{aiStatus.message}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">Enable AI Assistance</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Allow interactive AI chat, quiz generation, and study strategy suggestions
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.aiEnabled}
              onChange={(e) => updateProfile({ aiEnabled: e.target.checked })}
              aria-label="Enable AI assistance"
              className="h-4 w-4 accent-[var(--accent-primary)] cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
              Preferred Gemini Model
            </label>
            <select
              value={profile.aiModel}
              onChange={(e) =>
                updateProfile({ aiModel: e.target.value as 'gemini-4-hydrogen' | 'gemini-helium' | 'gemini-3.5-flash-lite' })
              }
              className="ss-input w-full rounded-lg px-3 py-1.5 text-xs"
            >
              <option value="gemini-4-hydrogen">gemini-4-hydrogen (Recommended reasoning)</option>
              <option value="gemini-helium">gemini-helium (Adaptive multimodal reasoning)</option>
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast responses)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Local Browser Workspace Info */}
      <section className="ss-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Local Browser Storage
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                No account or sign-in required · Browser workspace ID:{' '}
                <code className="font-mono text-[11px] text-[var(--text-primary)]">{guestId}</code>
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
            Saved Locally
          </span>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-xs">
          <p className="font-semibold text-[var(--text-primary)]">
            Direct Access — Zero Login Required
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            All study logs, notes, schedules, quizzes, and marksheets save directly in your browser via IndexedDB and localStorage. Use Export Backup below anytime to keep an extra JSON copy.
          </p>
        </div>
      </section>

      {/* School Report Card Identity & Configurable Grading Scale */}
      <form onSubmit={handleSaveReportCardConfig} className="ss-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {t.settings.marksheetConfigTitle}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Customize report card details and grade thresholds. Marked clearly as an unofficial personal academic report.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGradingBands(DEFAULT_GRADING_SCALE)}
            className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-medium"
          >
            Reset Default Grades
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">School / Academy Name</label>
            <input
              type="text"
              value={schoolNameInput}
              onChange={(e) => setSchoolNameInput(e.target.value)}
              placeholder="e.g., Delhi Public School"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Section</label>
            <input
              type="text"
              value={sectionInput}
              onChange={(e) => setSectionInput(e.target.value)}
              placeholder="e.g., A"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Roll Number (Optional)</label>
            <input
              type="text"
              value={rollNumberInput}
              onChange={(e) => setRollNumberInput(e.target.value)}
              placeholder="e.g., 14"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Academic Session</label>
            <input
              type="text"
              value={academicSessionInput}
              onChange={(e) => setAcademicSessionInput(e.target.value)}
              placeholder="2026–27"
              className="ss-input w-full rounded-xl px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Configurable Grading Scale (Unofficial / Student-Configured)
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">Min % threshold → Grade &amp; Remark</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {gradingBands.map((band, idx) => (
              <div
                key={`${band.label}-${idx}`}
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-xs"
              >
                <input
                  type="text"
                  value={band.label}
                  onChange={(e) =>
                    setGradingBands((prev) =>
                      prev.map((b, i) => (i === idx ? { ...b, label: e.target.value } : b))
                    )
                  }
                  aria-label="Grade label"
                  className="ss-input w-12 rounded-lg px-2 py-1 font-mono text-xs font-bold text-center"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={band.minPercent}
                  onChange={(e) =>
                    setGradingBands((prev) =>
                      prev.map((b, i) => (i === idx ? { ...b, minPercent: Number(e.target.value) } : b))
                    )
                  }
                  aria-label="Minimum percentage"
                  className="ss-input w-14 rounded-lg px-1.5 py-1 font-mono text-xs text-center"
                />
                <input
                  type="text"
                  value={band.remark}
                  onChange={(e) =>
                    setGradingBands((prev) =>
                      prev.map((b, i) => (i === idx ? { ...b, remark: e.target.value } : b))
                    )
                  }
                  aria-label="Grade remark"
                  className="ss-input min-w-0 flex-1 rounded-lg px-2 py-1 text-[11px]"
                />
              </div>
            ))}
          </div>
        </div>

        <button type="submit" className="ss-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">
          {t.common.save}
        </button>
      </form>

      {/* Academic Defaults & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleSaveAcademicDefaults} className="ss-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Study Goals & Revision Intervals
          </h2>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Weekly Study Goal (Hours)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={weeklyGoalInput}
              onChange={(e) => setWeeklyGoalInput(e.target.value)}
              className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Default Spaced-Repetition Intervals (Days)
            </label>
            <input
              type="text"
              value={intervalsInput}
              onChange={(e) => setIntervalsInput(e.target.value)}
              className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Preferred Language
            </label>
            <select
              value={profile.language}
              onChange={(e) =>
                updateProfile({ language: e.target.value as 'English' | 'Hindi' | 'Hinglish' })
              }
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Hinglish">Hinglish</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            Save Defaults
          </button>
        </form>

        <section className="ss-card rounded-2xl p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
            <Bell className="h-4 w-4 text-[var(--accent-secondary)]" />
            <span>Notifications & Offline App</span>
          </h2>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">In-App Smart Alerts</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Show goal pace, neglected subject, and revision reminders
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.notificationsEnabled}
              onChange={(e) => updateProfile({ notificationsEnabled: e.target.checked })}
              aria-label="Enable in-app smart alerts"
              className="h-4 w-4 accent-[var(--accent-primary)] cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRequestBrowserNotifications}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              Enable Browser Notifications
            </button>
            <button
              type="button"
              onClick={() => {
                restoreDismissedAlerts();
                pushToast('info', 'All dismissed alerts restored');
              }}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              Restore Dismissed Alerts
            </button>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <p className="font-semibold text-[var(--text-primary)]">Install Offline StudySprint App</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {installPrompt
                    ? 'Ready to install to your device home screen or desktop.'
                    : 'Use your browser menu ("Install app" / "Add to Home Screen") anytime.'}
                </p>
              </div>
            </div>
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] shrink-0"
              >
                Install
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Backup, Export, Demo & Danger Zone */}
      <section className="ss-card rounded-2xl p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
          <Database className="h-4 w-4 text-[var(--accent-primary)]" />
          <span>Data Backup, Export & Reset</span>
        </h2>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={exportBackupJson}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Full Backup (JSON)</span>
          </button>

          <button
            type="button"
            onClick={exportStudyLogsCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Study History (CSV)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Backup JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={loadSampleDemoWeek}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
          >
            <span>Load Sample Study Week</span>
          </button>
        </div>

        {/* Double-confirmation Reset */}
        <div className="mt-4 rounded-xl border border-red-500/35 bg-red-500/5 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-red-500">Reset All Workspace Data</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Permanently erases all locally saved logs, notes, plans, exams, and chats. Export a backup first.
            </p>
          </div>
          {confirmResetStep === 0 ? (
            <button
              type="button"
              onClick={() => setConfirmResetStep(1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3.5 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reset Workspace</span>
            </button>
          ) : confirmResetStep === 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetStep(2)}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Are you sure? Continue
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetStep(0)}
                className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resetAllData();
                  setConfirmResetStep(0);
                }}
                className="rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Confirm Permanent Erase
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetStep(0)}
                className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
