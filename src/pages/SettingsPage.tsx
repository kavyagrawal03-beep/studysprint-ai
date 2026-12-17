import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bot,
  CheckCircle2,
  Database,
  Download,
  Monitor,
  Moon,
  RefreshCw,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ThemeMode } from '../types/studysprint';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const SettingsPage: React.FC = () => {
  const {
    theme,
    setTheme,
    profile,
    updateProfile,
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

  const [weeklyGoalInput, setWeeklyGoalInput] = useState(String(profile.weeklyGoalHours));
  const [intervalsInput, setIntervalsInput] = useState(profile.defaultRevisionIntervals.join(', '));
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
                updateProfile({ aiModel: e.target.value as 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite' })
              }
              className="ss-input w-full rounded-lg px-3 py-1.5 text-xs"
            >
              <option value="gemini-4-hydrogen">gemini-4-hydrogen (Recommended reasoning)</option>
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast responses)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Theme Selection */}
      <section className="ss-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          Theme & Appearance
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(
            [
              { id: 'dark', label: 'Premium Dark', desc: 'Deep navy slate workspace', icon: Moon },
              { id: 'amoled', label: 'AMOLED Black', desc: 'True #000000 high contrast', icon: Monitor },
              { id: 'light', label: 'Clean Daylight', desc: 'Crisp porcelain daytime surface', icon: Sun },
            ] as { id: ThemeMode; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Icon className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>{t.label}</span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{t.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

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
              onChange={(e) => updateProfile({ language: e.target.value as 'English' | 'Hindi' })}
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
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
                className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white shrink-0"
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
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
