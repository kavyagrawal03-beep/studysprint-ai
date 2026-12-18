import React, { Suspense, lazy, useState } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { StudyProvider, useStudy } from './context/StudyContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { StudyEntryModal } from './components/StudyEntryModal';
import { OnboardingModal } from './components/OnboardingModal';
import { DashboardPage } from './pages/DashboardPage';

const AIAssistantPage = lazy(() => import('./pages/AIAssistantPage').then((m) => ({ default: m.AIAssistantPage })));
const PlannerPage = lazy(() => import('./pages/PlannerPage').then((m) => ({ default: m.PlannerPage })));
const TimetablePage = lazy(() => import('./pages/TimetablePage').then((m) => ({ default: m.TimetablePage })));
const LearningCenterPage = lazy(() =>
  import('./pages/LearningCenterPage').then((m) => ({ default: m.LearningCenterPage }))
);
const NotesStudioPage = lazy(() => import('./pages/NotesStudioPage').then((m) => ({ default: m.NotesStudioPage })));
const PeriodicTablePage = lazy(() =>
  import('./pages/PeriodicTablePage').then((m) => ({ default: m.PeriodicTablePage }))
);
const TestCenterPage = lazy(() => import('./pages/TestCenterPage').then((m) => ({ default: m.TestCenterPage })));
const WorksheetCenterPage = lazy(() =>
  import('./pages/WorksheetCenterPage').then((m) => ({ default: m.WorksheetCenterPage }))
);
const RevisionCenterPage = lazy(() =>
  import('./pages/RevisionCenterPage').then((m) => ({ default: m.RevisionCenterPage }))
);
const FocusCenterPage = lazy(() => import('./pages/FocusCenterPage').then((m) => ({ default: m.FocusCenterPage })));
const CalculatorPage = lazy(() => import('./pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage })));
const DsaLabPage = lazy(() => import('./pages/DsaLabPage').then((m) => ({ default: m.DsaLabPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const PageFallback: React.FC = () => (
  <div role="status" className="py-16 text-center text-xs text-[var(--text-muted)]">
    Loading section...
  </div>
);

const StudySprintShell: React.FC = () => {
  const { hydrated, activeSection, toasts } = useStudy();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const renderPage = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardPage />;
      case 'assistant':
        return <AIAssistantPage />;
      case 'planner':
        return <PlannerPage />;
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
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)] font-display font-bold text-white">
            S
          </div>
          <p className="text-xs text-[var(--text-muted)]">Loading StudySprint workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileNav={() => setMobileNavOpen(true)} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          <Suspense fallback={<PageFallback />}>{renderPage()}</Suspense>
        </main>
      </div>

      <StudyEntryModal />
      <OnboardingModal />

      {/* Toast Stack */}
      {/* Kept mounted so screen readers observe toasts added later. */}
      <div
        aria-live="polite"
        role="status"
        className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
      >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="ss-card ss-enter flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-medium shadow-lg"
            >
              {t.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              ) : t.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              ) : (
                <Info className="h-4 w-4 shrink-0 text-cyan-500" />
              )}
              <span className="text-[var(--text-primary)]">{t.text}</span>
            </div>
          ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <StudyProvider>
      <StudySprintShell />
    </StudyProvider>
  );
}
