import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Bot, Check, Loader2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AIOnboardingAnalysis, ThemeMode } from '../types/studysprint';
import { analyzeOnboardingWithAI } from '../services/aiClient';
import { addDays, getTodayStr } from '../utils/date';

const SUBJECT_PRESETS = [
  { name: 'Mathematics', color: '#6366f1' },
  { name: 'Physics', color: '#06b6d4' },
  { name: 'Chemistry', color: '#10b981' },
  { name: 'Biology', color: '#22c55e' },
  { name: 'Computer Science', color: '#8b5cf6' },
  { name: 'English', color: '#f59e0b' },
  { name: 'Social Science', color: '#ec4899' },
  { name: 'Economics', color: '#14b8a6' },
];

export const OnboardingModal: React.FC = () => {
  const {
    onboardingOpen,
    setOnboardingOpen,
    profile,
    updateProfile,
    subjects,
    addSubject,
    updateSubject,
    addPlannerTask,
    aiStatus,
    theme,
    setTheme,
    pushToast,
  } = useStudy();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(profile.name === 'Student' ? '' : profile.name);
  const [studentClass, setStudentClass] = useState<'9' | '10' | '11' | '12'>(profile.studentClass);
  const [board, setBoard] = useState(profile.board);
  const [school, setSchool] = useState(profile.school);
  const [selectedSubjectNames, setSelectedSubjectNames] = useState<string[]>(
    subjects.map((s) => s.name)
  );
  const [academicGoals, setAcademicGoals] = useState(profile.academicGoals);
  const [targetExaminations, setTargetExaminations] = useState(profile.targetExaminations);
  const [careerAspirations, setCareerAspirations] = useState(profile.careerAspirations);
  const [strongSubjects, setStrongSubjects] = useState<string[]>(profile.strongSubjects);
  const [weakSubjects, setWeakSubjects] = useState<string[]>(profile.weakSubjects);
  const [currentPerformance, setCurrentPerformance] = useState(profile.currentPerformance);
  const [dailyAvailableHours, setDailyAvailableHours] = useState(String(profile.dailyAvailableHours));
  const [preferredStudyTimings, setPreferredStudyTimings] = useState(profile.preferredStudyTimings);
  const [upcomingExamsNote, setUpcomingExamsNote] = useState(profile.upcomingExamsNote);
  const [studyPreferences, setStudyPreferences] = useState(profile.studyPreferences);
  const [personalChallenges, setPersonalChallenges] = useState(profile.personalChallenges);
  const [language, setLanguage] = useState<'English' | 'Hindi'>(profile.language);
  const [selectedTheme, setSelectedTheme] = useState<ThemeMode>(theme);

  const [stepError, setStepError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiProposal, setAiProposal] = useState<AIOnboardingAnalysis | null>(null);

  if (!onboardingOpen) return null;

  const totalSteps = 5;

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleSkip = () => {
    updateProfile({ onboardingCompleted: true });
    setOnboardingOpen(false);
  };

  const runAIAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const analysis = await analyzeOnboardingWithAI({
        profileData: {
          name: name.trim() || 'Student',
          class: studentClass,
          board,
          academicGoals,
          targetExaminations,
          careerAspirations,
          strongSubjects,
          weakSubjects,
          currentPerformance,
          dailyAvailableHours: Number(dailyAvailableHours) || 2.5,
          preferredStudyTimings,
          upcomingExamsNote,
          studyPreferences,
          personalChallenges,
        },
        subjects: selectedSubjectNames,
        model: profile.aiModel,
      });
      setAiProposal(analysis);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'AI goal analysis failed. You can still save your profile manually.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const saveAndClose = (applyAIPlan: boolean) => {
    const ensuredSubjects = [...subjects];
    selectedSubjectNames.forEach((sName) => {
      if (!ensuredSubjects.some((s) => s.name.toLowerCase() === sName.toLowerCase())) {
        const preset = SUBJECT_PRESETS.find((p) => p.name === sName);
        const created = addSubject({
          name: sName,
          color: preset?.color || '#6366f1',
          priority: 'medium',
          topics: [],
        });
        ensuredSubjects.push(created);
      }
    });

    const dailyHrs = Math.max(0.5, Math.min(16, Number(dailyAvailableHours) || 2.5));
    let weeklyHrs = Math.round(dailyHrs * 7);

    if (applyAIPlan && aiProposal) {
      if (aiProposal.recommendedWeeklyHours > 0) {
        weeklyHrs = Math.round(aiProposal.recommendedWeeklyHours);
      }
      aiProposal.subjectPriorities.forEach((sp) => {
        const matched = ensuredSubjects.find(
          (s) => s.name.toLowerCase() === sp.subjectName.toLowerCase()
        );
        if (matched && (sp.priority === 'high' || sp.priority === 'medium' || sp.priority === 'low')) {
          updateSubject(matched.id, { priority: sp.priority });
        }
      });

      const today = getTodayStr();
      aiProposal.starterPlan.forEach((task) => {
        const matched = ensuredSubjects.find(
          (s) => s.name.toLowerCase() === task.subjectName.toLowerCase()
        );
        addPlannerTask({
          title: task.title,
          subjectId: matched?.id || ensuredSubjects[0]?.id || '',
          topic: task.topic,
          dueDate: addDays(today, Math.max(0, Math.min(14, Math.round(task.dayOffset || 0)))),
          priority:
            task.priority === 'high' || task.priority === 'medium' || task.priority === 'low'
              ? task.priority
              : 'medium',
          plannedMinutes: Math.max(15, Math.min(240, Math.round(task.recommendedMinutes || 45))),
          learningObjective: task.learningObjective,
          revisionRequirement: task.revisionRequirement,
          aiGenerated: true,
        });
      });
      pushToast('success', `Applied AI goal strategy & ${aiProposal.starterPlan.length} starter tasks`);
    }

    setTheme(selectedTheme);
    updateProfile({
      name: name.trim() || 'Student',
      studentClass,
      board: board.trim() || 'CBSE',
      school: school.trim(),
      academicGoals: academicGoals.trim(),
      targetExaminations: targetExaminations.trim(),
      careerAspirations: careerAspirations.trim(),
      strongSubjects,
      weakSubjects,
      currentPerformance: currentPerformance.trim(),
      dailyAvailableHours: dailyHrs,
      preferredStudyTimings: preferredStudyTimings.trim(),
      upcomingExamsNote: upcomingExamsNote.trim(),
      studyPreferences: studyPreferences.trim(),
      personalChallenges: personalChallenges.trim(),
      weeklyGoalHours: weeklyHrs,
      language,
      aiProfileAnalysis: applyAIPlan && aiProposal ? aiProposal : undefined,
      onboardingCompleted: true,
    });
    setOnboardingOpen(false);
  };

  const handleNext = () => {
    setStepError(null);
    if (step === 0 && !name.trim()) {
      setStepError('Please enter your name or click Skip.');
      return;
    }
    if (step === 1 && selectedSubjectNames.length === 0) {
      setStepError('Select at least one subject.');
      return;
    }
    if (step === 3) {
      const d = Number(dailyAvailableHours);
      if (!Number.isFinite(d) || d <= 0 || d > 16) {
        setStepError('Enter realistic daily available study hours (0.5 to 16).');
        return;
      }
      setStep(4);
      if (profile.aiEnabled && aiStatus.configured && !aiProposal) {
        runAIAnalysis();
      }
      return;
    }
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="ss-card ss-enter w-full max-w-2xl rounded-2xl p-6 sm:p-7 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--accent-secondary)]">
              StudySprint AI Onboarding · Step {step + 1} of {totalSteps}
            </p>
            <h2 id="onboarding-title" className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
              Build your intelligent academic profile
            </h2>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <span>Skip</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>

        {stepError && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500">
            {stepError}
          </div>
        )}

        <div className="mt-5 space-y-4 max-h-[58vh] overflow-y-auto pr-1">
          {/* STEP 0: Identity */}
          {step === 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Student Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name or nickname"
                  className="ss-input w-full rounded-lg px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Current Class
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['9', '10', '11', '12'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setStudentClass(cls)}
                      className={`rounded-lg border py-2 font-mono text-sm font-semibold ${
                        studentClass === cls
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Education Board
                </label>
                <select
                  value={board}
                  onChange={(e) => setBoard(e.target.value)}
                  className="ss-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  <option value="CBSE">CBSE</option>
                  <option value="ICSE / ISC">ICSE / ISC</option>
                  <option value="State Board">State Board</option>
                  <option value="IB">IB</option>
                  <option value="Cambridge / IGCSE">Cambridge / IGCSE</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  School Name (Optional)
                </label>
                <input
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="Optional"
                  className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Preferred Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'English' | 'Hindi')}
                  className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 1: Subjects, Strong & Weak */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                  School Subjects
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SUBJECT_PRESETS.map((sub) => {
                    const selected = selectedSubjectNames.includes(sub.name);
                    return (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => toggleItem(selectedSubjectNames, setSelectedSubjectNames, sub.name)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <span className="truncate">{sub.name}</span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Strong Subjects (Optional)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSubjectNames.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleItem(strongSubjects, setStrongSubjects, s)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                          strongSubjects.includes(s)
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Weak Subjects (Optional)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSubjectNames.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleItem(weakSubjects, setWeakSubjects, s)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                          weakSubjects.includes(s)
                            ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Free-Text Goals & Aspirations */}
          {step === 2 && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Academic Goals (Free-text — AI will interpret your exact goal)
                </label>
                <textarea
                  rows={2}
                  value={academicGoals}
                  onChange={(e) => setAcademicGoals(e.target.value)}
                  placeholder="e.g., I want to get into IIT, or I want to score above 95% in Class 10 boards"
                  className="ss-input w-full rounded-lg p-3 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Target Examinations (Optional)
                  </label>
                  <input
                    type="text"
                    value={targetExaminations}
                    onChange={(e) => setTargetExaminations(e.target.value)}
                    placeholder="e.g., JEE Main, NEET, CBSE Boards"
                    className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Career Aspirations (Optional)
                  </label>
                  <input
                    type="text"
                    value={careerAspirations}
                    onChange={(e) => setCareerAspirations(e.target.value)}
                    placeholder="e.g., Computer Engineering, Medicine"
                    className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Current Academic Performance (Optional)
                </label>
                <input
                  type="text"
                  value={currentPerformance}
                  onChange={(e) => setCurrentPerformance(e.target.value)}
                  placeholder="e.g., ~84% in mid-terms, struggling slightly with calculus"
                  className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>
          )}

          {/* STEP 3: Schedule, Challenges & Theme */}
          {step === 3 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Available Daily Study Time (Hours)
                  </label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={16}
                    value={dailyAvailableHours}
                    onChange={(e) => setDailyAvailableHours(e.target.value)}
                    className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Preferred Study Timings
                  </label>
                  <input
                    type="text"
                    value={preferredStudyTimings}
                    onChange={(e) => setPreferredStudyTimings(e.target.value)}
                    placeholder="e.g., 6–8 AM & 6–8 PM"
                    className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Upcoming Examinations (Optional)
                </label>
                <input
                  type="text"
                  value={upcomingExamsNote}
                  onChange={(e) => setUpcomingExamsNote(e.target.value)}
                  placeholder="e.g., Physics Unit Test in 10 days"
                  className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Learning Preferences (Optional)
                  </label>
                  <input
                    type="text"
                    value={studyPreferences}
                    onChange={(e) => setStudyPreferences(e.target.value)}
                    className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Personal Challenges (Optional)
                  </label>
                  <input
                    type="text"
                    value={personalChallenges}
                    onChange={(e) => setPersonalChallenges(e.target.value)}
                    placeholder="e.g., Staying consistent after school"
                    className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(['dark', 'amoled', 'light'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setSelectedTheme(t);
                      setTheme(t);
                    }}
                    className={`rounded-xl border p-2.5 text-left text-xs ${
                      selectedTheme === t
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span className="font-semibold capitalize text-[var(--text-primary)]">{t} Theme</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: AI Strategy Review & Student Approval */}
          {step === 4 && (
            <div className="space-y-4">
              {aiLoading ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-10 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-primary)]" />
                  <p className="mt-3 text-xs font-semibold text-[var(--text-primary)]">
                    Analyzing your academic goals & available study time with Gemini AI...
                  </p>
                </div>
              ) : aiError ? (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-amber-500">
                    <AlertCircle className="h-4 w-4" />
                    <span>AI Strategy Unavailable</span>
                  </div>
                  <p className="text-[var(--text-secondary)]">{aiError}</p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={runAIAnalysis}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      Retry AI Analysis
                    </button>
                  </div>
                </div>
              ) : aiProposal ? (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] p-3.5">
                    <p className="flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                      <Bot className="h-4 w-4" />
                      <span>AI Goal Interpretation</span>
                    </p>
                    <p className="mt-1 text-[var(--text-primary)]">{aiProposal.interpretedGoal}</p>
                    <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                      Recommended Weekly Goal: <strong>{aiProposal.recommendedWeeklyHours} hrs/week</strong> ·{' '}
                      {aiProposal.reasoning}
                    </p>
                    {aiProposal.missingInformation && (
                      <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                        Missing info noted: {aiProposal.missingInformation}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-[var(--text-primary)]">
                      Proposed Subject Priorities
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {aiProposal.subjectPriorities.map((sp, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2.5"
                        >
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span>{sp.subjectName}</span>
                            <span className="uppercase text-[10px] text-[var(--accent-secondary)]">
                              {sp.priority} · {sp.recommendedWeeklyMinutes}m/wk
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--text-muted)]">{sp.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-[var(--text-primary)]">
                      Proposed Starter Tasks ({aiProposal.starterPlan.length})
                    </p>
                    {aiProposal.starterPlan.slice(0, 4).map((t, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2"
                      >
                        <p className="font-medium text-[var(--text-primary)]">
                          {t.title} ({t.subjectName} · {t.recommendedMinutes}m)
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">{t.learningObjective}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
                  AI personalization is paused or unconfigured. You can save your profile directly and enable AI anytime in Settings.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              setStepError(null);
              setStep((s) => Math.max(0, s - 1));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white"
            >
              <span>{step === 3 ? 'Analyze with AI & Review' : 'Next'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {aiProposal && (
                <button
                  type="button"
                  onClick={() => saveAndClose(false)}
                  className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Save Profile Without AI Plan
                </button>
              )}
              <button
                type="button"
                onClick={() => saveAndClose(Boolean(aiProposal))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{aiProposal ? 'Accept AI Plan & Start' : 'Save Profile & Start'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
