import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Award,
  BarChart3,
  Bot,
  Check,
  Clock,
  Flame,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  AIOnboardingAnalysis,
  AvatarConfig,
  ExplanationStyle,
  LearningFormatPreference,
  SubjectPriority,
} from '../types/studysprint';
import { analyzeOnboardingWithAI } from '../services/aiClient';
import { addDays, formatMinutes, getTodayStr } from '../utils/date';
import { DEFAULT_AVATAR_CONFIG } from '../utils/storage';
import { AvatarCreator, StudentAvatar } from '../components/AvatarCreator';

const COLOR_PRESETS = [
  '#6366f1',
  '#06b6d4',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#ec4899',
  '#14b8a6',
  '#ef4444',
];

const EXPLANATION_OPTIONS: { id: ExplanationStyle; label: string }[] = [
  { id: 'step_by_step', label: 'Step-by-step' },
  { id: 'conceptual_first', label: 'Concept-first' },
  { id: 'example_driven', label: 'Example-driven' },
  { id: 'exam_oriented', label: 'Exam-oriented' },
  { id: 'socratic', label: 'Guided prompts' },
];

const FORMAT_OPTIONS: { id: LearningFormatPreference; label: string }[] = [
  { id: 'examples', label: 'Examples' },
  { id: 'diagrams', label: 'Diagrams' },
  { id: 'step-by-step', label: 'Step-by-step' },
  { id: 'short-notes', label: 'Short notes' },
];

