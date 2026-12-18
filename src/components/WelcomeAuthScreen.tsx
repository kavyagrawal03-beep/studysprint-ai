import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Languages,
  Loader2,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AppLanguage, useTranslation } from '../i18n/translations';
import { ThemeMode } from '../types/studysprint';

export const WelcomeAuthScreen: React.FC = () => {
  const {
    welcomeOpen,
    setWelcomeOpen,
    authUser,
    authLoading,
    firebaseAuthAvailable,
    signInGoogle,
    continueAsGuest,
    theme,
    setTheme,
  } = useStudy();

  const { t, lang, setLanguage } = useTranslation();

  if (!welcomeOpen || authUser) return null;

  const languages: { id: AppLanguage; label: string }[] = [
    { id: 'English', label: 'English' },
    { id: 'Hindi', label: 'हिन्दी' },
    { id: 'Hinglish', label: 'Hinglish' },
  ];

  const themeOptions: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { id: 'dark', label: t.themes.dark, icon: <Moon className="h-3.5 w-3.5" /> },
    { id: 'amoled', label: t.themes.amoled, icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'light', label: t.themes.light, icon: <Sun className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.welcome.headline}
      className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-8"
    >
      {/* Subtle Futuristic Atmospheric Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #8B7CFF 0%, transparent 70%)' }}
        />
        <div
          className="absolute right-[-6%] top-[10%] h-96 w-96 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #42C8FF 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[-8%] left-[25%] h-80 w-80 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #37D99A 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-4xl">
        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10 shadow-2xl">
          {/* Quick Language & Theme Controls on Welcome Screen */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div className="flex items-center gap-1.5">
              <Languages className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
              <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-0.5">
                {languages.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLanguage(item.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                      lang === item.id
                        ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-0.5">
                {themeOptions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                      theme === item.id
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.icon}
                    <span className="hidden sm:inline">{item.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setWelcomeOpen(false)}
                className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                Dashboard
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            {/* Left column: Brand & Auth Options */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B7CFF] via-[#6366F1] to-[#42C8FF] text-white font-display text-lg font-bold shadow-sm">
                  S
                </div>
                <div>
                  <span className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
                    StudySprint
                  </span>
                  <p className="text-xs font-medium text-[var(--text-muted)]">{t.brandTagline}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
                  {t.welcome.headline}
                </h1>
                <p className="font-handwritten text-2xl text-[var(--accent-secondary)]">
                  {t.dashboard.handwrittenQuote}
                </p>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {t.welcome.subheadline} {t.welcome.tagline}
                </p>
              </div>

              <div className="space-y-3 pt-1">
                {firebaseAuthAvailable && (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => signInGoogle()}
                    className="ss-btn-secondary flex w-full items-center justify-center gap-3 rounded-xl px-5 py-3.5 text-sm font-semibold disabled:opacity-60"
                  >
                    {authLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-secondary)]" />
                    ) : (
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                    )}
                    <span>{authLoading ? t.welcome.connectingGoogle : t.welcome.googleCta}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={continueAsGuest}
                  className="ss-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold"
                >
                  <span>{t.welcome.guestCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5 text-xs text-[var(--text-secondary)]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-success)] mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="text-[var(--text-primary)]">{t.welcome.privacyPrefix}</strong>{' '}
                  {t.welcome.privacyBody}
                </p>
              </div>
            </div>

            {/* Right column: Visual Feature Cards */}
            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-4 space-y-3">
                <div className="flex items-start gap-3 rounded-xl bg-[var(--bg-surface)] p-3.5 border border-[var(--border-hairline)]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-500/15 text-[#3B82F6] dark:text-[#42C8FF]">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {t.welcome.cards.tutorTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{t.welcome.cards.tutorDesc}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-[var(--bg-surface)] p-3.5 border border-[var(--border-hairline)]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-500/15 text-[#8B5CF6] dark:text-[#A78BFA]">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {t.welcome.cards.plannerTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{t.welcome.cards.plannerDesc}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-[var(--bg-surface)] p-3.5 border border-[var(--border-hairline)]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-[#10B981] dark:text-[#37D99A]">
                    <BarChart3 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {t.welcome.cards.analyticsTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {t.welcome.cards.analyticsDesc}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-[var(--bg-surface)] p-3.5 border border-[var(--border-hairline)]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/15 text-[#F59E0B] dark:text-[#F5B95C]">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {t.welcome.cards.notesTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{t.welcome.cards.notesDesc}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 px-1 text-[11px] text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.welcome.noLogin}
                  </span>
                  <span>{t.welcome.classesBadge}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
