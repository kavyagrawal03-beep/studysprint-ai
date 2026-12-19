import React, { Suspense, lazy, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { StudyProvider, useStudy } from './context/StudyContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { StudyEntryModal } from './components/StudyEntryModal';
import { OnboardingModal } from './components/OnboardingModal';
import { WelcomeAuthScreen } from './components/WelcomeAuthScreen';
import { BrandMark } from './components/BrandMark';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StudyFilesDrawer } from './components/StudyFilesDrawer';
import { AetherIntro } from './components/AetherIntro';
import { AETHER_EASE, AetherSkeleton } from './components/MotionPrimitives';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AIAssistantPage = lazy(() => import('./pages/AIAssistantPage').then((m) => ({ default: m.AIAssistantPage })));
const PlannerPage = lazy(() => import('./pages/PlannerPage').then((m) => ({ default: m.PlannerPage })));
const StudyHistoryPage = lazy(() => import('./pages/StudyHistoryPage').then((m) => ({ default: m.StudyHistoryPage })));
const SubjectsPage = lazy(() => import('./pages/SubjectsPage').then((m) => ({ default: m.SubjectsPage })));
const HomeworkPage = lazy(() => import('./pages/HomeworkPage').then((m) => ({ default: m.HomeworkPage })));
const ExamsCenterPage = lazy(() => import('./pages/ExamsCenterPage').then((m) => ({ default: m.ExamsCenterPage })));
const CalendarPage = lazy(() => import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const TimetablePage = lazy(() => import('./pages/TimetablePage').then((m) => ({ default: m.TimetablePage })));
const LearningCenterPage = lazy(() => import('./pages/LearningCenterPage').then((m) => ({ default: m.LearningCenterPage })));
const NotesStudioPage = lazy(() => import('./pages/NotesStudioPage').then((m) => ({ default: m.NotesStudioPage })));
const PeriodicTablePage = lazy(() => import('./pages/PeriodicTablePage').then((m) => ({ default: m.PeriodicTablePage })));
const TestCenterPage = lazy(() => import('./pages/TestCenterPage').then((m) => ({ default: m.TestCenterPage })));
const DailyQuizPage = lazy(() => import('./pages/DailyQuizPage').then((m) => ({ default: m.DailyQuizPage })));
const TestHistoryPage = lazy(() => import('./pages/TestHistoryPage').then((m) => ({ default: m.TestHistoryPage })));
const MarksheetsPage = lazy(() => import('./pages/MarksheetsPage').then((m) => ({ default: m.MarksheetsPage })));
const MistakeNotebookPage = lazy(() => import('./pages/MistakeNotebookPage').then((m) => ({ default: m.MistakeNotebookPage })));
const TestAnalyticsPage = lazy(() => import('./pages/TestAnalyticsPage').then((m) => ({ default: m.TestAnalyticsPage })));
const WorksheetCenterPage = lazy(() => import('./pages/WorksheetCenterPage').then((m) => ({ default: m.WorksheetCenterPage })));
const RevisionCenterPage = lazy(() => import('./pages/RevisionCenterPage').then((m) => ({ default: m.RevisionCenterPage })));
const FocusCenterPage = lazy(() => import('./pages/FocusCenterPage').then((m) => ({ default: m.FocusCenterPage })));
const CalculatorPage = lazy(() => import('./pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage })));
const DsaLabPage = lazy(() => import('./pages/DsaLabPage').then((m) => ({ default: m.DsaLabPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

import { useTranslation } from './i18n/translations';

const StudySprintShell: React.FC = () => {
  const {
    hydrated,
    startupPhase,
    initError,
    storageWarning,
    dismissStorageWarning,
    retryInitialization,
    notFoundPath,
    clearNotFound,
    resetAllData,
    activeSection,
    welcomeOpen,
    toasts,
  } = useStudy();
  const { t } = useTranslation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [filesDrawerOpen, setFilesDrawerOpen] = useState(false);

  const renderPage = () => {
    if (notFoundPath) {
      return (
        <div className="ss-card ss-enter mx-auto my-8 max-w-lg rounded-3xl p-8 text-center space-y-4 border border-[var(--border-hairline)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-mono text-lg font-bold">
            404
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Page Not Found
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            We couldn’t find a StudySprint module at{' '}
            <code className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
              {notFoundPath}
            </code>
            .
          </p>
          <button
            type="button"
            onClick={clearNotFound}
            className="ss-btn-primary inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            Return to Dashboard
          </button>
        </div>
      );
    }

    switch (activeSection) {
      case 'dashboard':
        return <DashboardPage />;
      case 'assistant':
        return <AIAssistantPage />;
      case 'planner':
        return <PlannerPage />;
      case 'history':
        return <StudyHistoryPage />;
      case 'subjects':
        return <SubjectsPage />;
      case 'homework':
        return <HomeworkPage />;
      case 'exams':
        return <ExamsCenterPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'timetable':
        return <TimetablePage />;
      case 'learning':
        return <LearningCenterPage />;
      case 'notes':
        return <NotesStudioPage />;
      case 'periodic-table':
        return <PeriodicTablePage />;
      case 'tests':
        return <TestCenterPage />;
      case 'daily-quiz':
        return <DailyQuizPage />;
      case 'test-history':
        return <TestHistoryPage />;
      case 'marksheets':
        return <MarksheetsPage />;
      case 'mistakes':
        return <MistakeNotebookPage />;
      case 'test-analytics':
        return <TestAnalyticsPage />;
      case 'worksheets':
        return <WorksheetCenterPage />;
      case 'revisions':
        return <RevisionCenterPage />;
      case 'focus':
        return <FocusCenterPage />;
      case 'calculator':
        return <CalculatorPage />;
      case 'dsa':
        return <DsaLabPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'achievements':
        return <AchievementsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  if (startupPhase === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
        <div className="ss-card w-full max-w-md rounded-3xl border border-[var(--border-hairline)] p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-[var(--color-error)]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Unable to Restore Study Workspace
          </h1>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {initError || 'Local workspace initialization encountered an unexpected error.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={retryInitialization}
              className="ss-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={async () => {
                await resetAllData();
                retryInitialization();
              }}
              className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Reset Local Workspace
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center">
            <BrandMark size={44} variant="aether" />
          </div>
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            Loading StudySprint X...
          </p>
          <p className="text-xs text-[var(--text-muted)]">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (welcomeOpen) {
    return (
      <>
        <WelcomeAuthScreen />
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
          >
            {toasts.map((toastItem) => (
              <div
                key={toastItem.id}
                className="flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-medium shadow-xl bg-[#0D0D0D] border border-white/15 text-white"
              >
                {toastItem.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
                ) : toastItem.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
                ) : (
                  <Info className="h-4 w-4 shrink-0 text-[#D9DADD]" />
                )}
                <span>{toastItem.text}</span>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="relative flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-clip">
      {/* Subtle GPU-friendly ambient lighting behind the workspace */}
      <div
        aria-hidden="true"
        className="no-print ss-ambient-layer pointer-events-none fixed inset-0 z-0"
      />

      <AetherIntro />

      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onOpenFiles={() => setFilesDrawerOpen(true)}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-transparent">
        <Header
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenFiles={() => setFilesDrawerOpen(true)}
        />

        {storageWarning && (
          <div className="no-print mx-auto mt-3 w-full max-w-[1440px] px-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/60 dark:border-amber-500/40 bg-amber-50/90 dark:bg-amber-950/35 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#F5B95C]" />
                <span>{storageWarning}</span>
              </div>
              <button
                type="button"
                onClick={dismissStorageWarning}
                className="rounded-lg px-2 py-1 text-[11px] font-semibold hover:bg-black/5 dark:hover:bg-white/10"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <Suspense fallback={<AetherSkeleton label={t.common.loading} />}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={notFoundPath ? `404-${notFoundPath}` : activeSection}
                initial={{ opacity: 0, y: 8, scale: 0.996 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -5, scale: 0.998 }}
                transition={{ duration: 0.22, ease: AETHER_EASE }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </main>
      </div>

      <StudyEntryModal />
      <OnboardingModal />
      <StudyFilesDrawer open={filesDrawerOpen} onClose={() => setFilesDrawerOpen(false)} />

      {/* Animated Toast Stack */}
      <div
        aria-live="polite"
        className="no-print pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toastItem) => (
            <motion.div
              key={toastItem.id}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 18, scale: 0.96 }}
              transition={{ duration: 0.22, ease: AETHER_EASE }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-medium shadow-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
            >
              {toastItem.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
              ) : toastItem.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-[var(--color-error)]" />
              ) : (
                <Info className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
              )}
              <span className="text-[var(--text-primary)]">{toastItem.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <StudyProvider>
          <StudySprintShell />
        </StudyProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