export const ProfilePage: React.FC = () => {
  const {
    authUser,
    guestId,
    firebaseAuthAvailable,
    signInGoogle,
    logoutAccount,
    profile,
    updateProfile,
    subjects,
    subjectStats,
    studyLogs,
    exams,
    studyStreak,
    badges,
    addSubject,
    updateSubject,
    deleteSubject,
    addPlannerTask,
    weakestSubjects,
    setOnboardingOpen,
    aiStatus,
    pushToast,
  } = useStudy();

  // Avatar Studio inline toggle
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>({
    ...DEFAULT_AVATAR_CONFIG,
    ...(profile.avatarConfig || {}),
  });

  // Personal & Academic Identity Form states
  const [name, setName] = useState(profile.name);
  const [preferredName, setPreferredName] = useState(profile.preferredName || '');
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [studentClass, setStudentClass] = useState(profile.studentClass);
  const [board, setBoard] = useState(profile.board);
  const [school, setSchool] = useState(profile.school);
  const [academicSession, setAcademicSession] = useState(profile.academicSession || '2026–27');
  const [language, setLanguage] = useState<'English' | 'Hindi' | 'Hinglish'>(profile.language);

  // Subject Personalization
  const [favouriteSubject, setFavouriteSubject] = useState(profile.favouriteSubject || '');
  const [mostDifficultSubject, setMostDifficultSubject] = useState(profile.mostDifficultSubject || '');
  const [subjectToImprove, setSubjectToImprove] = useState(profile.subjectToImprove || '');
  const [strongTopics, setStrongTopics] = useState<string[]>(profile.strongTopics || []);
  const [strongTopicInput, setStrongTopicInput] = useState('');
  const [strugglingTopics, setStrugglingTopics] = useState<string[]>(profile.strugglingTopics || []);
  const [strugglingTopicInput, setStrugglingTopicInput] = useState('');
  const [strongSubjects, setStrongSubjects] = useState<string[]>(profile.strongSubjects);
  const [weakSubjects, setWeakSubjects] = useState<string[]>(profile.weakSubjects);

  // Learning Personalization
  const [academicGoals, setAcademicGoals] = useState(profile.academicGoals);
  const [targetExaminations, setTargetExaminations] = useState(profile.targetExaminations);
  const [careerAspirations, setCareerAspirations] = useState(profile.careerAspirations);
  const [currentPerformance, setCurrentPerformance] = useState(profile.currentPerformance);
  const [dailyAvailableHours, setDailyAvailableHours] = useState(String(profile.dailyAvailableHours));
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(String(profile.weeklyGoalHours));
  const [preferredStudyTimings, setPreferredStudyTimings] = useState(profile.preferredStudyTimings);
  const [schoolTimings, setSchoolTimings] = useState(profile.schoolTimings || '');
  const [tuitionTimings, setTuitionTimings] = useState(profile.tuitionTimings || '');
  const [sleepTimings, setSleepTimings] = useState(profile.sleepTimings || '');
  const [difficultChapters, setDifficultChapters] = useState(profile.difficultChapters || '');
  const [upcomingExamsNote, setUpcomingExamsNote] = useState(profile.upcomingExamsNote);
  const [preferredExplanationStyle, setPreferredExplanationStyle] = useState<ExplanationStyle>(
    profile.preferredExplanationStyle || 'step_by_step'
  );
  const [learningFormats, setLearningFormats] = useState<LearningFormatPreference[]>(
    profile.learningFormats || ['examples', 'step-by-step']
  );
  const [studyPreferences, setStudyPreferences] = useState(profile.studyPreferences);
  const [personalChallenges, setPersonalChallenges] = useState(profile.personalChallenges);

  // AI Strategy re-analysis state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pendingAIProposal, setPendingAIProposal] = useState<AIOnboardingAnalysis | null>(null);

  // New subject manager state
  const [newSubName, setNewSubName] = useState('');
  const [newSubColor, setNewSubColor] = useState(COLOR_PRESETS[0]);
  const [newSubPriority, setNewSubPriority] = useState<SubjectPriority>('medium');
  const [newSubTopics, setNewSubTopics] = useState('');
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);

  // Real Computed Student Stats (zero fake numbers)
  const totalStudyMinutes = useMemo(
    () => studyLogs.reduce((sum, entry) => sum + entry.minutes, 0),
    [studyLogs]
  );

  const testPerformance = useMemo(() => {
    const allAttempts = exams.flatMap((e) => e.attempts);
    if (allAttempts.length === 0) return { attempts: 0, averagePercent: null as number | null };
    const totalAwarded = allAttempts.reduce((acc, a) => acc + a.totalMarksAwarded, 0);
    const totalMax = allAttempts.reduce((acc, a) => acc + a.maxMarks, 0);
    return {
      attempts: allAttempts.length,
      averagePercent: totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : 0,
    };
  }, [exams]);

  const unlockedBadgesCount = useMemo(
    () => badges.filter((b) => b.unlocked).length,
    [badges]
  );

  const toggleItem = <T extends string>(list: T[], setter: (v: T[]) => void, item: T) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const addTopicChip = (
    raw: string,
    list: string[],
    setter: (v: string[]) => void,
    clear: () => void
  ) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (!list.some((x) => x.toLowerCase() === cleaned.toLowerCase())) {
      setter([...list, cleaned]);
    }
    clear();
  };

  const handleSaveAvatar = () => {
    updateProfile({
      avatarConfig,
      avatarId: avatarConfig.avatarTheme || profile.avatarId,
      preferredName: preferredName.trim(),
    });
    setAvatarStudioOpen(false);
    pushToast('success', 'Custom student avatar saved');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const daily = Math.max(0.5, Math.min(16, Number(dailyAvailableHours) || 2.5));
    const weekly = Math.max(1, Math.min(100, Number(weeklyGoalHours) || 14));
    const parsedAge = age.trim() ? Number(age) : undefined;
    updateProfile({
      name: name.trim() || 'Student',
      preferredName: preferredName.trim(),
      age: parsedAge && Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 25 ? Math.round(parsedAge) : undefined,
      studentClass,
      board: board.trim() || 'CBSE',
      school: school.trim(),
      schoolName: school.trim() || profile.schoolName,
      academicSession: academicSession.trim() || '2026–27',
      avatarConfig,
      avatarId: avatarConfig.avatarTheme || profile.avatarId,
      language,
      favouriteSubject: favouriteSubject.trim(),
      mostDifficultSubject: mostDifficultSubject.trim(),
      subjectToImprove: subjectToImprove.trim(),
      strongTopics,
      strugglingTopics,
      academicGoals: academicGoals.trim(),
      targetExaminations: targetExaminations.trim(),
      careerAspirations: careerAspirations.trim(),
      currentPerformance: currentPerformance.trim(),
      dailyAvailableHours: daily,
      weeklyGoalHours: weekly,
      preferredStudyTimings: preferredStudyTimings.trim(),
      schoolTimings: schoolTimings.trim(),
      tuitionTimings: tuitionTimings.trim(),
      sleepTimings: sleepTimings.trim(),
      difficultChapters: difficultChapters.trim(),
      upcomingExamsNote: upcomingExamsNote.trim(),
      preferredExplanationStyle,
      learningFormats,
      studyPreferences: studyPreferences.trim(),
      personalChallenges: personalChallenges.trim(),
      strongSubjects,
      weakSubjects,
    });
    pushToast('success', 'Student identity & academic profile updated');
  };

  const handleReanalyzeWithAI = async () => {
    if (!profile.aiEnabled) {
      setAiError('AI assistance is disabled in Settings.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const analysis = await analyzeOnboardingWithAI({
        profileData: {
          name: name.trim() || 'Student',
          preferredName: preferredName.trim() || name.trim() || 'Student',
          age: age.trim() ? Number(age) : undefined,
          class: studentClass,
          board,
          academicYear: academicSession,
          academicGoals,
          targetExaminations,
          careerAspirations,
          favouriteSubject,
          mostDifficultSubject,
          subjectToImprove,
          strongTopics,
          strugglingTopics,
          strongSubjects,
          weakSubjects,
          currentPerformance,
          dailyAvailableHours: Number(dailyAvailableHours) || 2.5,
          preferredStudyTimings,
          upcomingExamsNote,
          preferredExplanationStyle,
          preferredLanguage: language,
          learningFormats,
          studyPreferences,
          personalChallenges,
        },
        subjects: subjects.filter((s) => !s.archived).map((s) => s.name),
        model: profile.aiModel,
      });
      setPendingAIProposal(analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI profile analysis failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const applyAIProposal = () => {
    if (!pendingAIProposal) return;
    if (pendingAIProposal.recommendedWeeklyHours > 0) {
      const hrs = Math.round(pendingAIProposal.recommendedWeeklyHours);
      setWeeklyGoalHours(String(hrs));
      updateProfile({ weeklyGoalHours: hrs, aiProfileAnalysis: pendingAIProposal });
    } else {
      updateProfile({ aiProfileAnalysis: pendingAIProposal });
    }
    pendingAIProposal.subjectPriorities.forEach((sp) => {
      const matched = subjects.find((s) => s.name.toLowerCase() === sp.subjectName.toLowerCase());
      if (matched && (sp.priority === 'high' || sp.priority === 'medium' || sp.priority === 'low')) {
        updateSubject(matched.id, { priority: sp.priority });
      }
    });
    const today = getTodayStr();
    pendingAIProposal.starterPlan.forEach((t) => {
      const matched = subjects.find((s) => s.name.toLowerCase() === t.subjectName.toLowerCase());
      addPlannerTask({
        title: t.title,
        subjectId: matched?.id || subjects[0]?.id || '',
        topic: t.topic,
        dueDate: addDays(today, Math.max(0, Math.min(14, Math.round(t.dayOffset || 0)))),
        priority:
          t.priority === 'high' || t.priority === 'medium' || t.priority === 'low' ? t.priority : 'medium',
        plannedMinutes: Math.max(15, Math.min(240, Math.round(t.recommendedMinutes || 45))),
        learningObjective: t.learningObjective,
        revisionRequirement: t.revisionRequirement,
        aiGenerated: true,
      });
    });
    setPendingAIProposal(null);
    pushToast('success', 'Applied AI strategy to priorities, weekly goal, and planner');
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSubName.trim();
    if (!cleaned) return;
    if (subjects.some((s) => s.name.toLowerCase() === cleaned.toLowerCase())) {
      pushToast('error', 'A subject with that name already exists.');
      return;
    }
    addSubject({
      name: cleaned,
      color: newSubColor,
      priority: newSubPriority,
      topics: newSubTopics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setNewSubName('');
    setNewSubTopics('');
    pushToast('success', `Subject "${cleaned}" added`);
  };

  const handleAddTopicToSubject = (subId: string) => {
    const raw = (topicInputs[subId] || '').trim();
    if (!raw) return;
    const sub = subjects.find((s) => s.id === subId);
    if (!sub) return;
    if (sub.topics.some((t) => t.toLowerCase() === raw.toLowerCase())) return;
    updateSubject(subId, { topics: [...sub.topics, raw] });
    setTopicInputs((p) => ({ ...p, [subId]: '' }));
  };

  const displayedStrategy = pendingAIProposal || profile.aiProfileAnalysis;
  const shownName = preferredName.trim() || name.trim() || 'Student';

  return (
    <div className="space-y-6 ss-enter">
      {/* Guest / Optional Account Status Strip */}
      <section className="ss-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border border-[var(--border-hairline)]">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[var(--accent-primary)]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--accent-primary)]">
              {authUser ? 'Google Signed In' : 'Guest Mode'}
            </span>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {authUser
                ? authUser.email || authUser.displayName
                : `Local Student Session · ${guestId}`}
            </p>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            {authUser
              ? 'Your account workspace is isolated under your Google user ID on this browser.'
              : 'No login required — your profile, avatar, and study records persist locally in browser storage.'}
          </p>
        </div>
        {authUser ? (
          <button
            type="button"
            onClick={logoutAccount}
            className="ss-btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold text-[#FF647C]"
          >
            Sign Out to Guest Mode
          </button>
        ) : (
          firebaseAuthAvailable && (
            <button
              type="button"
              onClick={signInGoogle}
              className="ss-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              Sign in with Google (Optional)
            </button>
          )
        )}
      </section>

      {/* Identity Hero Card */}
      <section className="ss-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <StudentAvatar config={avatarConfig} name={shownName} size={76} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {profile.name || 'Student'}
                </h2>
                {profile.preferredName && profile.preferredName !== profile.name && (
                  <span className="text-xs font-medium text-[var(--accent-primary)]">
                    · Call me {profile.preferredName}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Class {profile.studentClass} · {profile.board} · {profile.academicSession || '2026–27'}
                {profile.age ? ` · Age ${profile.age}` : ''}
                {profile.school ? ` · ${profile.school}` : ''}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-2xl">
                {profile.academicGoals || 'Build steady daily study momentum.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAvatarStudioOpen((v) => !v)}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Palette className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{avatarStudioOpen ? 'Hide Avatar Studio' : 'Customize Avatar'}</span>
            </button>
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#37D99A]" />
              <span>Quick Guided Setup</span>
            </button>
            <button
              type="button"
              onClick={handleReanalyzeWithAI}
              disabled={aiLoading || !profile.aiEnabled || !aiStatus.configured}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
              <span>Refresh AI Strategy</span>
            </button>
          </div>
        </div>

        {/* Real Student Statistics Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-[var(--border-hairline)] pt-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Total Study Time</span>
              <Clock className="h-4 w-4 text-[#42C8FF]" />
            </div>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
              {formatMinutes(totalStudyMinutes)}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">{studyLogs.length} logged session(s)</p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Test Performance</span>
              <BarChart3 className="h-4 w-4 text-[#37D99A]" />
            </div>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
              {testPerformance.averagePercent !== null ? `${testPerformance.averagePercent}%` : 'No tests yet'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {testPerformance.attempts} exam attempt(s)
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Study Streak</span>
              <Flame className="h-4 w-4 text-[#EC4899]" />
            </div>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
              {studyStreak} day{studyStreak === 1 ? '' : 's'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">Consecutive active days</p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Achievements</span>
              <Award className="h-4 w-4 text-[#F5B95C]" />
            </div>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
              {unlockedBadgesCount} / {badges.length}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">Milestones earned</p>
          </div>
        </div>
      </section>

      {/* Expandable Inline Avatar Creator Studio */}
      {avatarStudioOpen && (
        <section className="ss-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Custom Avatar Studio
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Design your character style, hair, expression, outfit, accessories, theme, and frame shape
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAvatarStudioOpen(false)}
              aria-label="Close avatar studio"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <AvatarCreator
            value={avatarConfig}
            displayName={preferredName || name}
            onChangeDisplayName={setPreferredName}
            onChange={setAvatarConfig}
            onSave={handleSaveAvatar}
          />
        </section>
      )}

      {/* AI Strategy & Pending Proposal Review */}
      {(aiError || displayedStrategy) && (
        <section className="ss-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#172033]">
                <Bot className="h-4 w-4 text-[#6366F1]" />
                <span>
                  {pendingAIProposal ? 'Proposed AI Strategy Update (Review Required)' : 'Active AI Academic Strategy'}
                </span>
              </h3>
              <p className="text-xs text-[#64748B]">
                Grounded strictly in your saved student profile, subject priorities, and availability
              </p>
            </div>
            {pendingAIProposal && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAIProposal(null)}
                  className="ss-btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  Discard Proposal
                </button>
                <button
                  type="button"
                  onClick={applyAIProposal}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Accept &amp; Apply Plan</span>
                </button>
              </div>
            )}
          </div>

          {aiError && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#B45309]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {displayedStrategy && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-4 space-y-2">
                <p className="font-semibold text-[#172033]">Interpreted Goal</p>
                <p className="text-[#475569]">{displayedStrategy.interpretedGoal}</p>
                <p className="text-[11px] text-[#64748B]">
                  Recommended weekly target: <strong>{displayedStrategy.recommendedWeeklyHours}h</strong> ·{' '}
                  {displayedStrategy.reasoning}
                </p>
                {displayedStrategy.missingInformation && (
                  <p className="text-[11px] text-[#B45309]">
                    Missing context: {displayedStrategy.missingInformation}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-4 space-y-2">
                <p className="font-semibold text-[#172033]">Priority Allocation &amp; Next Steps</p>
                <div className="space-y-1.5">
                  {displayedStrategy.subjectPriorities.slice(0, 4).map((sp, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#172033]">{sp.subjectName}</span>
                      <span className="font-mono text-[#6366F1] uppercase">
                        {sp.priority} · {sp.recommendedWeeklyMinutes}m/wk
                      </span>
                    </div>
                  ))}
                </div>
                {displayedStrategy.nextSteps?.length > 0 && (
                  <ul className="mt-2 list-disc pl-4 space-y-1 text-[11px] text-[#475569]">
                    {displayedStrategy.nextSteps.slice(0, 3).map((ns, i) => (
                      <li key={i}>{ns}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Main Grid: Complete Identity & Learning Preferences Form + Subject Manager */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleSaveProfile} className="ss-card rounded-2xl p-5 lg:col-span-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#172033]">
            Personal &amp; Learning Identity
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Preferred Name</label>
              <input
                type="text"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                placeholder="What should we call you?"
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Age (Optional)</label>
              <input
                type="number"
                min={8}
                max={25}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Optional"
                className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Class</label>
              <select
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value as '6' | '7' | '8' | '9' | '10' | '11' | '12')}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                <option value="6">Class 6</option>
                <option value="7">Class 7</option>
                <option value="8">Class 8</option>
                <option value="9">Class 9</option>
                <option value="10">Class 10</option>
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Academic Board</label>
              <input
                type="text"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Academic Year</label>
              <input
                type="text"
                value={academicSession}
                onChange={(e) => setAcademicSession(e.target.value)}
                placeholder="2026–27"
                className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">School (Optional)</label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Subject Personalization */}
          <div className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-3.5 space-y-3">
            <p className="text-xs font-bold text-[#172033]">Subject Personalization</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">Favourite Subject</label>
                <select
                  value={favouriteSubject}
                  onChange={(e) => setFavouriteSubject(e.target.value)}
                  className="ss-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="">None selected</option>
                  {subjects.filter((s) => !s.archived).map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">Most Difficult</label>
                <select
                  value={mostDifficultSubject}
                  onChange={(e) => setMostDifficultSubject(e.target.value)}
                  className="ss-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="">None selected</option>
                  {subjects.filter((s) => !s.archived).map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">Priority to Improve</label>
                <select
                  value={subjectToImprove}
                  onChange={(e) => setSubjectToImprove(e.target.value)}
                  className="ss-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="">None selected</option>
                  {subjects.filter((s) => !s.archived).map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">Strongest Topics</label>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={strongTopicInput}
                    onChange={(e) => setStrongTopicInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTopicChip(strongTopicInput, strongTopics, setStrongTopics, () =>
                          setStrongTopicInput('')
                        );
                      }
                    }}
                    placeholder="Add strong topic..."
                    className="ss-input flex-1 rounded-lg px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addTopicChip(strongTopicInput, strongTopics, setStrongTopics, () =>
                        setStrongTopicInput('')
                      )
                    }
                    className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold"
                  >
                    +
                  </button>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {strongTopics.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] text-[#047857]"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => setStrongTopics(strongTopics.filter((x) => x !== t))}
                        aria-label={`Remove ${t}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">Struggling Topics</label>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={strugglingTopicInput}
                    onChange={(e) => setStrugglingTopicInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTopicChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () =>
                          setStrugglingTopicInput('')
                        );
                      }
                    }}
                    placeholder="Add topic to improve..."
                    className="ss-input flex-1 rounded-lg px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addTopicChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () =>
                        setStrugglingTopicInput('')
                      )
                    }
                    className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold"
                  >
                    +
                  </button>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {strugglingTopics.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] text-[#B45309]"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => setStrugglingTopics(strugglingTopics.filter((x) => x !== t))}
                        aria-label={`Remove ${t}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Academic Goals
            </label>
            <textarea
              rows={2}
              value={academicGoals}
              onChange={(e) => setAcademicGoals(e.target.value)}
              placeholder="e.g., Score 95%+ in board exams..."
              className="ss-input w-full rounded-lg p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Target Exams</label>
              <input
                type="text"
                value={targetExaminations}
                onChange={(e) => setTargetExaminations(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Career Aspirations</label>
              <input
                type="text"
                value={careerAspirations}
                onChange={(e) => setCareerAspirations(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Strong Subjects</label>
              <div className="flex flex-wrap gap-1">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleItem(strongSubjects, setStrongSubjects, s.name)}
                    className={`rounded border px-2 py-0.5 text-[11px] ${
                      strongSubjects.includes(s.name)
                        ? 'border-emerald-500 bg-emerald-50 text-[#047857]'
                        : 'border-[#E8EDF3] text-[#64748B]'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Needs Extra Focus</label>
              <div className="flex flex-wrap gap-1">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleItem(weakSubjects, setWeakSubjects, s.name)}
                    className={`rounded border px-2 py-0.5 text-[11px] ${
                      weakSubjects.includes(s.name)
                        ? 'border-amber-500 bg-amber-50 text-[#B45309]'
                        : 'border-[#E8EDF3] text-[#64748B]'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Daily Hours</label>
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
              <label className="block text-xs font-medium text-[#475569] mb-1">Weekly Goal (h)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={weeklyGoalHours}
                onChange={(e) => setWeeklyGoalHours(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Preferred Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'English' | 'Hindi' | 'Hinglish')}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Explanation Style
              </label>
              <select
                value={preferredExplanationStyle}
                onChange={(e) => setPreferredExplanationStyle(e.target.value as ExplanationStyle)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                {EXPLANATION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Preferred Learning Formats
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FORMAT_OPTIONS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => toggleItem(learningFormats, setLearningFormats, fmt.id)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                      learningFormats.includes(fmt.id)
                        ? 'border-[#6366F1] bg-indigo-50 text-[#4F46E5]'
                        : 'border-[#E8EDF3] bg-white text-[#64748B]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Preferred Study Timings</label>
              <input
                type="text"
                value={preferredStudyTimings}
                onChange={(e) => setPreferredStudyTimings(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Next Examinations</label>
              <input
                type="text"
                value={upcomingExamsNote}
                onChange={(e) => setUpcomingExamsNote(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">School Timings</label>
              <input
                type="text"
                value={schoolTimings}
                onChange={(e) => setSchoolTimings(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Tuition / Sleep</label>
              <input
                type="text"
                value={tuitionTimings || sleepTimings}
                onChange={(e) => setTuitionTimings(e.target.value)}
                placeholder="e.g., 4–6 PM tuition"
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Current Performance Note</label>
              <input
                type="text"
                value={currentPerformance}
                onChange={(e) => setCurrentPerformance(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Difficult Chapters</label>
              <input
                type="text"
                value={difficultChapters}
                onChange={(e) => setDifficultChapters(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Learning Preferences</label>
              <input
                type="text"
                value={studyPreferences}
                onChange={(e) => setStudyPreferences(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Study Challenges</label>
              <input
                type="text"
                value={personalChallenges}
                onChange={(e) => setPersonalChallenges(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="ss-btn-primary w-full rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            Save Student Profile
          </button>
        </form>

        {/* Right Column: Subject Manager + Achievements */}
        <div className="lg:col-span-6 space-y-4">
          {/* Add Subject */}
          <form onSubmit={handleAddSubject} className="ss-card rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#172033]">
              Add Subject &amp; Topics
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subject name (e.g., Economics)"
                className="ss-input sm:col-span-2 rounded-lg px-3 py-2 text-xs"
                required
              />
              <select
                value={newSubPriority}
                onChange={(e) => setNewSubPriority(e.target.value as SubjectPriority)}
                className="ss-input rounded-lg px-3 py-2 text-xs"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
            <input
              type="text"
              value={newSubTopics}
              onChange={(e) => setNewSubTopics(e.target.value)}
              placeholder="Initial topics (comma-separated)"
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewSubColor(c)}
                    aria-label={`Color ${c}`}
                    className={`h-5 w-5 rounded-full border-2 ${
                      newSubColor === c ? 'border-[#172033] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="ss-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Subject</span>
              </button>
            </div>
          </form>

          {/* Subject List */}
          <div className="ss-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#172033]">
                Subjects ({subjects.length})
              </h3>
              {weakestSubjects.sufficientData && (
                <span className="text-xs text-[#B45309] font-medium">
                  Lowest confidence: {weakestSubjects.tiedSubjects.map((s) => s.subject.name).join(', ')} (
                  {weakestSubjects.lowestConfidence}/5)
                </span>
              )}
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {subjects.map((sub) => {
                const st = subjectStats.find((x) => x.subject.id === sub.id);
                return (
                  <div
                    key={sub.id}
                    className={`rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-3.5 space-y-2.5 ${
                      sub.archived ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: sub.color }} />
                        <span className="text-sm font-semibold text-[#172033]">{sub.name}</span>
                        {sub.archived && <span className="text-[11px] text-[#64748B]">(Archived)</span>}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={sub.priority}
                          onChange={(e) =>
                            updateSubject(sub.id, { priority: e.target.value as SubjectPriority })
                          }
                          aria-label={`Priority for ${sub.name}`}
                          className="ss-input rounded px-2 py-1 text-[11px]"
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => updateSubject(sub.id, { archived: !sub.archived })}
                          title={sub.archived ? 'Restore subject' : 'Archive subject'}
                          className="rounded p-1 text-[#64748B] hover:text-[#172033]"
                        >
                          {sub.archived ? <RefreshCw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                        </button>
                        {confirmDeleteSubId === sub.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              deleteSubject(sub.id);
                              setConfirmDeleteSubId(null);
                            }}
                            className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSubId(sub.id)}
                            title="Delete subject"
                            className="rounded p-1 text-[#64748B] hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {st && (
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        {st.totalSessions} session(s) · {formatMinutes(st.totalMinutes)} total · Avg confidence{' '}
                        {st.averageConfidence !== null ? `${st.averageConfidence}/5` : '—'}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {sub.topics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E8EDF3] bg-white px-2 py-0.5 text-[11px] text-[#475569]"
                        >
                          <span>{t}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSubject(sub.id, { topics: sub.topics.filter((x) => x !== t) })
                            }
                            aria-label={`Remove topic ${t}`}
                            className="text-[#94A3B8] hover:text-red-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={topicInputs[sub.id] || ''}
                        onChange={(e) => setTopicInputs((p) => ({ ...p, [sub.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTopicToSubject(sub.id);
                          }
                        }}
                        placeholder="Add topic..."
                        className="ss-input flex-1 rounded-lg px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddTopicToSubject(sub.id)}
                        className="ss-btn-secondary rounded-lg px-2.5 py-1 text-xs font-medium"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real Achievements & Badges */}
          <div className="ss-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#172033]">
                <Award className="h-4 w-4 text-[#F59E0B]" />
                <span>Achievements &amp; Study Milestones</span>
              </h3>
              <span className="text-xs font-semibold text-[#64748B] tabular-nums">
                {unlockedBadgesCount} / {badges.length} unlocked
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-xl border p-3 text-xs ${
                    b.unlocked
                      ? 'border-emerald-200 bg-emerald-50/50 text-[#172033]'
                      : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{b.title}</span>
                    <span
                      className={`text-[10px] font-bold uppercase ${
                        b.unlocked ? 'text-[#059669]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {b.unlocked ? 'Earned' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] opacity-85">{b.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
