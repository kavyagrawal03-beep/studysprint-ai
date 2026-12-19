import React from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  Moon,
  RotateCcw,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';

export const NotificationsPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    smartAlerts,
    activeAlerts,
    dismissAlert,
    restoreDismissedAlerts,
    setActiveSection,
    openAddEntryModal,
    pushToast,
  } = useStudy();

  const dismissedCount = Math.max(0, smartAlerts.length - activeAlerts.length);

  const requestBrowserPermission = async () => {
    if (typeof Notification === 'undefined') {
      pushToast('info', 'Browser notifications are not supported in this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      updateProfile({ browserNotificationsEnabled: true });
      pushToast('success', 'Browser reminder alerts enabled');
    } else {
      updateProfile({ browserNotificationsEnabled: false });
      pushToast('info', 'Browser notification permission not granted');
    }
  };

  return (
    <div className="space-y-6 ss-enter">
      {/* Notification Preferences & Quiet Hours */}
      <section className="ss-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]">
              <Bell className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Notifications &amp; Smart Reminders
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Live rule-based study alerts, quiet hours controls, and deadline reminders
              </p>
            </div>
          </div>

          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={restoreDismissedAlerts}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore {dismissedCount} Dismissed</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs cursor-pointer">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">In-App Smart Alerts</p>
              <p className="text-[11px] text-[var(--text-muted)]">Show alerts for goals, exams, homework, and inactivity</p>
            </div>
            <input
              type="checkbox"
              checked={profile.notificationsEnabled}
              onChange={(e) => updateProfile({ notificationsEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#6366F1]"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">Browser Notifications</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {profile.browserNotificationsEnabled ? 'Enabled for focus & due items' : 'Optional desktop reminders'}
              </p>
            </div>
            <button
              type="button"
              onClick={requestBrowserPermission}
              className="ss-btn-secondary rounded-lg px-2.5 py-1 text-[11px] font-semibold"
            >
              {profile.browserNotificationsEnabled ? 'Active' : 'Enable'}
            </button>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Moon className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>Quiet Hours</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(profile.quietHoursEnabled)}
                onChange={(e) => updateProfile({ quietHoursEnabled: e.target.checked })}
                aria-label="Enable quiet hours"
                className="h-4 w-4 accent-[#8B5CF6]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={profile.quietHoursStart || '22:30'}
                onChange={(e) => updateProfile({ quietHoursStart: e.target.value })}
                aria-label="Quiet hours start"
                className="ss-input flex-1 rounded-lg px-2 py-1 text-[11px]"
              />
              <span className="text-[var(--text-muted)]">to</span>
              <input
                type="time"
                value={profile.quietHoursEnd || '06:30'}
                onChange={(e) => updateProfile({ quietHoursEnd: e.target.value })}
                aria-label="Quiet hours end"
                className="ss-input flex-1 rounded-lg px-2 py-1 text-[11px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Active Alerts List */}
      <section className="ss-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Active Alerts ({activeAlerts.length})
          </h3>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-12 text-center text-xs text-[var(--text-muted)]">
            You are all caught up! No active alerts right now.
          </div>
        ) : (
          <div className="space-y-3">
            {activeAlerts.map((alert) => {
              const icon =
                alert.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
                ) : alert.type === 'info' ? (
                  <Info className="h-4 w-4 shrink-0 text-[#06B6D4] mt-0.5" />
                ) : (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      alert.type === 'danger' ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                    }`}
                  />
                );
              const tint =
                alert.type === 'danger'
                  ? 'border-red-200 bg-red-50/40'
                  : alert.type === 'warning'
                  ? 'border-amber-200 bg-amber-50/40'
                  : alert.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : 'border-cyan-200 bg-cyan-50/40';
              return (
                <div key={alert.id} className={`rounded-xl border p-4 ${tint}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {icon}
                      <div>
                        <p className="text-xs font-bold text-[var(--text-primary)]">{alert.title}</p>
                        <p className="mt-0.5 text-xs text-[var(--text-primary)]">{alert.message}</p>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">{alert.ruleExplanation}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {alert.targetSection && (
                        <button
                          type="button"
                          onClick={() =>
                            alert.targetSection === 'dashboard'
                              ? openAddEntryModal()
                              : setActiveSection(alert.targetSection!)
                          }
                          className="ss-btn-secondary rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          {alert.actionLabel || 'Open'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => dismissAlert(alert.id)}
                        aria-label="Dismiss alert"
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white hover:text-[var(--text-primary)]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
