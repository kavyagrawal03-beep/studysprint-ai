import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Calendar,
  Check,
  ClipboardCheck,
  Compass,
  Eraser,
  FileText,
  Layers,
  Loader2,
  Menu,
  PenTool,
  RefreshCw,
  Shapes,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useStudy } from '../../context/StudyContext';
import { NavSection } from '../../types/studysprint';
import {
  PremiumAreaChart,
  PremiumDonutChart,
  PremiumProgressRing,
} from '../charts/Charts';
import { buildDailyStudySeries, buildSubjectDistributionSlices } from '../../utils/chartData';
import { formatHoursDecimal, getTodayStr } from '../../utils/date';

const LazyNeuralSphere3D = lazy(() =>
  import('./NeuralSphere3D').then((m) => ({ default: m.NeuralSphere3D }))
);

interface AssistantPreviewTopic {
  id: string;
  subject: string;
  title: string;
  prompt: string;
  responseLead: string;
  steps: string[];
}

const ASSISTANT_PREVIEWS: AssistantPreviewTopic[] = [
  {
    id: 'optics',
    subject: 'Physics',
    title: 'Thin Lens Sign Convention',
    prompt: 'Why is focal length positive for a convex lens and negative for concave?',
    responseLead: 'Measured along the direction of incident light from the optical centre:',
    steps: [
      'Parallel rays converge after a convex lens on the +x side, so f > 0.',
      'Parallel rays diverge from a concave lens and trace back to the -x side, so f < 0.',
      'Apply 1/f = 1/v - 1/u consistently before substituting numerical magnitudes.',
    ],
  },
  {
    id: 'calculus',
    subject: 'Mathematics',
    title: 'Chain Rule Intuition',
    prompt: 'How do I know when to apply the chain rule on composite functions?',
    responseLead: 'Whenever one expression sits directly inside another operation:',
    steps: [
      'Identify the outer layer f(u) and inner layer u = g(x).',
      'Differentiate the outer function while leaving g(x) untouched inside.',
      'Multiply by g′(x) so the inner rate of change scales the final derivative.',
    ],
  },
  {
    id: 'dsa',
    subject: 'Computer Science',
    title: 'Binary Search Bounds',
    prompt: 'What causes infinite loops in binary search mid updates?',
    responseLead: 'Mismatching your loop invariant with floor vs ceiling midpoint calculations:',
    steps: [
      'For inclusive bounds [left, right], use while (left <= right).',
      'Always advance left = mid + 1 or right = mid - 1 when mid is excluded.',
      'Test edge cases on 1-element and 2-element sorted arrays before submitting.',
    ],
  },
];

const PLANNER_PREVIEW_DAYS = [
  {
    day: 'MON',
    blocks: [
      { subject: 'Mathematics', topic: 'Quadratic Equations', duration: '45m', done: true },
      { subject: 'Physics', topic: 'Kinematics Graphs', duration: '40m', done: true },
    ],
  },
  {
    day: 'TUE',
    blocks: [
      { subject: 'Chemistry', topic: 'Chemical Bonding', duration: '50m', done: true },
      { subject: 'Revision', topic: 'Active Recall Set', duration: '25m', done: true },
    ],
  },
  {
    day: 'WED',
    blocks: [
      { subject: 'Computer Science', topic: 'Two-Pointer Arrays', duration: '45m', done: true },
      { subject: 'Mathematics', topic: 'Trig Identities', duration: '40m', done: false },
    ],
  },
  {
    day: 'THU',
    blocks: [
      { subject: 'Physics', topic: 'Newtonian Dynamics', duration: '50m', done: false },
      { subject: 'Notes Studio', topic: 'Free-Body Diagrams', duration: '30m', done: false },
    ],
  },
];

