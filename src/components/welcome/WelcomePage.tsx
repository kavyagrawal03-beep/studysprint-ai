import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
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
import { OrbitHero } from '../../../components/ui/orbit-cards-hero';
import { useStudy } from '../../context/StudyContext';
import { NavSection } from '../../types/studysprint';
import {
  PremiumAreaChart,
  PremiumDonutChart,
  PremiumProgressRing,
} from '../charts/Charts';
import { buildDailyStudySeries, buildSubjectDistributionSlices } from '../../utils/chartData';
import { formatHoursDecimal, getTodayStr } from '../../utils/date';
import welcomePortrait from '../../assets/images/welcome_orbit_portrait_1797665290969.jpg';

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
  { label: 'Mathematics', value: 240, color: '#141414' },
  { label: 'Physics', value: 185, color: '#52504B' },
  { label: 'Chemistry', value: 130, color: '#8C8982' },
  { label: 'Computer Science', value: 145, color: '#C2BEB6' },
];

const MOBILE_ORBIT_CHIPS = [
  { label: 'Focus', caption: 'Deep sessions' },
  { label: 'AI Tutor', caption: 'Step-by-step' },
  { label: 'Planner', caption: 'Daily blocks' },
  { label: 'Notes', caption: 'Sketch & type' },
  { label: 'Tests', caption: 'Marksheets' },
  { label: 'Revise', caption: 'Spaced recall' },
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>('product');
  const [activeAssistantTab, setActiveAssistantTab] = useState<string>('optics');
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);

  const enterWorkspace = (targetSection: NavSection = 'dashboard') => {
    setMobileMenuOpen(false);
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
    setActiveNav(id);
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handlePrimaryAuthAction = async () => {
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

  const handleSecondaryHeroAction = () => {
    setMobileMenuOpen(false);
    if (authUser) {
      scrollToSection('features');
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
    const editorialPalette = ['#141414', '#3D3B37', '#63605A', '#8C8982', '#B0ACA4', '#CFCBC3'];
    return real.map((s, idx) => ({
      ...s,
      color: editorialPalette[idx % editorialPalette.length],
    }));
  }, [hasRealLogs, subjectStats]);

  const totalAnalyticsMinutes = useMemo(() => {
    if (!hasRealLogs) return 700;
    return studyLogs.reduce((acc, l) => acc + l.minutes, 0);
  }, [hasRealLogs, studyLogs]);

  const selectedTopic =
    ASSISTANT_PREVIEWS.find((item) => item.id === activeAssistantTab) || ASSISTANT_PREVIEWS[0];

  const navItems = [
    { id: 'product', label: 'Product' },
    { id: 'features', label: 'AI Tutor' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'tools', label: 'Tools' },
  ];

  const primaryLabel = authUser
    ? 'Open Dashboard'
    : firebaseAuthAvailable
    ? 'Continue with Google'
    : 'Start Learning';

  const secondaryLabel = authUser ? 'Explore Features' : 'Continue as Guest';

  return (
    <div
      id="top"
      className="min-h-screen bg-[#fbfaf7] text-[#141414] selection:bg-[#141414] selection:text-[#fbfaf7] overflow-x-clip [--text-primary:#141414] [--text-secondary:#3b3a36] [--text-muted:#73716c] [--bg-elevated:#f3f1ec] [--bg-subtle:#ebe8e1] [--border-hairline:#e5e2dc] [--border-strong:#cbc7be]"
    >
      {/* DESKTOP & TABLET HERO — Warm Porcelain Orbit Cards Stage */}
      <div className="hidden md:block bg-[#fbfaf7]">
        <OrbitHero
          brand="StudySprint"
          titleLine1="Make every minute"
          titleLine2="move you forward."
          subtitle={'StudySprint brings your subjects, AI tutor, planner, notes,\nand tests together — all in one focused space.'}
          primaryCta={authLoading ? 'Connecting…' : primaryLabel}
          secondaryCta={secondaryLabel}
          appLabel={authUser ? 'Open App' : 'Start Learning'}
          navItems={navItems}
          activeNav={activeNav}
          onNavSelect={scrollToSection}
          onBrandClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })}
          onPrimaryClick={handlePrimaryAuthAction}
          onSecondaryClick={handleSecondaryHeroAction}
          onAppClick={() => enterWorkspace('dashboard')}
          primaryDisabled={authLoading}
          leftCardTitle={'Turn study\ninto progress.'}
          leftCardBody={'Plan, understand and\nrevise with calm.'}
          rightCardTitle={'Subjects, notes\n& tests united.'}
          rightCardBody={'Local-first storage\nin your browser.'}
          rightCardMonograms={['M', 'P', 'C']}
          trustedText={'Built for focused students\nClasses 6–12 & beyond.'}
          trustedMonograms={['AI', 'N', 'P', 'T']}
          calmText={'Less chaos.\nMore clarity.'}
          badgeText="A MORE FOCUSED YOU • EVERY DAY —"
          ringSeconds={46}
          reducedMotion={Boolean(prefersReducedMotion)}
        />
      </div>

      {/* MOBILE HERO — Crisp Warm Porcelain Responsive Layout */}
      <section className="md:hidden relative bg-[#fbfaf7] px-5 pb-12 pt-5">
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })}
            className="inline-flex items-center gap-2 text-[#141414] font-semibold tracking-tight whitespace-nowrap shrink-0"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" stroke="#141414" strokeWidth="1.4" />
              <ellipse
                cx="12"
                cy="12"
                rx="9.5"
                ry="3.8"
                stroke="#141414"
                strokeWidth="1.2"
                strokeOpacity="0.6"
                transform="rotate(-28 12 12)"
              />
              <circle cx="12" cy="12" r="2.2" fill="#141414" />
            </svg>
            <span className="text-lg">StudySprint</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => enterWorkspace('dashboard')}
              className="rounded-full bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#fbfaf7] whitespace-nowrap"
            >
              {authUser ? 'Open App' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e3e0d9] bg-white text-[#141414]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile welcome navigation"
            className="mt-3 rounded-2xl border border-[#e5e2dc] bg-white p-2 shadow-lg space-y-1"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="block w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#2b2a28] hover:bg-[#f3f1ec]"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        <div className="mt-10 text-center space-y-4">
          <h1
            className="text-[#121212] leading-[0.98] tracking-[-0.04em]"
            style={{ fontFamily: '"Newsreader", Georgia, serif', fontSize: 'clamp(2.65rem, 11vw, 3.6rem)' }}
          >
            <span className="block font-medium">Make every minute</span>
            <span className="block italic font-normal">move you forward.</span>
          </h1>
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-[#706e69]">
            StudySprint brings your subjects, AI tutor, planner, notes, and tests together — all in one focused space.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 max-w-sm mx-auto">
          <button
            type="button"
            disabled={authLoading}
            onClick={handlePrimaryAuthAction}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#141414] px-6 text-sm font-medium text-[#fbfaf7] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.45)] disabled:opacity-55"
          >
            {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{authLoading ? 'Connecting…' : primaryLabel}</span>
            {!authLoading && <ArrowRight className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleSecondaryHeroAction}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#e3e0d9] bg-white px-6 text-sm font-medium text-[#141414]"
          >
            <span>{secondaryLabel}</span>
          </button>
        </div>

        {/* Framed Portrait + Orbiting Feature Chips */}
        <div className="relative mt-8 mx-auto max-w-sm">
          <div className="overflow-hidden rounded-[28px] border border-[#ebe8e1] bg-[#f3f1ec] aspect-[4/3]">
            <img
              src={welcomePortrait}
              alt="Calm focused student"
              className="h-full w-full object-cover object-[50%_24%] saturate-[0.72]"
            />
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {MOBILE_ORBIT_CHIPS.map((chip) => (
              <div
                key={chip.label}
                className="shrink-0 rounded-2xl border border-[#e5e2dc] bg-white px-3.5 py-2.5 shadow-[0_6px_18px_-12px_rgba(20,20,20,0.22)]"
              >
                <p className="text-xs font-semibold text-[#141414]">{chip.label}</p>
                <p className="text-[11px] text-[#73716c]">{chip.caption}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Stacked Mobile Floating Summary Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-2xl border border-[#e8e5de] bg-white p-4 space-y-1.5 shadow-[0_10px_26px_-18px_rgba(40,35,25,0.28)]">
            <p className="text-xs font-semibold text-[#141414] leading-snug">Turn study into progress.</p>
            <p className="text-[11px] text-[#787773] leading-snug">Plan, understand and revise with calm.</p>
          </div>
          <div className="rounded-2xl border border-[#e8e5de] bg-white p-4 space-y-1.5 shadow-[0_10px_26px_-18px_rgba(40,35,25,0.28)]">
            <p className="text-xs font-semibold text-[#141414] leading-snug">Local-first privacy.</p>
            <p className="text-[11px] text-[#787773] leading-snug">Saved right in your browser.</p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#787773]">
          Built for focused students · Classes 6–12 &amp; beyond.
        </p>
      </section>

      {/* SECTION 01: THE PRODUCT */}
      <section id="product" className="border-t border-[#e8e5de] bg-[#fbfaf7] px-5 py-20 sm:px-10 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7d7b76]">
                01. The Product
              </p>
              <h2
                className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#141414] leading-[1.06]"
                style={{ fontFamily: '"Newsreader", Georgia, serif' }}
              >
                Designed for calm focus,{' '}
                <span className="italic font-normal">honest tracking,</span> and real retention.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm sm:text-base leading-relaxed text-[#6b6964]">
                StudySprint replaces fragmented calendars, note apps, and test sheets with one integrated workspace built around how students actually learn.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                index: '01',
                title: 'Understand Deeply',
                body: 'Work through hard topics with guided step-by-step AI reasoning, a vector drawing notebook, and interactive DSA and science labs.',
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
              <motion.div
                key={pillar.index}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col justify-between rounded-[28px] border border-[#e6e3dc] bg-white p-7 shadow-[0_14px_34px_-26px_rgba(30,26,20,0.25)] transition-colors hover:border-[#cfcac0]"
              >
                <div className="space-y-4">
                  <span className="font-mono text-xs text-[#8a8781]">{pillar.index}</span>
                  <h3
                    className="text-2xl font-medium tracking-[-0.02em] text-[#141414]"
                    style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                  >
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#6b6964]">{pillar.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => enterWorkspace(pillar.section)}
                  className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#141414] hover:opacity-70 self-start transition-opacity"
                >
                  <span>{pillar.actionLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: AI STUDY ASSISTANT */}
      <section id="features" className="border-t border-[#e8e5de] bg-[#f3f1ec] px-5 py-20 sm:px-10 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7d7b76]">
              02. AI Study Assistant
            </p>
            <h2
              className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#141414] leading-[1.06]"
              style={{ fontFamily: '"Newsreader", Georgia, serif' }}
            >
              Understand more. <span className="italic font-normal">Memorize less.</span>
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#6b6964]">
              Get help working through difficult concepts with a learning companion tailored to your class level, syllabus, and preferred explanation style.
            </p>

            <div className="flex flex-wrap gap-2">
              {ASSISTANT_PREVIEWS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setActiveAssistantTab(topic.id)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                    activeAssistantTab === topic.id
                      ? 'border-[#141414] bg-[#141414] text-[#fbfaf7]'
                      : 'border-[#dcd8d0] bg-white text-[#4f4d48] hover:border-[#b9b4aa] hover:text-[#141414]'
                  }`}
                >
                  {topic.subject}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => enterWorkspace('assistant')}
              className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#fbfaf7] transition-all hover:bg-[#2a2a28]"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Launch AI Tutor</span>
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-[28px] border border-[#e5e2dc] bg-white p-6 sm:p-8 shadow-[0_18px_40px_-28px_rgba(30,26,20,0.3)] space-y-6">
              <div className="flex items-center justify-between border-b border-[#ece9e2] pb-4 text-xs">
                <div className="flex items-center gap-2.5 text-[#141414] font-medium">
                  <Bot className="h-4 w-4" />
                  <span>{selectedTopic.title}</span>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8a8781]">
                  Interface Preview
                </span>
              </div>

              <div className="space-y-4">
                <div className="ml-auto max-w-md rounded-2xl bg-[#141414] px-4 py-3 text-xs sm:text-sm text-[#fbfaf7]">
                  {selectedTopic.prompt}
                </div>

                <div className="rounded-2xl border border-[#ece9e2] bg-[#fbfaf7] p-5 space-y-3">
                  <p className="text-xs sm:text-sm font-medium text-[#141414]">
                    {selectedTopic.responseLead}
                  </p>
                  <ol className="space-y-2 text-xs sm:text-sm text-[#5c5a55]">
                    {selectedTopic.steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="font-mono text-[11px] text-[#8a8781] mt-0.5">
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

      {/* SECTION 03: SMART STUDY PLANNER */}
      <section className="border-t border-[#e8e5de] bg-[#fbfaf7] px-5 py-20 sm:px-10 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7d7b76]">
                03. Smart Study Planner
              </p>
              <h2
                className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#141414] leading-[1.06]"
                style={{ fontFamily: '"Newsreader", Georgia, serif' }}
              >
                Turn your goals into <span className="italic font-normal">a calm plan.</span>
              </h2>
              <p className="text-sm sm:text-base text-[#6b6964]">
                Balance subject workloads across the week, track daily sessions, and adjust blocks seamlessly as exam dates approach.
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterWorkspace('planner')}
              className="inline-flex items-center gap-2 rounded-full border border-[#d6d2c9] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#141414] hover:bg-[#141414] hover:text-[#fbfaf7] transition-colors whitespace-nowrap shrink-0"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Open Study Planner</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLANNER_PREVIEW_DAYS.map((col) => (
              <div
                key={col.day}
                className="rounded-[26px] border border-[#e6e3dc] bg-white p-5 space-y-4 shadow-[0_10px_28px_-24px_rgba(30,26,20,0.22)]"
              >
                <div className="flex items-center justify-between border-b border-[#ece9e2] pb-3">
                  <span className="font-mono text-xs font-semibold tracking-[0.18em] text-[#141414]">
                    {col.day}
                  </span>
                  <span className="font-mono text-[11px] text-[#8a8781]">
                    {col.blocks.length} blocks
                  </span>
                </div>
                <div className="space-y-2.5">
                  {col.blocks.map((blk) => (
                    <div
                      key={blk.topic}
                      className={`rounded-2xl border p-3.5 space-y-1.5 ${
                        blk.done
                          ? 'border-[#d6d2c9] bg-[#f3f1ec]'
                          : 'border-[#ebe8e1] bg-[#fbfaf7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#73716c]">
                        <span className="truncate">{blk.subject}</span>
                        <span className="font-mono tabular-nums">{blk.duration}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#141414] truncate">{blk.topic}</p>
                        {blk.done && <Check className="h-3.5 w-3.5 shrink-0 text-[#141414]" />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: PERFORMANCE ANALYTICS */}
      <section id="analytics" className="border-t border-[#e8e5de] bg-[#f3f1ec] px-5 py-20 sm:px-10 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7d7b76]">
                04. Performance Analytics
              </p>
              <h2
                className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#141414] leading-[1.06]"
                style={{ fontFamily: '"Newsreader", Georgia, serif' }}
              >
                See your progress <span className="italic font-normal">take shape.</span>
              </h2>
              <p className="text-sm sm:text-base text-[#6b6964]">
                {hasRealLogs
                  ? 'Live curves rendered directly from your saved StudySprint sessions.'
                  : 'Inspect rolling study volume, subject time distribution, and weekly goal pacing—always computed from recorded sessions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterWorkspace('analytics')}
              className="inline-flex items-center gap-2 rounded-full border border-[#d6d2c9] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#141414] hover:bg-[#141414] hover:text-[#fbfaf7] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Analytics</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-[28px] border border-[#e5e2dc] bg-white p-6 lg:col-span-7 space-y-4 shadow-[0_14px_34px_-26px_rgba(30,26,20,0.22)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sm text-[#141414]">
                  7-Day Study Curve
                </span>
                <span className="font-mono text-[11px] text-[#8a8781]">
                  {hasRealLogs ? 'Your Live Records' : 'Interface Preview'}
                </span>
              </div>
              <PremiumAreaChart
                points={analyticsCurvePoints}
                min={0}
                max={analyticsCurveMax}
                unit="m"
                color="#141414"
                ariaLabel="7-day study trend preview"
              />
            </div>

            <div className="rounded-[28px] border border-[#e5e2dc] bg-white p-6 lg:col-span-5 flex flex-col justify-between gap-6 shadow-[0_14px_34px_-26px_rgba(30,26,20,0.22)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sm text-[#141414]">
                  Subject Time Balance
                </span>
                <span className="font-mono text-[11px] text-[#8a8781]">
                  {hasRealLogs ? 'Live Split' : 'Interface Preview'}
                </span>
              </div>
              <PremiumDonutChart
                slices={analyticsDonutSlices}
                centerLabel={`${formatHoursDecimal(totalAnalyticsMinutes)}h`}
                centerSub={hasRealLogs ? 'Logged' : 'Preview'}
              />
              <div className="flex items-center justify-between border-t border-[#ece9e2] pt-4">
                <div>
                  <p className="text-xs font-semibold text-[#141414]">Weekly Goal Completion</p>
                  <p className="text-[11px] text-[#73716c]">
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
                  colorStart="#141414"
                  colorEnd="#8C8982"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 05: NOTES STUDIO */}
      <section className="border-t border-[#e8e5de] bg-[#fbfaf7] px-5 py-20 sm:px-10 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-6xl grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-[28px] border border-[#e5e2dc] bg-white p-6 sm:p-8 space-y-5 shadow-[0_16px_38px_-26px_rgba(30,26,20,0.25)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece9e2] pb-4">
                <div className="flex items-center gap-2 rounded-full border border-[#e5e2dc] bg-[#fbfaf7] px-3 py-1.5 text-[#3b3a36]">
                  <PenTool className="h-3.5 w-3.5 text-[#141414]" />
                  <Shapes className="h-3.5 w-3.5" />
                  <Eraser className="h-3.5 w-3.5" />
                  <span className="h-3 w-px bg-[#dcd8d0]" />
                  <span className="font-mono text-[11px] text-[#6b6964]">Vector Canvas</span>
                </div>
                <span className="font-mono text-[11px] text-[#8a8781]">Physics · Optics</span>
              </div>

              <div
                className="rounded-2xl border border-[#ece9e2] bg-[#fbfaf7] p-6 space-y-4"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(20,20,20,0.09) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <p
                  className="text-2xl sm:text-3xl italic text-[#141414]"
                  style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                >
                  Wave Optics — Interference &amp; Path Difference
                </p>
                <svg viewBox="0 0 420 130" className="w-full h-32" aria-hidden="true">
                  <line x1="20" y1="65" x2="395" y2="65" stroke="rgba(20,20,20,0.2)" strokeDasharray="4 4" />
                  <line x1="90" y1="20" x2="90" y2="110" stroke="rgba(20,20,20,0.75)" strokeWidth="2" />
                  <path d="M 90 42 L 340 65 L 90 88" fill="none" stroke="#141414" strokeWidth="1.8" />
                  <path d="M 150 55 C 210 22, 270 108, 340 65" fill="none" stroke="#787773" strokeWidth="1.4" strokeDasharray="5 3" />
                  <circle cx="90" cy="42" r="3.5" fill="#141414" />
                  <circle cx="90" cy="88" r="3.5" fill="#141414" />
                  <circle cx="340" cy="65" r="4.5" fill="#141414" />
                </svg>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#6b6964]">
                  <span>Δx = (d · y) / D</span>
                  <span>Constructive maxima: Δx = nλ</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7d7b76]">
              05. Notes Studio
            </p>
            <h2
              className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#141414] leading-[1.06]"
              style={{ fontFamily: '"Newsreader", Georgia, serif' }}
            >
              Your ideas deserve <span className="italic font-normal">a quieter page.</span>
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#6b6964]">
              Combine structured notebooks with an infinite vector drawing canvas—sketch derivations, label diagrams, and organize chapters in one place.
            </p>
            <button
              type="button"
              onClick={() => enterWorkspace('notes')}
              className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#fbfaf7] transition-all hover:bg-[#2a2a28]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Open Notes Studio</span>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 06: REVISION & TEST CENTRE */}
      <section id="tools" className="border-t border-[#e8e5de] bg-[#f3f1ec] px-5 py-20 sm:px-10 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col justify-between rounded-[28px] border border-[#e5e2dc] bg-white p-8 space-y-8 shadow-[0_14px_34px_-26px_rgba(30,26,20,0.22)]">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#7d7b76] font-mono uppercase tracking-[0.18em]">
                  <span>06A. Revision Centre</span>
                  <RefreshCw className="h-4 w-4 text-[#141414]" />
                </div>
                <h3
                  className="text-3xl font-medium tracking-[-0.02em] text-[#141414]"
                  style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                >
                  Make every revision <span className="italic font-normal">count.</span>
                </h3>
                <p className="text-sm leading-relaxed text-[#6b6964]">
                  Schedule spaced-repetition checkpoints automatically so fragile chapters resurface right before you forget them.
                </p>

                <div className="grid grid-cols-5 gap-2 pt-2">
                  {['Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 30'].map((step, idx) => (
                    <div
                      key={step}
                      className={`rounded-2xl border px-2 py-3 text-center ${
                        idx < 3
                          ? 'border-[#141414] bg-[#141414] text-[#fbfaf7]'
                          : 'border-[#e5e2dc] bg-[#fbfaf7] text-[#6b6964]'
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
                className="inline-flex items-center gap-2 self-start rounded-full border border-[#d6d2c9] bg-[#fbfaf7] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#141414] hover:bg-[#141414] hover:text-[#fbfaf7] transition-colors"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Open Revision Centre</span>
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-[28px] border border-[#e5e2dc] bg-white p-8 space-y-8 shadow-[0_14px_34px_-26px_rgba(30,26,20,0.22)]">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#7d7b76] font-mono uppercase tracking-[0.18em]">
                  <span>06B. Test Centre &amp; Marksheets</span>
                  <ClipboardCheck className="h-4 w-4 text-[#141414]" />
                </div>
                <h3
                  className="text-3xl font-medium tracking-[-0.02em] text-[#141414]"
                  style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                >
                  Prepare with <span className="italic font-normal">purpose.</span>
                </h3>
                <p className="text-sm leading-relaxed text-[#6b6964]">
                  Run timed chapter tests and Sunday assessments, capture missed questions in your Mistake Notebook, and generate printable marksheets.
                </p>

                <div className="rounded-2xl border border-[#ece9e2] bg-[#fbfaf7] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#3b3a36]">
                    <span>Question Navigator · Timed Assessment</span>
                    <span className="font-mono text-[#7d7b76]">45:00</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((q) => (
                      <div
                        key={q}
                        className={`rounded-lg py-1.5 text-center font-mono text-[11px] ${
                          q <= 4
                            ? 'bg-[#141414] text-[#fbfaf7] font-semibold'
                            : 'border border-[#dcd8d0] bg-white text-[#6b6964]'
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
                className="inline-flex items-center gap-2 self-start rounded-full border border-[#d6d2c9] bg-[#fbfaf7] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#141414] hover:bg-[#141414] hover:text-[#fbfaf7] transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Open Test Centre</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 07: FINAL CTA */}
      <section
        id="about"
        className="relative overflow-hidden border-t border-[#e8e5de] bg-[#fbfaf7] px-5 py-24 sm:px-10 sm:py-28 lg:px-14"
      >
        <svg
          viewBox="0 0 1440 480"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
          aria-hidden="true"
        >
          <path
            d="M-40 360 C 240 200, 480 420, 760 220 C 1020 40, 1240 280, 1480 120"
            fill="none"
            stroke="#dcd8d0"
            strokeWidth="1.2"
          />
          <path
            d="M-40 160 C 260 320, 560 80, 860 260 C 1100 400, 1300 140, 1480 240"
            fill="none"
            stroke="#e5e2dc"
            strokeWidth="1"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-4xl text-center space-y-7">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#73716c]">
            <Compass className="h-3.5 w-3.5 text-[#141414]" />
            <span>Local-First Privacy · English, हिन्दी &amp; Hinglish · Guest Mode Ready</span>
          </div>

          <h2
            className="text-4xl sm:text-6xl font-medium tracking-[-0.035em] text-[#141414] leading-[1.0]"
            style={{ fontFamily: '"Newsreader", Georgia, serif' }}
          >
            Your next breakthrough
            <br />
            <span className="italic font-normal">starts with focus.</span>
          </h2>

          <p className="mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-[#6b6964]">
            Build steadier habits, understand your strengths, and make every study session count with StudySprint. Your study records stay safely saved in your browser without mandatory sign-up.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={authLoading}
              onClick={handlePrimaryAuthAction}
              className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-7 py-3.5 text-sm font-medium text-[#fbfaf7] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.45)] transition-all hover:bg-[#2a2a28] hover:-translate-y-0.5 disabled:opacity-55"
            >
              {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{authLoading ? 'Connecting…' : primaryLabel}</span>
              {!authLoading && <ArrowRight className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleSecondaryHeroAction}
              className="inline-flex items-center gap-2 rounded-full border border-[#dcd8d0] bg-white px-7 py-3.5 text-sm font-medium text-[#141414] transition-all hover:bg-[#f3f1ec]"
            >
              <span>{secondaryLabel}</span>
            </button>
          </div>
        </div>
      </section>

      {/* MINIMAL WARM PORCELAIN FOOTER */}
      <footer className="border-t border-[#e8e5de] bg-[#fbfaf7] px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between text-xs text-[#73716c]">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-[#141414]">StudySprint</span>
            <span aria-hidden="true">·</span>
            <span>© 2026 StudySprint</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => scrollToSection('product')}
              className="hover:text-[#141414] transition-colors"
            >
              Product
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[#141414] transition-colors"
            >
              AI Tutor
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('analytics')}
              className="hover:text-[#141414] transition-colors"
            >
              Analytics
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tools')}
              className="hover:text-[#141414] transition-colors"
            >
              Tools
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('privacy')}
              className="hover:text-[#141414] transition-colors"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('terms')}
              className="hover:text-[#141414] transition-colors"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/45 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-[28px] border border-[#e5e2dc] bg-[#fbfaf7] p-6 sm:p-8 space-y-4 text-[#3b3a36] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e5e2dc] pb-3">
              <div className="flex items-center gap-2 text-[#141414]">
                <ShieldCheck className="h-4 w-4" />
                <h3
                  className="text-xl font-medium"
                  style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                >
                  {legalDialog === 'privacy' ? 'StudySprint Privacy' : 'StudySprint Terms of Use'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#73716c] hover:bg-[#ebe8e1] hover:text-[#141414]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {legalDialog === 'privacy' ? (
              <p className="text-xs sm:text-sm leading-relaxed text-[#5c5a55]">
                Your study logs, notebooks, timetables, revisions, and test results are stored locally in your browser via IndexedDB and localStorage. Guest Mode requires no account. Optional Google sign-in isolates workspace storage per user profile, and AI Study Assistant prompts are processed securely through the StudySprint backend proxy without exposing API keys in client code.
              </p>
            ) : (
              <p className="text-xs sm:text-sm leading-relaxed text-[#5c5a55]">
                StudySprint is designed as an academic productivity and self-study platform. All exported JSON backups, CSV files, and marksheets are generated locally from your recorded sessions. Please export periodic JSON backups from Settings before clearing browser storage.
              </p>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                className="rounded-full bg-[#141414] px-5 py-2 text-xs font-semibold text-[#fbfaf7] hover:bg-[#2a2a28]"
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
