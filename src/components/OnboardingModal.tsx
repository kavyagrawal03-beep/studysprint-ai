import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Edit3,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  AIOnboardingAnalysis,
  AvatarConfig,
  ExplanationStyle,
  LearningFormatPreference,
} from '../types/studysprint';
import { analyzeOnboardingWithAI } from '../services/aiClient';
import { addDays, getTodayStr } from '../utils/date';
import { DEFAULT_AVATAR_CONFIG } from '../utils/storage';
import { AvatarCreator, StudentAvatar } from './AvatarCreator';

const ONBOARDING_DRAFT_KEY = 'studysprint_onboarding_draft_v1';

const SUBJECT_PRESETS = [
  { name: 'Mathematics', color: '#6366F1' },
  { name: 'Physics', color: '#06B6D4' },
  { name: 'Chemistry', color: '#10B981' },
  { name: 'Biology', color: '#10B981' },
  { name: 'Computer Science', color: '#8B5CF6' },
  { name: 'English', color: '#F59E0B' },
  { name: 'Social Science', color: '#EC4899' },
  { name: 'Economics', color: '#3B82F6' },
];

const CUSTOM_SUBJECT_COLORS = ['#6366F1', '#06B6D4', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B', '#3B82F6'];

const BOARD_OPTIONS = ['CBSE', 'ICSE', 'State Board', 'Other'] as const;

const ACADEMIC_YEARS = ['2025–26', '2026–27', '2027–28'];

const STUDY_TIME_PRESETS = [
  'Early Morning (5:30 AM – 8:00 AM)',
  'Afternoon (3:30 PM – 5:30 PM)',
  'Evening (6:00 PM – 9:00 PM)',
  'Late Night (9:30 PM – 12:00 AM)',
];

const EXPLANATION_STYLES: { id: ExplanationStyle; label: string; desc: string }[] = [
  { id: 'step_by_step', label: 'Step-by-step', desc: 'Clear numbered steps with formulas' },
  { id: 'conceptual_first', label: 'Concept-first', desc: 'Intuitive big picture before details' },
  { id: 'example_driven', label: 'Example-driven', desc: 'Learn through solved examples' },
  { id: 'exam_oriented', label: 'Exam-oriented', desc: 'Marking points, keywords & edge cases' },
  { id: 'socratic', label: 'Guided prompts', desc: 'Interactive hints that test recall' },
];

const LEARNING_FORMATS: { id: LearningFormatPreference; label: string }[] = [
  { id: 'examples', label: 'Worked Examples' },
  { id: 'diagrams', label: 'Visual Diagrams' },
  { id: 'step-by-step', label: 'Step-by-Step Breakdown' },
  { id: 'short-notes', label: 'Short Summary Notes' },
];

const STEP_LABELS = [
  'Personal Info',
  'Academic Details',
  'Subject Selection',
  'Learning Style',
  'Avatar Creator',
  'Review & Launch',
];

interface OnboardingDraft {
  step: number;
  name: string;
  preferredName: string;
  age: string;
  studentClass: '6' | '7' | '8' | '9' | '10' | '11' | '12';
  boardChoice: string;
  customBoard: string;
  school: string;
  academicSession: string;
  selectedSubjectNames: string[];
  favouriteSubject: string;
  mostDifficultSubject: string;
  subjectToImprove: string;
  strongTopics: string[];
  strugglingTopics: string[];
  strongSubjects: string[];
  weakSubjects: string[];
  difficultChapters: string;
  academicGoals: string;
  targetExaminations: string;
  dailyAvailableHours: string;
  preferredStudyTimings: string;
  upcomingExamsNote: string;
  preferredExplanationStyle: ExplanationStyle;
  language: 'English' | 'Hindi' | 'Hinglish';
  learningFormats: LearningFormatPreference[];
  personalChallenges: string;
  avatarConfig: AvatarConfig;
}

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
    pushToast,
  } = useStudy();

  const loadDraft = (): Partial<OnboardingDraft> => {
    try {
      const raw = localStorage.getItem(ONBOARDING_DRAFT_KEY);
      if (raw) return JSON.parse(raw) as Partial<OnboardingDraft>;
    } catch {
      // ignore invalid draft
    }
    return {};
  };

  const [draft] = useState<Partial<OnboardingDraft>>(loadDraft);

  const initialBoardIsStandard = BOARD_OPTIONS.some((b) => b === profile.board);

  const [step, setStep] = useState<number>(
    typeof draft.step === 'number' && draft.step >= 0 && draft.step < STEP_LABELS.length ? draft.step : 0
  );
  const [name, setName] = useState(
    draft.name ?? (profile.name === 'Student' ? '' : profile.name)
  );
  const [preferredName, setPreferredName] = useState(draft.preferredName ?? (profile.preferredName || ''));
  const [age, setAge] = useState(draft.age ?? (profile.age ? String(profile.age) : ''));

  const [studentClass, setStudentClass] = useState<'6' | '7' | '8' | '9' | '10' | '11' | '12'>(
    draft.studentClass ?? profile.studentClass
  );
  const [boardChoice, setBoardChoice] = useState<string>(
    draft.boardChoice ?? (initialBoardIsStandard ? profile.board : 'Other')
  );
  const [customBoard, setCustomBoard] = useState<string>(
    draft.customBoard ?? (initialBoardIsStandard ? '' : profile.board)
  );
  const [school, setSchool] = useState(draft.school ?? profile.school);
  const [academicSession, setAcademicSession] = useState(
    draft.academicSession ?? (profile.academicSession || '2026–27')
  );

  const [selectedSubjectNames, setSelectedSubjectNames] = useState<string[]>(
    draft.selectedSubjectNames ?? subjects.filter((s) => !s.archived).map((s) => s.name)
  );
  const [customSubjectInput, setCustomSubjectInput] = useState('');
  const [favouriteSubject, setFavouriteSubject] = useState(
    draft.favouriteSubject ?? (profile.favouriteSubject || '')
  );
  const [mostDifficultSubject, setMostDifficultSubject] = useState(
    draft.mostDifficultSubject ?? (profile.mostDifficultSubject || '')
  );
  const [subjectToImprove, setSubjectToImprove] = useState(
    draft.subjectToImprove ?? (profile.subjectToImprove || '')
  );
  const [strongTopics, setStrongTopics] = useState<string[]>(
    draft.strongTopics ?? (profile.strongTopics || [])
  );
  const [strongTopicInput, setStrongTopicInput] = useState('');
  const [strugglingTopics, setStrugglingTopics] = useState<string[]>(
    draft.strugglingTopics ?? (profile.strugglingTopics || [])
  );
  const [strugglingTopicInput, setStrugglingTopicInput] = useState('');
  const [strongSubjects, setStrongSubjects] = useState<string[]>(
    draft.strongSubjects ?? profile.strongSubjects
  );
  const [weakSubjects, setWeakSubjects] = useState<string[]>(
    draft.weakSubjects ?? profile.weakSubjects
  );
  const [difficultChapters, setDifficultChapters] = useState(
    draft.difficultChapters ?? (profile.difficultChapters || '')
  );

  const [academicGoals, setAcademicGoals] = useState(draft.academicGoals ?? profile.academicGoals);
  const [targetExaminations, setTargetExaminations] = useState(
    draft.targetExaminations ?? profile.targetExaminations
  );
  const [dailyAvailableHours, setDailyAvailableHours] = useState(
    draft.dailyAvailableHours ?? String(profile.dailyAvailableHours)
  );
  const [preferredStudyTimings, setPreferredStudyTimings] = useState(
    draft.preferredStudyTimings ?? profile.preferredStudyTimings
  );
  const [upcomingExamsNote, setUpcomingExamsNote] = useState(
    draft.upcomingExamsNote ?? profile.upcomingExamsNote
  );
  const [preferredExplanationStyle, setPreferredExplanationStyle] = useState<ExplanationStyle>(
    draft.preferredExplanationStyle ?? (profile.preferredExplanationStyle || 'step_by_step')
  );
  const [language, setLanguage] = useState<'English' | 'Hindi' | 'Hinglish'>(
    draft.language ?? profile.language
  );
  const [learningFormats, setLearningFormats] = useState<LearningFormatPreference[]>(
    draft.learningFormats ?? (profile.learningFormats || ['examples', 'step-by-step'])
  );
  const [personalChallenges, setPersonalChallenges] = useState(
    draft.personalChallenges ?? profile.personalChallenges
  );

  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(
    draft.avatarConfig ?? { ...DEFAULT_AVATAR_CONFIG, ...(profile.avatarConfig || {}) }
  );

  const [stepError, setStepError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiProposal, setAiProposal] = useState<AIOnboardingAnalysis | null>(null);

  // Persist draft automatically while onboarding is open
  useEffect(() => {
    if (!onboardingOpen) return;
    const payload: OnboardingDraft = {
      step,
      name,
      preferredName,
      age,
      studentClass,
      boardChoice,
      customBoard,
      school,
      academicSession,
      selectedSubjectNames,
      favouriteSubject,
      mostDifficultSubject,
      subjectToImprove,
      strongTopics,
      strugglingTopics,
      strongSubjects,
      weakSubjects,
      difficultChapters,
      academicGoals,
      targetExaminations,
      dailyAvailableHours,
      preferredStudyTimings,
      upcomingExamsNote,
      preferredExplanationStyle,
      language,
      learningFormats,
      personalChallenges,
      avatarConfig,
    };
    try {
      localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [
    onboardingOpen,
    step,
    name,
    preferredName,
    age,
    studentClass,
    boardChoice,
    customBoard,
    school,
    academicSession,
    selectedSubjectNames,
    favouriteSubject,
    mostDifficultSubject,
    subjectToImprove,
    strongTopics,
    strugglingTopics,
    strongSubjects,
    weakSubjects,
    difficultChapters,
    academicGoals,
    targetExaminations,
    dailyAvailableHours,
    preferredStudyTimings,
    upcomingExamsNote,
    preferredExplanationStyle,
    language,
    learningFormats,
    personalChallenges,
    avatarConfig,
  ]);

  if (!onboardingOpen) return null;

  const totalSteps = STEP_LABELS.length;
  const resolvedBoard = boardChoice === 'Other' ? customBoard.trim() || 'Other' : boardChoice;
  const resolvedDisplayName = preferredName.trim() || name.trim() || 'Student';

  const clearDraft = () => {
    try {
      localStorage.removeItem(ONBOARDING_DRAFT_KEY);
    } catch {
      // ignore
    }
  };

  const toggleItem = <T extends string>(list: T[], setList: (v: T[]) => void, item: T) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleAddCustomSubject = () => {
    const cleaned = customSubjectInput.trim();
    if (!cleaned) return;
    if (!selectedSubjectNames.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSelectedSubjectNames([...selectedSubjectNames, cleaned]);
    }
    setCustomSubjectInput('');
  };

  const handleAddTopicChip = (
    raw: string,
    list: string[],
    setList: (v: string[]) => void,
    clearInput: () => void
  ) => {
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    const next = [...list];
    items.forEach((item) => {
      if (!next.some((x) => x.toLowerCase() === item.toLowerCase())) {
        next.push(item);
      }
    });
    setList(next);
    clearInput();
  };

  const handleSkip = () => {
    clearDraft();
    updateProfile({ onboardingCompleted: true });
    setOnboardingOpen(false);
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 0) {
      if (!name.trim()) return 'Please enter your full name to personalize your profile.';
      if (age.trim()) {
        const parsedAge = Number(age);
        if (!Number.isFinite(parsedAge) || parsedAge < 8 || parsedAge > 25) {
          return 'Please enter a valid age between 8 and 25, or leave it blank.';
        }
      }
    }
    if (targetStep === 1) {
      if (boardChoice === 'Other' && !customBoard.trim()) {
        return 'Please specify your academic board or select CBSE / ICSE / State Board.';
      }
      if (!academicSession.trim()) {
        return 'Please enter your academic year (e.g. 2026–27).';
      }
    }
    if (targetStep === 2) {
      if (selectedSubjectNames.length === 0) {
        return 'Select or add at least one subject you are studying.';
      }
    }
    if (targetStep === 3) {
      const d = Number(dailyAvailableHours);
      if (!Number.isFinite(d) || d < 0.5 || d > 16) {
        return 'Enter realistic daily available study hours (between 0.5 and 16).';
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
    }
  };

  const runAIAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const analysis = await analyzeOnboardingWithAI({
        profileData: {
          name: name.trim() || 'Student',
          preferredName: preferredName.trim() || name.trim() || 'Student',
          age: age.trim() ? Number(age) : undefined,
          class: studentClass,
          board: resolvedBoard,
          academicYear: academicSession.trim(),
          academicGoals,
          targetExaminations,
          favouriteSubject,
          mostDifficultSubject,
          subjectToImprove,
          strongTopics,
          strugglingTopics,
          strongSubjects,
          weakSubjects,
          difficultChapters,
          dailyAvailableHours: Number(dailyAvailableHours) || 2.5,
          preferredStudyTimings,
          upcomingExamsNote,
          preferredExplanationStyle,
          preferredLanguage: language,
          learningFormats,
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
          : 'AI goal analysis failed. You can still save your profile cleanly.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const saveAndClose = (applyAIPlan: boolean) => {
    const ensuredSubjects = [...subjects];
    selectedSubjectNames.forEach((sName, idx) => {
      if (!ensuredSubjects.some((s) => s.name.toLowerCase() === sName.toLowerCase())) {
        const preset = SUBJECT_PRESETS.find((p) => p.name.toLowerCase() === sName.toLowerCase());
        const created = addSubject({
          name: sName,
          color: preset?.color || CUSTOM_SUBJECT_COLORS[idx % CUSTOM_SUBJECT_COLORS.length],
          priority:
            sName === subjectToImprove || sName === mostDifficultSubject ? 'high' : 'medium',
          topics: [],
          chapters: [],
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
    }

    const combinedWeakSubjects = Array.from(
      new Set(
        [...weakSubjects, mostDifficultSubject, subjectToImprove].filter((v): v is string =>
          Boolean(v && v.trim())
        )
      )
    );
    const combinedStrongSubjects = Array.from(
      new Set([...strongSubjects, favouriteSubject].filter((v): v is string => Boolean(v && v.trim())))
    );

    const parsedAge = age.trim() ? Number(age) : undefined;

    updateProfile({
      name: name.trim() || 'Student',
      preferredName: preferredName.trim(),
      age: parsedAge && Number.isFinite(parsedAge) ? Math.round(parsedAge) : undefined,
      studentClass,
      board: resolvedBoard,
      school: school.trim(),
      schoolName: school.trim() || profile.schoolName,
      academicSession: academicSession.trim() || '2026–27',
      avatarConfig,
      avatarId: avatarConfig.avatarTheme || 'indigo',
      favouriteSubject: favouriteSubject.trim(),
      mostDifficultSubject: mostDifficultSubject.trim(),
      subjectToImprove: subjectToImprove.trim(),
      strongTopics,
      strugglingTopics,
      strongSubjects: combinedStrongSubjects,
      weakSubjects: combinedWeakSubjects,
      difficultChapters: difficultChapters.trim() || strugglingTopics.join(', '),
      academicGoals: academicGoals.trim(),
      targetExaminations: targetExaminations.trim(),
      dailyAvailableHours: dailyHrs,
      preferredStudyTimings: preferredStudyTimings.trim(),
      upcomingExamsNote: upcomingExamsNote.trim(),
      preferredExplanationStyle,
      learningFormats,
      studyPreferences:
        learningFormats.length > 0
          ? `Prefers ${learningFormats.join(', ')} (${preferredExplanationStyle.replace(/_/g, ' ')})`
          : profile.studyPreferences,
      personalChallenges: personalChallenges.trim(),
      weeklyGoalHours: weeklyHrs,
      language,
      aiProfileAnalysis: applyAIPlan && aiProposal ? aiProposal : profile.aiProfileAnalysis,
      onboardingCompleted: true,
    });

    clearDraft();
    setOnboardingOpen(false);
    pushToast('success', `Welcome, ${resolvedDisplayName}! Your personalized StudySprint workspace is ready.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-3 sm:p-5 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="ss-card ss-enter w-full max-w-4xl rounded-3xl bg-white p-5 sm:p-7 shadow-2xl my-auto">
        {/* Header & Progress */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <StudentAvatar config={avatarConfig} name={resolvedDisplayName} size={42} />
            <div>
              <p className="text-xs font-semibold text-[#4F46E5]">
                Setup Step {step + 1} of {totalSteps} · {STEP_LABELS[step]}
              </p>
              <h2 id="onboarding-title" className="font-display text-lg sm:text-xl font-bold text-[#172033]">
                Personalize your StudySprint identity
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="ss-btn-secondary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium text-[#64748B] shrink-0"
          >
            <span>Skip Setup</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Clickable Step Stepper */}
        <div className="mt-4 space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#10B981] transition-all duration-300"
              style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
            />
          </div>
          <div className="hidden sm:grid grid-cols-6 gap-1.5 text-[11px]">
            {STEP_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (idx <= step) {
                    setStepError(null);
                    setStep(idx);
                  }
                }}
                disabled={idx > step}
                className={`truncate rounded-lg px-2 py-1 text-center font-medium transition-colors ${
                  idx === step
                    ? 'bg-indigo-50 text-[#4F46E5] font-semibold'
                    : idx < step
                    ? 'text-[#10B981] hover:bg-[#F8FAFC] cursor-pointer'
                    : 'text-[#94A3B8] cursor-default'
                }`}
              >
                {idx + 1}. {label}
              </button>
            ))}
          </div>
        </div>

        {stepError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#EF4444]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{stepError}</span>
          </div>
        )}

        {/* Step Body */}
        <div className="mt-5 space-y-5 max-h-[60vh] overflow-y-auto pr-1">
          {/* STEP 0: Personal Information */}
          {step === 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
                Tell us who you are so StudySprint can greet you personally, tailor your study plan, and craft your profile.
              </div>
              <div>
                <label htmlFor="ob-full-name" className="block text-xs font-semibold text-[#172033] mb-1.5">
                  What is your full name? <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="ob-full-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Aarav Sharma"
                  className="ss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-preferred-name" className="block text-xs font-semibold text-[#172033] mb-1.5">
                  What should we call you?
                </label>
                <input
                  id="ob-preferred-name"
                  type="text"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  placeholder="Nickname or first name (optional)"
                  className="ss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-age" className="block text-xs font-semibold text-[#172033] mb-1.5">
                  What is your age? (Optional)
                </label>
                <input
                  id="ob-age"
                  type="number"
                  min={8}
                  max={25}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g., 16"
                  className="ss-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
                />
              </div>
            </div>
          )}

          {/* STEP 1: Academic Details */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                  Which class or grade are you studying in? <span className="text-[#EF4444]">*</span>
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {(['6', '7', '8', '9', '10', '11', '12'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setStudentClass(cls)}
                      className={`rounded-xl border py-2.5 font-mono text-sm font-bold transition-colors ${
                        studentClass === cls
                          ? 'border-[#6366F1] bg-indigo-50 text-[#4F46E5]'
                          : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]'
                      }`}
                    >
                      Class {cls}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ob-school" className="block text-xs font-semibold text-[#172033] mb-1.5">
                    Which school do you attend? (Optional)
                  </label>
                  <input
                    id="ob-school"
                    type="text"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="e.g., Delhi Public School"
                    className="ss-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                    Which academic year are you in?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ACADEMIC_YEARS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setAcademicSession(yr)}
                        className={`rounded-xl border px-3 py-2 font-mono text-xs font-semibold ${
                          academicSession === yr
                            ? 'border-[#6366F1] bg-indigo-50 text-[#4F46E5]'
                            : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B]'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                  Which academic board do you follow? <span className="text-[#EF4444]">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {BOARD_OPTIONS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBoardChoice(b)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        boardChoice === b
                          ? 'border-[#6366F1] bg-indigo-50 text-[#4F46E5]'
                          : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                {boardChoice === 'Other' && (
                  <input
                    type="text"
                    value={customBoard}
                    onChange={(e) => setCustomBoard(e.target.value)}
                    placeholder="Enter your board (e.g., IB, Cambridge IGCSE, NIOS)"
                    className="ss-input mt-2.5 w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                )}
              </div>
            </div>
          )}

          {/* STEP 2: Subject Personalization */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-2">
                  Which subjects are you studying? <span className="text-[#EF4444]">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Array.from(
                    new Set([...SUBJECT_PRESETS.map((s) => s.name), ...selectedSubjectNames])
                  ).map((subName, idx) => {
                    const preset = SUBJECT_PRESETS.find((p) => p.name === subName);
                    const color = preset?.color || CUSTOM_SUBJECT_COLORS[idx % CUSTOM_SUBJECT_COLORS.length];
                    const selected = selectedSubjectNames.includes(subName);
                    return (
                      <button
                        key={subName}
                        type="button"
                        onClick={() => toggleItem(selectedSubjectNames, setSelectedSubjectNames, subName)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                          selected
                            ? 'border-[#6366F1] bg-indigo-50 text-[#172033]'
                            : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                          <span className="truncate">{subName}</span>
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />}
                      </button>
                    );
                  })}
                </div>

                {/* Add custom subject */}
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={customSubjectInput}
                    onChange={(e) => setCustomSubjectInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSubject();
                      }
                    }}
                    placeholder="Add custom subject (e.g., Accountancy, Sanskrit, Psychology)..."
                    className="ss-input flex-1 rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSubject}
                    className="ss-btn-secondary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Subject</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Favourite subject
                  </label>
                  <select
                    value={favouriteSubject}
                    onChange={(e) => setFavouriteSubject(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="">Select favourite...</option>
                    {selectedSubjectNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Most difficult subject
                  </label>
                  <select
                    value={mostDifficultSubject}
                    onChange={(e) => setMostDifficultSubject(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="">Select hardest...</option>
                    {selectedSubjectNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Subject you want to improve
                  </label>
                  <select
                    value={subjectToImprove}
                    onChange={(e) => setSubjectToImprove(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="">Select priority...</option>
                    {selectedSubjectNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                    What are your strongest topics?
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={strongTopicInput}
                      onChange={(e) => setStrongTopicInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTopicChip(strongTopicInput, strongTopics, setStrongTopics, () =>
                            setStrongTopicInput('')
                          );
                        }
                      }}
                      placeholder="e.g., Kinematics, Quadratic Equations"
                      className="ss-input flex-1 rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleAddTopicChip(strongTopicInput, strongTopics, setStrongTopics, () =>
                          setStrongTopicInput('')
                        )
                      }
                      className="ss-btn-secondary rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  {strongTopics.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {strongTopics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#047857]"
                        >
                          <span>{t}</span>
                          <button
                            type="button"
                            onClick={() => setStrongTopics(strongTopics.filter((x) => x !== t))}
                            aria-label={`Remove strong topic ${t}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                    What topics do you struggle with?
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={strugglingTopicInput}
                      onChange={(e) => setStrugglingTopicInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTopicChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () =>
                            setStrugglingTopicInput('')
                          );
                        }
                      }}
                      placeholder="e.g., Organic Mechanisms, Trigonometry"
                      className="ss-input flex-1 rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleAddTopicChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () =>
                          setStrugglingTopicInput('')
                        )
                      }
                      className="ss-btn-secondary rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  {strugglingTopics.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {strugglingTopics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#B45309]"
                        >
                          <span>{t}</span>
                          <button
                            type="button"
                            onClick={() => setStrugglingTopics(strugglingTopics.filter((x) => x !== t))}
                            aria-label={`Remove struggling topic ${t}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Learning Personalization */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                  What are your academic goals?
                </label>
                <textarea
                  rows={2}
                  value={academicGoals}
                  onChange={(e) => setAcademicGoals(e.target.value)}
                  placeholder="e.g., Score 95%+ in Class 11 finals, strengthen problem-solving in Physics..."
                  className="ss-input w-full rounded-xl p-3 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                    Daily study hours <span className="text-[#EF4444]">*</span>
                  </label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={16}
                    value={dailyAvailableHours}
                    onChange={(e) => setDailyAvailableHours(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                    Preferred language
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['English', 'Hindi', 'Hinglish'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguage(lang)}
                        className={`rounded-xl border py-2 text-xs font-semibold ${
                          language === lang
                            ? 'border-[#6366F1] bg-indigo-50 text-[#4F46E5]'
                            : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B]'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                    Next examinations
                  </label>
                  <input
                    type="text"
                    value={upcomingExamsNote}
                    onChange={(e) => setUpcomingExamsNote(e.target.value)}
                    placeholder="e.g., Mid-terms in October"
                    className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                  When do you usually study?
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {STUDY_TIME_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPreferredStudyTimings(preset)}
                      className={`rounded-xl border px-2.5 py-1 text-[11px] font-medium ${
                        preferredStudyTimings === preset
                          ? 'border-[#6366F1] bg-indigo-50 text-[#4F46E5]'
                          : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={preferredStudyTimings}
                  onChange={(e) => setPreferredStudyTimings(e.target.value)}
                  placeholder="Custom study schedule window"
                  className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                  Preferred explanation style
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                  {EXPLANATION_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setPreferredExplanationStyle(st.id)}
                      className={`rounded-xl border p-2.5 text-left transition-colors ${
                        preferredExplanationStyle === st.id
                          ? 'border-[#6366F1] bg-indigo-50/70 text-[#172033]'
                          : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      <p className="text-xs font-semibold">{st.label}</p>
                      <p className="mt-0.5 text-[10px] leading-snug opacity-85">{st.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                    Do you prefer examples, diagrams, step-by-step, or short notes?
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {LEARNING_FORMATS.map((fmt) => {
                      const active = learningFormats.includes(fmt.id);
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => toggleItem(learningFormats, setLearningFormats, fmt.id)}
                          className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs font-medium ${
                            active
                              ? 'border-[#10B981] bg-emerald-50 text-[#047857]'
                              : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#64748B]'
                          }`}
                        >
                          <span className="truncate">{fmt.label}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#172033] mb-1">
                      Target examinations (Optional)
                    </label>
                    <input
                      type="text"
                      value={targetExaminations}
                      onChange={(e) => setTargetExaminations(e.target.value)}
                      placeholder="e.g., CBSE Boards, JEE Main, NEET"
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172033] mb-1">
                      Biggest study challenges
                    </label>
                    <input
                      type="text"
                      value={personalChallenges}
                      onChange={(e) => setPersonalChallenges(e.target.value)}
                      placeholder="e.g., Distractions, revision backlog, word problems"
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Avatar Creator */}
          {step === 4 && (
            <AvatarCreator
              value={avatarConfig}
              displayName={preferredName || name}
              onChangeDisplayName={(val) => setPreferredName(val)}
              onChange={setAvatarConfig}
              showSaveButton={false}
              compact
            />
          )}

          {/* STEP 5: Review Profile & Optional AI Strategy */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <StudentAvatar config={avatarConfig} name={resolvedDisplayName} size={64} />
                  <div>
                    <p className="font-display text-lg font-bold text-[#172033]">
                      {name.trim() || 'Student'}
                      {preferredName.trim() && preferredName.trim() !== name.trim()
                        ? ` (“${preferredName.trim()}”)`
                        : ''}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Class {studentClass} · {resolvedBoard} · Academic Year {academicSession}
                      {age.trim() ? ` · Age ${age}` : ''}
                      {school.trim() ? ` · ${school}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Avatar</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-2xl border border-[#E8EDF3] bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-[#172033]">Subjects &amp; Focus Areas</p>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-[11px] font-semibold text-[#4F46E5] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-[#475569]">
                    <strong className="text-[#172033]">Studying:</strong> {selectedSubjectNames.join(', ')}
                  </p>
                  <p className="text-[#475569]">
                    <strong className="text-[#10B981]">Favourite:</strong> {favouriteSubject || 'Not specified'} ·{' '}
                    <strong className="text-[#F59E0B]">Improve:</strong> {subjectToImprove || mostDifficultSubject || 'Not specified'}
                  </p>
                  {strongTopics.length > 0 && (
                    <p className="text-[#475569]">
                      <strong className="text-[#172033]">Strong topics:</strong> {strongTopics.join(', ')}
                    </p>
                  )}
                  {strugglingTopics.length > 0 && (
                    <p className="text-[#475569]">
                      <strong className="text-[#172033]">Struggling topics:</strong> {strugglingTopics.join(', ')}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E8EDF3] bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-[#172033]">Learning Preferences</p>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="text-[11px] font-semibold text-[#4F46E5] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-[#475569]">
                    <strong className="text-[#172033]">Goal:</strong> {academicGoals || 'Steady daily momentum'}
                  </p>
                  <p className="text-[#475569]">
                    <strong className="text-[#172033]">Daily pace:</strong> {dailyAvailableHours} hrs/day ({preferredStudyTimings || 'Flexible'})
                  </p>
                  <p className="text-[#475569]">
                    <strong className="text-[#172033]">AI Style:</strong> {language} ·{' '}
                    {EXPLANATION_STYLES.find((e) => e.id === preferredExplanationStyle)?.label} ·{' '}
                    {learningFormats.join(', ') || 'Standard'}
                  </p>
                  {upcomingExamsNote && (
                    <p className="text-[#475569]">
                      <strong className="text-[#172033]">Next exams:</strong> {upcomingExamsNote}
                    </p>
                  )}
                </div>
              </div>

              {/* Optional AI Goal Analysis Preview */}
              {profile.aiEnabled && aiStatus.configured && (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-bold text-[#4F46E5]">
                      <Bot className="h-4 w-4" />
                      <span>Optional AI Starter Study Strategy</span>
                    </p>
                    {!aiProposal && !aiLoading && (
                      <button
                        type="button"
                        onClick={runAIAnalysis}
                        className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#4F46E5]" />
                        <span>Generate Starter Strategy</span>
                      </button>
                    )}
                  </div>

                  {aiLoading && (
                    <div className="flex items-center gap-2 text-[#475569]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
                      <span>Creating starter recommendations from your real goals &amp; schedule...</span>
                    </div>
                  )}

                  {aiError && <p className="text-[#B45309]">{aiError}</p>}

                  {aiProposal && (
                    <div className="space-y-2">
                      <p className="text-[#172033]">{aiProposal.interpretedGoal}</p>
                      <p className="text-[11px] text-[#64748B]">
                        Suggested weekly target: <strong>{aiProposal.recommendedWeeklyHours}h</strong> ·{' '}
                        {aiProposal.starterPlan.length} starter planner tasks ready to apply.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EDF3] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              setStepError(null);
              setStep((s) => Math.max(0, s - 1));
            }}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold"
            >
              <span>Next: {STEP_LABELS[step + 1]}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {aiProposal && (
                <button
                  type="button"
                  onClick={() => saveAndClose(false)}
                  className="ss-btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  Save Without Starter Tasks
                </button>
              )}
              <button
                type="button"
                onClick={() => saveAndClose(Boolean(aiProposal))}
                className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Complete Setup &amp; Open Dashboard</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