const SAMPLE_CURVE_POINTS = [
  { label: 'Mon', fullLabel: 'Mon (Preview)', value: 65 },
  { label: 'Tue', fullLabel: 'Tue (Preview)', value: 90 },
  { label: 'Wed', fullLabel: 'Wed (Preview)', value: 75 },
  { label: 'Thu', fullLabel: 'Thu (Preview)', value: 115 },
  { label: 'Fri', fullLabel: 'Fri (Preview)', value: 95 },
  { label: 'Sat', fullLabel: 'Sat (Preview)', value: 140 },
  { label: 'Sun', fullLabel: 'Sun (Preview)', value: 120 },
];

const SAMPLE_DONUT_SLICES = [
  { label: 'Mathematics', value: 240, color: '#FFFFFF' },
  { label: 'Physics', value: 185, color: '#A1A1AA' },
  { label: 'Chemistry', value: 130, color: '#71717A' },
  { label: 'Computer Science', value: 145, color: '#3F3F46' },
];

export const WelcomePage: React.FC = () => {
  const {
    authUser,
    authLoading,
    firebaseAuthAvailable,
    signInGoogle,
    continueAsGuest,
    setWelcomeOpen,
    setActiveSection,
    studyLogs,
    subjectStats,
    weeklyProgress,
  } = useStudy();

  const prefersReducedMotion = useReducedMotion();
  const scrollProgressRef = useRef<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeAssistantTab, setActiveAssistantTab] = useState<string>('optics');
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const heroHeight = Math.max(window.innerHeight || 800, 500);
      scrollProgressRef.current = Math.max(0, Math.min(1.5, window.scrollY / heroHeight));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const enterWorkspace = (targetSection: NavSection = 'dashboard') => {
    if (authUser) {
      setWelcomeOpen(false);
      setActiveSection(targetSection);
    } else {
      continueAsGuest();
      if (targetSection !== 'dashboard') {
        setActiveSection(targetSection);
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handleSignInAction = async () => {
    setMobileMenuOpen(false);
    if (authUser) {
      enterWorkspace('dashboard');
      return;
    }
    if (firebaseAuthAvailable) {
      await signInGoogle();
    } else {
      enterWorkspace('dashboard');
    }
  };

  const hasRealLogs = studyLogs.length > 0;
  const todayStr = getTodayStr();

  const analyticsCurvePoints = useMemo(() => {
    if (!hasRealLogs) return SAMPLE_CURVE_POINTS;
    return buildDailyStudySeries({ logs: studyLogs, days: 7, todayStr });
  }, [hasRealLogs, studyLogs, todayStr]);

  const analyticsCurveMax = useMemo(
    () => Math.max(...analyticsCurvePoints.map((p) => p.value), 60),
    [analyticsCurvePoints]
  );

  const analyticsDonutSlices = useMemo(() => {
    if (!hasRealLogs) return SAMPLE_DONUT_SLICES;
    const real = buildSubjectDistributionSlices(subjectStats, 'allTime');
    if (real.length === 0) return SAMPLE_DONUT_SLICES;
    const monochromePalette = ['#FFFFFF', '#D4D4D8', '#A1A1AA', '#71717A', '#52525B', '#3F3F46'];
    return real.map((s, idx) => ({
      ...s,
      color: monochromePalette[idx % monochromePalette.length],
    }));
  }, [hasRealLogs, subjectStats]);

  const totalAnalyticsMinutes = useMemo(() => {
    if (!hasRealLogs) return 700;
    return studyLogs.reduce((acc, l) => acc + l.minutes, 0);
  }, [hasRealLogs, studyLogs]);

  const selectedTopic =
    ASSISTANT_PREVIEWS.find((item) => item.id === activeAssistantTab) || ASSISTANT_PREVIEWS[0];

  const navItems = [
    { id: 'product', label: 'The Product' },
    { id: 'features', label: 'Features' },
    { id: 'tools', label: 'Learning Tools' },
    { id: 'about', label: 'About' },
  ];

  return (
    <div className="ss-monochrome-dark min-h-screen bg-black text-white selection:bg-white selection:text-black overflow-x-clip">
      {/* Minimal Monochrome Pill Navigation */}
      <header className="fixed top-4 inset-x-0 z-40 px-4 sm:px-6 pointer-events-none">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full border border-white/14 bg-black/85 px-4 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.75)] pointer-events-auto">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-white"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" stroke="white" strokeWidth="1.2" strokeOpacity="0.85" />
              <ellipse
                cx="12"
                cy="12"
                rx="9.5"
                ry="3.8"
                stroke="white"
                strokeWidth="1.1"
                strokeOpacity="0.5"
                transform="rotate(-28 12 12)"
              />
              <circle cx="12" cy="12" r="2.2" fill="white" />
            </svg>
            <span className="font-display text-sm font-bold tracking-tight text-white">
              StudySprint
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6" aria-label="Welcome navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400 transition-colors hover:text-white whitespace-nowrap shrink-0"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={authLoading}
              onClick={handleSignInAction}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-transparent px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-200 transition-colors hover:border-white/45 hover:text-white whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {authLoading && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>{authUser ? authUser.displayName?.split(' ')[0] || 'Account' : 'Sign In'}</span>
            </button>
            <button
              type="button"
              onClick={() => enterWorkspace('dashboard')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-black transition-transform hover:scale-[1.02] hover:bg-zinc-200 whitespace-nowrap shrink-0"
            >
              <span>{authUser ? 'Open Dashboard' : 'Start Learning'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 text-zinc-200 hover:text-white"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="mx-auto mt-2 max-w-6xl rounded-3xl border border-white/14 bg-zinc-950/95 p-4 shadow-2xl pointer-events-auto md:hidden space-y-3">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="rounded-xl px-3 py-2.5 text-left text-xs font-medium uppercase tracking-[0.14em] text-zinc-300 hover:bg-white/10 hover:text-white"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={handleSignInAction}
                className="rounded-full border border-white/20 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white"
              >
                {authUser ? `Signed in (${authUser.displayName?.split(' ')[0] || 'Account'})` : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => enterWorkspace('dashboard')}
                className="rounded-full bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-black"
              >
                {authUser ? 'Open Dashboard' : 'Start Learning'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION — PURE BLACK + CHROME 3D SPHERE + ASYMMETRIC EDITORIAL LAYOUT */}
      <section
        id="top"
        className="relative flex min-h-[100svh] flex-col justify-end bg-black px-5 pb-12 pt-28 sm:px-10 sm:pb-14 lg:px-14"
      >
        {/* Interactive 3D Chrome Sphere Viewport */}
        <div className="absolute inset-0 z-0">
          <Suspense fallback={<div className="h-full w-full bg-black" />}>
            <LazyNeuralSphere3D scrollProgressRef={scrollProgressRef} />
          </Suspense>
        </div>

        {/* Measured Bottom Vignette for Guaranteed Contrast without Obscuring Center Chrome Core */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[56%] bg-gradient-to-t from-black via-black/75 to-transparent"
        />

        {/* Lower Editorial Overlay Grid */}
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <motion.div
              className="lg:col-span-7 space-y-4"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-zinc-400">
                YOUR INTELLIGENT LEARNING SPACE
              </p>
              <h1
                className="font-display font-bold uppercase tracking-[-0.03em] text-white leading-[0.94]"
                style={{ fontSize: 'clamp(2.5rem, 5.6vw, 5.1rem)' }}
              >
                TURN STUDY
                <br />
                INTO PROGRESS.
              </h1>
            </motion.div>

            <motion.div
              className="lg:col-span-5 space-y-6 lg:pb-1"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.75,
                delay: prefersReducedMotion ? 0 : 0.12,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <p className="max-w-md text-sm sm:text-base leading-relaxed text-zinc-300">
                An intelligent learning workspace to understand concepts, plan your time and discover your academic potential.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => enterWorkspace('dashboard')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-black transition-all hover:bg-zinc-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  <span>START LEARNING</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('product')}
                  className="inline-flex items-center gap-2 rounded-full border border-white/28 bg-transparent px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-white hover:bg-white/5 whitespace-nowrap shrink-0"
                >
                  <span>EXPLORE THE PLATFORM</span>
                </button>
              </div>
            </motion.div>
          </div>

          {/* Subtle Bottom Scroll Indicator */}
          <div className="mt-10 flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-zinc-500">
            <span className="font-mono uppercase tracking-[0.18em]">
              Interactive 3D Core · Move pointer or touch to inspect
            </span>
            <button
              type="button"
              onClick={() => scrollToSection('product')}
              className="inline-flex items-center gap-1.5 uppercase tracking-[0.16em] text-zinc-400 transition-colors hover:text-white"
            >
              <span>Scroll</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 1: THE PRODUCT — Philosophy & Architecture */}
      <section id="product" className="border-t border-white/10 bg-black px-5 py-24 sm:px-10 lg:px-14">
        <div className="mx-auto max-w-6xl space-y-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                01. The Product
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                Designed for calm focus, honest tracking, and real retention.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm sm:text-base leading-relaxed text-zinc-400">
                StudySprint replaces fragmented calendars, note apps, and test sheets with one integrated workspace built around how students actually learn.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                index: '01',
                title: 'Understand Deeply',
                body: 'Work through hard topics with guided step-by-step AI reasoning, an infinite drawing notebook, and interactive DSA and science labs.',
                actionLabel: 'Open Subjects',
                section: 'subjects' as NavSection,
              },
              {
                index: '02',
                title: 'Plan Deliberately',
                body: 'Structure every week with realistic time blocks, exam countdowns, homework queues, and spaced-repetition reminders.',
                actionLabel: 'Open Timetable',
                section: 'timetable' as NavSection,
              },
              {
                index: '03',
                title: 'Measure Honestly',
                body: 'Every study chart, marksheet, and mastery curve reflects only genuine sessions and tests completed inside your workspace.',
                actionLabel: 'Open Dashboard',
                section: 'dashboard' as NavSection,
              },
            ].map((pillar) => (
              <div
                key={pillar.index}
                className="flex flex-col justify-between rounded-3xl border border-white/12 bg-zinc-950 p-7 transition-colors hover:border-white/28"
              >
                <div className="space-y-4">
                  <span className="font-mono text-xs text-zinc-500">{pillar.index}</span>
                  <h3 className="font-display text-xl font-bold text-white">{pillar.title}</h3>
                  <p className="text-sm leading-relaxed text-zinc-400">{pillar.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => enterWorkspace(pillar.section)}
                  className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-200 hover:text-white self-start"
                >
                  <span>{pillar.actionLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: AI STUDY ASSISTANT */}
      <section id="features" className="border-t border-white/10 bg-[#050506] px-5 py-24 sm:px-10 lg:px-14">
        <div className="mx-auto max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              02. AI Study Assistant
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Understand more. Memorize less.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-zinc-400">
              Get help understanding difficult concepts with an AI learning companion tailored to your class level, syllabus, and preferred explanation style.
            </p>

            <div className="flex flex-wrap gap-2">
              {ASSISTANT_PREVIEWS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setActiveAssistantTab(topic.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    activeAssistantTab === topic.id
                      ? 'border-white bg-white text-black'
                      : 'border-white/15 bg-transparent text-zinc-400 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {topic.subject}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => enterWorkspace('assistant')}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-black transition-all hover:bg-zinc-200"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Launch AI Tutor</span>
            </button>
          </div>

          {/* Interactive Interface Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-white/14 bg-black p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4 text-xs">
                <div className="flex items-center gap-2.5 text-zinc-200 font-medium">
                  <Bot className="h-4 w-4 text-white" />
                  <span>{selectedTopic.title}</span>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  Interface Preview
                </span>
              </div>

              <div className="space-y-4">
                <div className="ml-auto max-w-md rounded-2xl border border-white/14 bg-zinc-900 px-4 py-3 text-xs sm:text-sm text-zinc-100">
                  {selectedTopic.prompt}
                </div>

                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5 space-y-3">
                  <p className="text-xs sm:text-sm font-medium text-white">
                    {selectedTopic.responseLead}
                  </p>
                  <ol className="space-y-2 text-xs sm:text-sm text-zinc-400">
                    {selectedTopic.steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="font-mono text-[11px] text-zinc-500 mt-0.5">
                          0{idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: SMART STUDY PLANNER */}
      <section className="border-t border-white/10 bg-black px-5 py-24 sm:px-10 lg:px-14">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                03. Smart Study Planner
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                Turn your goals into a plan.
              </h2>
              <p className="text-sm sm:text-base text-zinc-400">
                Balance subject workloads across the week, track daily sessions, and adjust blocks seamlessly as exam dates approach.
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterWorkspace('planner')}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-white hover:text-black transition-colors whitespace-nowrap shrink-0"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Open Study Planner</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLANNER_PREVIEW_DAYS.map((col) => (
              <div
                key={col.day}
                className="rounded-3xl border border-white/12 bg-zinc-950 p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="font-mono text-xs font-semibold tracking-[0.18em] text-white">
                    {col.day}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {col.blocks.length} blocks
                  </span>
                </div>
                <div className="space-y-3">
                  {col.blocks.map((blk) => (
                    <div
                      key={blk.topic}
                      className={`rounded-2xl border p-3.5 space-y-1.5 ${
                        blk.done
                          ? 'border-white/22 bg-zinc-900/90'
                          : 'border-white/10 bg-black'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                        <span className="truncate">{blk.subject}</span>
                        <span className="font-mono tabular-nums">{blk.duration}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-white truncate">{blk.topic}</p>
                        {blk.done && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: PERFORMANCE ANALYTICS */}
      <section id="analytics" className="border-t border-white/10 bg-[#050506] px-5 py-24 sm:px-10 lg:px-14">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                04. Performance Analytics
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                See your progress take shape.
              </h2>
              <p className="text-sm sm:text-base text-zinc-400">
                {hasRealLogs
                  ? 'Live curves rendered directly from your saved StudySprint sessions.'
                  : 'Inspect rolling study volume, subject time distribution, and weekly goal pacing—always computed from recorded sessions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterWorkspace('analytics')}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-white hover:text-black transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Analytics</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-white/12 bg-black p-6 lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display text-sm font-bold text-white">
                  7-Day Study Curve
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  {hasRealLogs ? 'Your Live Records' : 'Interface Preview'}
                </span>
              </div>
              <PremiumAreaChart
                points={analyticsCurvePoints}
                min={0}
                max={analyticsCurveMax}
                unit="m"
                color="#F4F4F5"
                ariaLabel="7-day study trend preview"
              />
            </div>

            <div className="rounded-3xl border border-white/12 bg-black p-6 lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display text-sm font-bold text-white">
                  Subject Time Balance
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  {hasRealLogs ? 'Live Split' : 'Interface Preview'}
                </span>
              </div>
              <PremiumDonutChart
                slices={analyticsDonutSlices}
                centerLabel={`${formatHoursDecimal(totalAnalyticsMinutes)}h`}
                centerSub={hasRealLogs ? 'Logged' : 'Preview'}
              />
              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <div>
                  <p className="text-xs font-medium text-white">Weekly Goal Completion</p>
                  <p className="text-[11px] text-zinc-500">
                    {hasRealLogs
                      ? `${weeklyProgress.completedHours.toFixed(1)}h / ${weeklyProgress.targetHours.toFixed(1)}h target`
                      : 'Tracks rolling 7-day progress automatically'}
                  </p>
                </div>
                <PremiumProgressRing
                  percentage={hasRealLogs ? weeklyProgress.percentage : 78}
                  size={74}
                  strokeWidth={7}
                  label={`${hasRealLogs ? weeklyProgress.percentage : 78}%`}
                  colorStart="#FFFFFF"
                  colorEnd="#71717A"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: NOTES STUDIO */}
      <section className="border-t border-white/10 bg-black px-5 py-24 sm:px-10 lg:px-14">
        <div className="mx-auto max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-3xl border border-white/14 bg-zinc-950 p-6 sm:p-8 space-y-5">
              {/* Minimal Floating Toolbar Preview */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 rounded-full border border-white/12 bg-black px-3 py-1.5 text-zinc-300">
                  <PenTool className="h-3.5 w-3.5 text-white" />
                  <Shapes className="h-3.5 w-3.5" />
                  <Eraser className="h-3.5 w-3.5" />
                  <span className="h-3 w-px bg-white/15" />
                  <span className="font-mono text-[11px] text-zinc-400">Infinite Canvas</span>
                </div>
                <span className="font-mono text-[11px] text-zinc-500">Physics · Optics</span>
              </div>

              {/* Notebook & Diagram Preview */}
              <div
                className="rounded-2xl border border-white/10 bg-black p-6 space-y-4"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <p className="font-handwritten text-3xl text-white">
                  Wave Optics — Interference &amp; Path Difference
                </p>
                <svg viewBox="0 0 420 130" className="w-full h-32" aria-hidden="true">
                  <line x1="20" y1="65" x2="395" y2="65" stroke="rgba(255,255,255,0.22)" strokeDasharray="4 4" />
                  <line x1="90" y1="20" x2="90" y2="110" stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
                  <path d="M 90 42 L 340 65 L 90 88" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
                  <path d="M 150 55 C 210 22, 270 108, 340 65" fill="none" stroke="#A1A1AA" strokeWidth="1.4" strokeDasharray="5 3" />
                  <circle cx="90" cy="42" r="3.5" fill="white" />
                  <circle cx="90" cy="88" r="3.5" fill="white" />
                  <circle cx="340" cy="65" r="4.5" fill="white" />
                </svg>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-400">
                  <span>Δx = (d · y) / D</span>
                  <span>Constructive maxima: Δx = nλ</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              05. Notes Studio
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Your ideas deserve a better workspace.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-zinc-400">
              Combine rich structured notebooks with an infinite vector drawing canvas—sketch derivations, label diagrams, and organize chapters in one place.
            </p>
            <button
              type="button"
              onClick={() => enterWorkspace('notes')}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-black transition-all hover:bg-zinc-200"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Open Notes Studio</span>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 6: REVISION & TESTING */}
      <section id="tools" className="border-t border-white/10 bg-[#050506] px-5 py-24 sm:px-10 lg:px-14">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Revision Centre Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-white/12 bg-black p-8 space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-zinc-500 font-mono uppercase tracking-[0.18em]">
                  <span>06A. Revision Centre</span>
                  <RefreshCw className="h-4 w-4 text-zinc-300" />
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Make every revision count.
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Schedule spaced-repetition checkpoints automatically so fragile chapters resurface right before you forget them.
                </p>

                <div className="grid grid-cols-5 gap-2 pt-2">
                  {['Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 30'].map((step, idx) => (
                    <div
                      key={step}
                      className={`rounded-2xl border px-2 py-3 text-center ${
                        idx < 3
                          ? 'border-white/25 bg-zinc-900 text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      <span className="block font-mono text-[11px] font-semibold">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => enterWorkspace('revisions')}
                className="inline-flex items-center gap-2 self-start rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-white hover:text-black transition-colors"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Open Revision Centre</span>
              </button>
            </div>

            {/* Test Centre Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-white/12 bg-black p-8 space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-zinc-500 font-mono uppercase tracking-[0.18em]">
                  <span>06B. Test Centre &amp; Marksheets</span>
                  <ClipboardCheck className="h-4 w-4 text-zinc-300" />
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Prepare with purpose.
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Run timed chapter tests and Sunday assessments, capture missed questions in your Mistake Notebook, and generate formal printable marksheets.
                </p>

                <div className="rounded-2xl border border-white/12 bg-zinc-950 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-zinc-300">
                    <span>Question Navigator · Timed Assessment</span>
                    <span className="font-mono text-zinc-400">45:00</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((q) => (
                      <div
                        key={q}
                        className={`rounded-lg py-1.5 text-center font-mono text-[11px] ${
                          q <= 4
                            ? 'bg-white text-black font-semibold'
                            : 'border border-white/15 text-zinc-400'
                        }`}
                      >
                        Q{q}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => enterWorkspace('tests')}
                className="inline-flex items-center gap-2 self-start rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-white hover:text-black transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Open Test Centre</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: ABOUT & FINAL CTA */}
      <section
        id="about"
        className="relative overflow-hidden border-t border-white/10 bg-black px-5 py-28 sm:px-10 lg:px-14"
      >
        {/* Subtle Monochrome Neural-Wave SVG Backdrop */}
        <svg
          viewBox="0 0 1440 480"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          aria-hidden="true"
        >
          <path
            d="M-40 360 C 240 200, 480 420, 760 220 C 1020 40, 1240 280, 1480 120"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
          />
          <path
            d="M-40 160 C 260 320, 560 80, 860 260 C 1100 400, 1300 140, 1480 240"
            fill="none"
            stroke="rgba(161,161,170,0.35)"
            strokeWidth="1"
          />
          <path
            d="M80 470 C 340 240, 620 340, 920 140 C 1140 0, 1300 180, 1480 50"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.9"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-4xl text-center space-y-8">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-400">
            <Compass className="h-3.5 w-3.5 text-white" />
            <span>Local-First Privacy · English, हिन्दी &amp; Hinglish · Guest Mode Ready</span>
          </div>

          <h2 className="font-display text-4xl sm:text-6xl font-bold uppercase tracking-tight text-white leading-[0.98]">
            YOUR NEXT BREAKTHROUGH STARTS HERE.
          </h2>

          <p className="mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-zinc-300">
            Build better habits, discover your strengths and make every study session count with StudySprint. Your study records stay safely saved in your browser without mandatory sign-up.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => enterWorkspace('dashboard')}
              className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-black transition-all hover:bg-zinc-200 hover:-translate-y-0.5"
            >
              <span>START YOUR JOURNEY</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => enterWorkspace('dashboard')}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/70 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-white hover:bg-white/10"
            >
              <span>EXPLORE THE DASHBOARD</span>
            </button>
          </div>

          {firebaseAuthAvailable && !authUser && (
            <div className="pt-1">
              <button
                type="button"
                disabled={authLoading}
                onClick={handleSignInAction}
                className="text-xs text-zinc-400 underline underline-offset-4 transition-colors hover:text-white disabled:opacity-50"
              >
                {authLoading ? 'Connecting Google Account...' : 'Or sign in with Google to separate your workspace profile'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* MINIMAL MONOCHROME FOOTER */}
      <footer className="border-t border-white/10 bg-black px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-bold text-white">StudySprint</span>
            <span aria-hidden="true">·</span>
            <span>© 2026 StudySprint</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => scrollToSection('product')}
              className="hover:text-white transition-colors"
            >
              The Product
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-white transition-colors"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tools')}
              className="hover:text-white transition-colors"
            >
              Learning Tools
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('privacy')}
              className="hover:text-white transition-colors"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('terms')}
              className="hover:text-white transition-colors"
            >
              Terms
            </button>
          </div>
        </div>
      </footer>

      {/* Privacy & Terms Dialog */}
      {legalDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={legalDialog === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-zinc-950 p-6 sm:p-8 space-y-4 text-zinc-300 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-white">
                <ShieldCheck className="h-4 w-4" />
                <h3 className="font-display text-base font-bold">
                  {legalDialog === 'privacy' ? 'StudySprint Privacy' : 'StudySprint Terms of Use'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {legalDialog === 'privacy' ? (
              <p className="text-xs sm:text-sm leading-relaxed text-zinc-400">
                Your study logs, notebooks, timetables, revisions, and test results are stored locally in your browser via IndexedDB and localStorage. Guest Mode requires no account. Optional Google sign-in isolates workspace storage per user profile, and AI Study Assistant prompts are processed securely through the StudySprint backend proxy without exposing API keys in client code.
              </p>
            ) : (
              <p className="text-xs sm:text-sm leading-relaxed text-zinc-400">
                StudySprint is designed as an academic productivity and self-study platform. All exported JSON backups, CSV files, and marksheets are generated locally from your recorded sessions. Please export periodic JSON backups from Settings before clearing browser storage.
              </p>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
