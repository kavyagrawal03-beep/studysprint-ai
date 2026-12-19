import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Globe,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  X,
  BookOpen,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  AIOnboardingAnalysis,
  ExplanationStyle,
  LearningFormatPreference,
  SubjectPriority,
} from '../types/studysprint';
import { analyzeOnboardingWithAI } from '../services/aiClient';
import { addDays, getTodayStr } from '../utils/date';
import {
  loadOnboardingDraftRaw,
  saveOnboardingDraftRaw,
} from '../utils/storage';

const SUBJECT_PRESETS: { name: string; color: string; priority: SubjectPriority }[] = [
  { name: 'Mathematics', color: '#6366F1', priority: 'high' },
  { name: 'Physics', color: '#06B6D4', priority: 'high' },
  { name: 'Chemistry', color: '#10B981', priority: 'medium' },
  { name: 'Computer Science', color: '#8B5CF6', priority: 'medium' },
  { name: 'English', color: '#F59E0B', priority: 'low' },
  { name: 'Social Science', color: '#EC4899', priority: 'medium' },
  { name: 'Economics', color: '#3B82F6', priority: 'medium' },
  { name: 'Biology', color: '#14B8A6', priority: 'medium' },
];

const CUSTOM_SUBJECT_COLORS = ['#6366F1', '#06B6D4', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B', '#3B82F6', '#14B8A6'];

const BOARD_OPTIONS = ['CBSE', 'ICSE', 'State Board', 'IB', 'IGCSE', 'Other'] as const;
const CLASS_OPTIONS: ('6' | '7' | '8' | '9' | '10' | '11' | '12')[] = ['6', '7', '8', '9', '10', '11', '12'];
const ACADEMIC_YEARS = ['2025–26', '2026–27', '2027–28'];

const STUDY_TIME_PRESETS = [
  'Early Morning (5:30 AM – 8:00 AM)',
  'Afternoon (3:30 PM – 5:30 PM)',
  'Evening (6:00 PM – 9:00 PM)',
  'Late Night (9:30 PM – 12:00 AM)',
];

const EXPLANATION_STYLES: { id: ExplanationStyle; label: string; desc: string }[] = [
  { id: 'step_by_step', label: 'Step-by-step', desc: 'Clear numbered steps with formulas & logic' },
  { id: 'conceptual_first', label: 'Concept-first', desc: 'Big-picture intuition before details' },
  { id: 'example_driven', label: 'Example-driven', desc: 'Learn directly through solved examples' },
  { id: 'exam_oriented', label: 'Exam-oriented', desc: 'Key marking points, keywords & edge cases' },
  { id: 'socratic', label: 'Guided prompts', desc: 'Hints & questions that build active recall' },
];

const LEARNING_FORMATS: { id: LearningFormatPreference; label: string }[] = [
  { id: 'examples', label: 'Worked Examples' },
  { id: 'diagrams', label: 'Visual Diagrams' },
  { id: 'step-by-step', label: 'Step-by-Step Breakdown' },
  { id: 'short-notes', label: 'Short Summary Notes' },
];

const CHALLENGE_PRESETS = [
  'Time Management',
  'Distractions & Focus',
  'Revision Backlog',
  'Word Problems',
  'Exam Anxiety',
  'Memorization',
  'Procrastination',
  'Note Organization',
];

const STEP_META = [
  { id: 0, short: 'Identity', title: 'Personal Identity', icon: User },
  { id: 1, short: 'Subjects', title: 'Subject Personalization', icon: BookOpen },
  { id: 2, short: 'Goals', title: 'Academic Goals', icon: Target },
  { id: 3, short: 'Schedule', title: 'Study Habits & Schedule', icon: Clock },
  { id: 4, short: 'Preferences', title: 'Learning Preferences', icon: Globe },
  { id: 5, short: 'Review', title: 'Review & Save', icon: CheckCircle2 },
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
  difficultChaptersList: string[];
  academicGoals: string;
  targetExaminations: string;
  careerAspirations: string;
  currentPerformance: string;
  dailyAvailableHours: string;
  weeklyGoalHours: string;
  preferredStudyTimings: string;
  schoolStartTime: string;
  schoolEndTime: string;
  hasTuition: boolean;
  tuitionStartTime: string;
  tuitionEndTime: string;
  sleepStartTime: string;
  sleepEndTime: string;
  upcomingExamsNote: string;
  preferredExplanationStyle: ExplanationStyle;
  language: 'English' | 'Hindi' | 'Hinglish';
  learningFormats: LearningFormatPreference[];
  studyPreferences: string;
  studyChallenges: string[];
}

function parseTimeToMins(value: string): number | null {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [hh, mm] = value.split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

function formatTimeRange(start: string, end: string): string {
  if (!start || !end) return '';
  return `${start} – ${end}`;
}

export const OnboardingModal: React.FC = () => {
  const {
    onboardingOpen,
    onboardingMode,
    setOnboardingOpen,
    completeOnboarding,
    authUser,
    guestSessionId,
    logoutAccount,
    endGuestSession,
    profile,
    updateProfile,
    subjects,
    addSubject,
    updateSubject,
    addPlannerTask,
    aiStatus,
    pushToast,
  } = useStudy();

  const prefersReducedMotion = useReducedMotion();
  const scope = authUser?.uid || 'guest';

  const [step, setStep] = useState<number>(0);
  const [name, setName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [age, setAge] = useState('');
  const [studentClass, setStudentClass] = useState<'6' | '7' | '8' | '9' | '10' | '11' | '12'>('11');
  const [boardChoice, setBoardChoice] = useState<string>('CBSE');
  const [customBoard, setCustomBoard] = useState<string>('');
  const [school, setSchool] = useState('');
  const [academicSession, setAcademicSession] = useState('2026–27');

  const [selectedSubjectNames, setSelectedSubjectNames] = useState<string[]>([]);
  const [customSubjectInput, setCustomSubjectInput] = useState('');
  const [favouriteSubject, setFavouriteSubject] = useState('');
  const [mostDifficultSubject, setMostDifficultSubject] = useState('');
  const [subjectToImprove, setSubjectToImprove] = useState('');
  const [strongSubjects, setStrongSubjects] = useState<string[]>([]);
  const [weakSubjects, setWeakSubjects] = useState<string[]>([]);
  const [strongTopics, setStrongTopics] = useState<string[]>([]);
  const [strongTopicInput, setStrongTopicInput] = useState('');
  const [strugglingTopics, setStrugglingTopics] = useState<string[]>([]);
  const [strugglingTopicInput, setStrugglingTopicInput] = useState('');
  const [difficultChaptersList, setDifficultChaptersList] = useState<string[]>([]);
  const [difficultChapterInput, setDifficultChapterInput] = useState('');

  const [academicGoals, setAcademicGoals] = useState('');
  const [targetExaminations, setTargetExaminations] = useState('');
  const [careerAspirations, setCareerAspirations] = useState('');
  const [currentPerformance, setCurrentPerformance] = useState('');

  const [dailyAvailableHours, setDailyAvailableHours] = useState('2.5');
  const [weeklyGoalHours, setWeeklyGoalHours] = useState('14');
  const [preferredStudyTimings, setPreferredStudyTimings] = useState('');
  const [schoolStartTime, setSchoolStartTime] = useState('08:00');
  const [schoolEndTime, setSchoolEndTime] = useState('14:30');
  const [hasTuition, setHasTuition] = useState(false);
  const [tuitionStartTime, setTuitionStartTime] = useState('17:00');
  const [tuitionEndTime, setTuitionEndTime] = useState('18:30');
  const [sleepStartTime, setSleepStartTime] = useState('23:00');
  const [sleepEndTime, setSleepEndTime] = useState('06:30');
  const [upcomingExamsNote, setUpcomingExamsNote] = useState('');

  const [language, setLanguage] = useState<'English' | 'Hindi' | 'Hinglish'>('English');
  const [preferredExplanationStyle, setPreferredExplanationStyle] = useState<ExplanationStyle>('step_by_step');
  const [learningFormats, setLearningFormats] = useState<LearningFormatPreference[]>(['examples', 'step-by-step']);
  const [studyPreferences, setStudyPreferences] = useState('');
  const [studyChallenges, setStudyChallenges] = useState<string[]>([]);
  const [customChallengeInput, setCustomChallengeInput] = useState('');

  const [initializedForOpen, setInitializedForOpen] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [savingDone, setSavingDone] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiProposal, setAiProposal] = useState<AIOnboardingAnalysis | null>(null);

  // Hydrate wizard fields cleanly when opened or when switching account/guest session
  useEffect(() => {
    if (!onboardingOpen) {
      setInitializedForOpen(null);
      setSavingDone(false);
      return;
    }
    const key = `${scope}:${guestSessionId || 'none'}:${onboardingMode}`;
    if (initializedForOpen === key) return;

    const draft =
      onboardingMode === 'onboarding'
        ? loadOnboardingDraftRaw<Partial<OnboardingDraft>>(scope, guestSessionId)
        : null;

    const existingBoardStandard = BOARD_OPTIONS.some((b) => b === profile.board);
    const defaultSubjectsList =
      subjects.filter((s) => !s.archived).length > 0
        ? subjects.filter((s) => !s.archived).map((s) => s.name)
        : SUBJECT_PRESETS.map((s) => s.name);

    const resumeStep =
      typeof draft?.step === 'number' && draft.step >= 0 && draft.step < STEP_META.length
        ? draft.step
        : onboardingMode === 'onboarding' &&
            typeof profile.onboardingLastStep === 'number' &&
            profile.onboardingLastStep >= 0 &&
            profile.onboardingLastStep < STEP_META.length
          ? profile.onboardingLastStep
          : 0;

    setStep(resumeStep);
    setName(
      draft?.name ??
        (profile.name && profile.name !== 'Student' ? profile.name : authUser?.displayName || '')
    );
    setPreferredName(
      draft?.preferredName ??
        (profile.preferredName || (authUser?.displayName ? authUser.displayName.split(' ')[0] : ''))
    );
    setAge(draft?.age ?? (profile.age ? String(profile.age) : ''));
    setStudentClass(draft?.studentClass ?? profile.studentClass);
    setBoardChoice(draft?.boardChoice ?? (existingBoardStandard ? profile.board : 'Other'));
    setCustomBoard(draft?.customBoard ?? (existingBoardStandard ? '' : profile.board));
    setSchool(draft?.school ?? (profile.school || ''));
    setAcademicSession(draft?.academicSession ?? (profile.academicSession || '2026–27'));

    setSelectedSubjectNames(draft?.selectedSubjectNames ?? defaultSubjectsList);
    setFavouriteSubject(draft?.favouriteSubject ?? (profile.favouriteSubject || ''));
    setMostDifficultSubject(draft?.mostDifficultSubject ?? (profile.mostDifficultSubject || ''));
    setSubjectToImprove(draft?.subjectToImprove ?? (profile.subjectToImprove || ''));
    setStrongSubjects(draft?.strongSubjects ?? (profile.strongSubjects || []));
    setWeakSubjects(draft?.weakSubjects ?? (profile.weakSubjects || []));
    setStrongTopics(draft?.strongTopics ?? (profile.strongTopics || []));
    setStrugglingTopics(draft?.strugglingTopics ?? (profile.strugglingTopics || []));
    setDifficultChaptersList(
      draft?.difficultChaptersList ??
        (profile.difficultChaptersList?.length
          ? profile.difficultChaptersList
          : profile.difficultChapters
            ? profile.difficultChapters
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
            : [])
    );

    setAcademicGoals(draft?.academicGoals ?? (profile.academicGoals || ''));
    setTargetExaminations(draft?.targetExaminations ?? (profile.targetExaminations || ''));
    setCareerAspirations(draft?.careerAspirations ?? (profile.careerAspirations || ''));
    setCurrentPerformance(draft?.currentPerformance ?? (profile.currentPerformance || ''));

    setDailyAvailableHours(draft?.dailyAvailableHours ?? String(profile.dailyAvailableHours || 2.5));
    setWeeklyGoalHours(draft?.weeklyGoalHours ?? String(profile.weeklyGoalHours || 14));
    setPreferredStudyTimings(draft?.preferredStudyTimings ?? (profile.preferredStudyTimings || ''));
    setSchoolStartTime(draft?.schoolStartTime ?? (profile.schoolStartTime || '08:00'));
    setSchoolEndTime(draft?.schoolEndTime ?? (profile.schoolEndTime || '14:30'));
    const tuitionSet = Boolean(draft?.hasTuition ?? (profile.tuitionStartTime || profile.tuitionTimings));
    setHasTuition(tuitionSet);
    setTuitionStartTime(draft?.tuitionStartTime ?? (profile.tuitionStartTime || '17:00'));
    setTuitionEndTime(draft?.tuitionEndTime ?? (profile.tuitionEndTime || '18:30'));
    setSleepStartTime(draft?.sleepStartTime ?? (profile.sleepStartTime || '23:00'));
    setSleepEndTime(draft?.sleepEndTime ?? (profile.sleepEndTime || '06:30'));
    setUpcomingExamsNote(draft?.upcomingExamsNote ?? (profile.upcomingExamsNote || ''));

    setLanguage(draft?.language ?? profile.language);
    setPreferredExplanationStyle(
      draft?.preferredExplanationStyle ?? (profile.preferredExplanationStyle || 'step_by_step')
    );
    setLearningFormats(
      draft?.learningFormats ?? (profile.learningFormats?.length ? profile.learningFormats : ['examples', 'step-by-step'])
    );
    setStudyPreferences(draft?.studyPreferences ?? (profile.studyPreferences || ''));
    setStudyChallenges(
      draft?.studyChallenges ??
        (profile.studyChallenges?.length
          ? profile.studyChallenges
          : profile.personalChallenges
            ? profile.personalChallenges
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
            : [])
    );

    setStepError(null);
    setAiProposal(null);
    setAiError(null);
    setInitializedForOpen(key);
  }, [onboardingOpen, onboardingMode, scope, guestSessionId, initializedForOpen, authUser, profile, subjects]);

  // Auto-save draft while completing onboarding
  useEffect(() => {
    if (!onboardingOpen || !initializedForOpen || onboardingMode !== 'onboarding' || savingDone) return;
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
      difficultChaptersList,
      academicGoals,
      targetExaminations,
      careerAspirations,
      currentPerformance,
      dailyAvailableHours,
      weeklyGoalHours,
      preferredStudyTimings,
      schoolStartTime,
      schoolEndTime,
      hasTuition,
      tuitionStartTime,
      tuitionEndTime,
      sleepStartTime,
      sleepEndTime,
      upcomingExamsNote,
      preferredExplanationStyle,
      language,
      learningFormats,
      studyPreferences,
      studyChallenges,
    };
    saveOnboardingDraftRaw(scope, payload, guestSessionId);
  }, [
    onboardingOpen,
    initializedForOpen,
    onboardingMode,
    savingDone,
    scope,
    guestSessionId,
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
    difficultChaptersList,
    academicGoals,
    targetExaminations,
    careerAspirations,
    currentPerformance,
    dailyAvailableHours,
    weeklyGoalHours,
    preferredStudyTimings,
    schoolStartTime,
    schoolEndTime,
    hasTuition,
    tuitionStartTime,
    tuitionEndTime,
    sleepStartTime,
    sleepEndTime,
    upcomingExamsNote,
    preferredExplanationStyle,
    language,
    learningFormats,
    studyPreferences,
    studyChallenges,
  ]);

  const allSubjectChoices = useMemo(() => {
    const names = new Set<string>([
      ...SUBJECT_PRESETS.map((s) => s.name),
      ...subjects.filter((s) => !s.archived).map((s) => s.name),
      ...selectedSubjectNames,
    ]);
    return Array.from(names);
  }, [subjects, selectedSubjectNames]);

  if (!onboardingOpen) return null;

  const resolvedBoard =
    boardChoice === 'Other' ? customBoard.trim() || 'Other Board' : boardChoice;
  const resolvedDisplayName = (preferredName.trim() || name.trim() || 'Student').trim();
  const progressPct = Math.round(((step + 1) / STEP_META.length) * 100);

  const toggleInList = (list: string[], setter: (v: string[]) => void, item: string) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const addChip = (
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

  const toggleSubject = (subName: string) => {
    if (selectedSubjectNames.includes(subName)) {
      setSelectedSubjectNames((prev) => prev.filter((x) => x !== subName));
      setStrongSubjects((prev) => prev.filter((x) => x !== subName));
      setWeakSubjects((prev) => prev.filter((x) => x !== subName));
      if (favouriteSubject === subName) setFavouriteSubject('');
      if (mostDifficultSubject === subName) setMostDifficultSubject('');
      if (subjectToImprove === subName) setSubjectToImprove('');
    } else {
      setSelectedSubjectNames((prev) => [...prev, subName]);
    }
  };

  const handleAddCustomSubject = () => {
    const cleaned = customSubjectInput.trim();
    if (!cleaned) return;
    const exists = selectedSubjectNames.some((x) => x.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      setSelectedSubjectNames((prev) => [...prev, cleaned]);
    }
    setCustomSubjectInput('');
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 0) {
      if (!name.trim()) return 'Please enter your full name to personalize your workspace.';
      if (age.trim()) {
        const parsedAge = Number(age);
        if (!Number.isFinite(parsedAge) || parsedAge < 8 || parsedAge > 25) {
          return 'Age should be between 8 and 25, or leave it blank.';
        }
      }
      if (boardChoice === 'Other' && !customBoard.trim()) {
        return 'Please specify your academic board.';
      }
    }

    if (targetStep === 1) {
      if (selectedSubjectNames.length === 0) {
        return 'Please select at least one subject to continue.';
      }
    }

    if (targetStep === 3) {
      const daily = Number(dailyAvailableHours);
      if (!Number.isFinite(daily) || daily < 0.5 || daily > 16) {
        return 'Daily study hours must be between 0.5 and 16 hours.';
      }
      const weekly = Number(weeklyGoalHours);
      if (!Number.isFinite(weekly) || weekly < 1 || weekly > 100) {
        return 'Weekly study goal must be between 1 and 100 hours.';
      }
      const sStart = parseTimeToMins(schoolStartTime);
      const sEnd = parseTimeToMins(schoolEndTime);
      if (sStart !== null && sEnd !== null && sStart >= sEnd) {
        return 'School end time must be after school start time.';
      }
      if (hasTuition) {
        const tStart = parseTimeToMins(tuitionStartTime);
        const tEnd = parseTimeToMins(tuitionEndTime);
        if (tStart === null || tEnd === null) {
          return 'Please enter valid tuition start and end times, or disable tuition timings.';
        }
        if (tStart >= tEnd) {
          return 'Tuition end time must be after tuition start time.';
        }
        if (sStart !== null && sEnd !== null && tStart < sEnd && tEnd > sStart) {
          return 'Tuition timings overlap with your school timings. Please adjust one of them.';
        }
      }
    }

    if (targetStep === 4) {
      if (!language) return 'Please choose a preferred language.';
      if (learningFormats.length === 0) {
        return 'Please select at least one learning format preference.';
      }
    }

    return null;
  };

  const goToStep = (nextIdx: number) => {
    setStepError(null);
    setStep(nextIdx);
    if (authUser && onboardingMode === 'onboarding') {
      updateProfile({ onboardingLastStep: nextIdx });
    }
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    goToStep(Math.min(STEP_META.length - 1, step + 1));
  };

  const runAIAnalysis = async () => {
    if (!aiStatus.configured) {
      setAiError('AI assistant backend is not configured right now. You can save your profile directly.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const proposal = await analyzeOnboardingWithAI({
        profileData: {
          name: name.trim(),
          preferredName: resolvedDisplayName,
          age: age.trim() ? Number(age) : undefined,
          studentClass,
          board: resolvedBoard,
          academicSession,
          school: school.trim(),
          favouriteSubject,
          mostDifficultSubject,
          subjectToImprove,
          strongSubjects,
          weakSubjects,
          strongTopics,
          strugglingTopics,
          difficultChapters: difficultChaptersList.join(', '),
          academicGoals,
          targetExaminations,
          careerAspirations,
          currentPerformance,
          dailyAvailableHours: Number(dailyAvailableHours) || 2.5,
          weeklyGoalHours: Number(weeklyGoalHours) || 14,
          preferredStudyTimings,
          schoolTimings: formatTimeRange(schoolStartTime, schoolEndTime),
          tuitionTimings: hasTuition ? formatTimeRange(tuitionStartTime, tuitionEndTime) : '',
          sleepTimings: formatTimeRange(sleepStartTime, sleepEndTime),
          upcomingExamsNote,
          language,
          preferredExplanationStyle,
          learningFormats,
          studyPreferences,
          personalChallenges: studyChallenges.join(', '),
        },
        subjects: selectedSubjectNames,
        model: profile.aiModel,
      });
      setAiProposal(proposal);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate starter strategy.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveProfile = (applyStarterTasks: boolean) => {
    for (const checkIdx of [0, 1, 3, 4]) {
      const err = validateStep(checkIdx);
      if (err) {
        setStep(checkIdx);
        setStepError(err);
        return;
      }
    }

    // Sync selected subjects without deleting existing user study data
    selectedSubjectNames.forEach((subName, idx) => {
      const existing = subjects.find((s) => s.name.toLowerCase() === subName.toLowerCase());
      const preset = SUBJECT_PRESETS.find((p) => p.name.toLowerCase() === subName.toLowerCase());
      const priority: SubjectPriority =
        weakSubjects.includes(subName) || mostDifficultSubject === subName || subjectToImprove === subName
          ? 'high'
          : preset?.priority || 'medium';

      if (!existing) {
        addSubject({
          name: subName,
          color: preset?.color || CUSTOM_SUBJECT_COLORS[idx % CUSTOM_SUBJECT_COLORS.length],
          priority,
          topics: [],
          chapters: [],
        });
      } else if (existing.archived) {
        updateSubject(existing.id, { archived: false, priority });
      }
    });

    if (applyStarterTasks && aiProposal?.starterPlan?.length) {
      const today = getTodayStr();
      aiProposal.starterPlan.forEach((item) => {
        const matched = subjects.find(
          (s) => s.name.toLowerCase() === item.subjectName.toLowerCase()
        );
        addPlannerTask({
          title: item.title,
          subjectId: matched?.id || subjects[0]?.id || '',
          topic: item.topic,
          dueDate: addDays(today, Math.max(0, Math.min(14, Math.round(item.dayOffset || 0)))),
          priority:
            item.priority === 'high' || item.priority === 'medium' || item.priority === 'low'
              ? item.priority
              : 'medium',
          plannedMinutes: Math.max(15, Math.min(240, Math.round(item.recommendedMinutes || 45))),
          learningObjective: item.learningObjective,
          revisionRequirement: item.revisionRequirement,
          aiGenerated: true,
        });
      });
    }

    const dailyHrs = Math.max(0.5, Math.min(16, Number(dailyAvailableHours) || 2.5));
    const weeklyHrs = Math.max(1, Math.min(100, Number(weeklyGoalHours) || Math.round(dailyHrs * 6)));
    const parsedAge = age.trim() ? Math.round(Number(age)) : undefined;

    const patch = {
      name: name.trim(),
      preferredName: preferredName.trim() || name.trim().split(' ')[0],
      age: parsedAge && Number.isFinite(parsedAge) ? parsedAge : undefined,
      studentClass,
      board: resolvedBoard,
      school: school.trim(),
      schoolName: school.trim() || profile.schoolName,
      academicSession,
      favouriteSubject: favouriteSubject.trim(),
      mostDifficultSubject: mostDifficultSubject.trim(),
      subjectToImprove: subjectToImprove.trim(),
      strongSubjects,
      weakSubjects,
      strongTopics,
      strugglingTopics,
      difficultChaptersList,
      difficultChapters: difficultChaptersList.join(', '),
      academicGoals: academicGoals.trim(),
      targetExaminations: targetExaminations.trim(),
      careerAspirations: careerAspirations.trim(),
      currentPerformance: currentPerformance.trim(),
      dailyAvailableHours: dailyHrs,
      weeklyGoalHours: weeklyHrs,
      preferredStudyTimings: preferredStudyTimings.trim(),
      schoolStartTime,
      schoolEndTime,
      schoolTimings: formatTimeRange(schoolStartTime, schoolEndTime),
      tuitionStartTime: hasTuition ? tuitionStartTime : '',
      tuitionEndTime: hasTuition ? tuitionEndTime : '',
      tuitionTimings: hasTuition ? formatTimeRange(tuitionStartTime, tuitionEndTime) : '',
      sleepStartTime,
      sleepEndTime,
      sleepTimings: formatTimeRange(sleepStartTime, sleepEndTime),
      upcomingExamsNote: upcomingExamsNote.trim(),
      language,
      preferredExplanationStyle,
      learningFormats,
      studyPreferences: studyPreferences.trim(),
      studyChallenges,
      personalChallenges: studyChallenges.join(', '),
      aiProfileAnalysis: aiProposal || profile.aiProfileAnalysis,
    };

    setSavingDone(true);
    window.setTimeout(() => {
      if (onboardingMode === 'edit') {
        updateProfile(patch);
        setOnboardingOpen(false);
        pushToast('success', 'Student learning profile updated.');
      } else {
        completeOnboarding(patch);
      }
    }, prefersReducedMotion ? 120 : 620);
  };

  const handleExitToWelcome = async () => {
    if (onboardingMode === 'edit') {
      setOnboardingOpen(false);
      return;
    }
    if (authUser) {
      await logoutAccount();
    } else {
      endGuestSession();
    }
  };

  const CurrentIcon = STEP_META[step].icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="StudySprint student onboarding"
      className="ss-monochrome-dark fixed inset-0 z-50 overflow-y-auto bg-black text-white"
    >
      {/* Subtle monochrome neural-wave backdrop */}
      <svg
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.14]"
      >
        <path
          d="M-60 400 C 260 180, 520 450, 820 220 C 1080 30, 1280 280, 1500 100"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.2"
        />
        <path
          d="M-60 180 C 280 360, 620 80, 920 280 C 1180 440, 1340 160, 1500 240"
          fill="none"
          stroke="rgba(161,161,170,0.45)"
          strokeWidth="1"
        />
      </svg>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-between px-4 py-6 sm:px-8 sm:py-10">
        {/* Top bar */}
        <header className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-zinc-950">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9.5" stroke="white" strokeWidth="1.4" strokeOpacity="0.9" />
                  <ellipse
                    cx="12"
                    cy="12"
                    rx="9.5"
                    ry="3.6"
                    stroke="white"
                    strokeWidth="1.2"
                    strokeOpacity="0.55"
                    transform="rotate(-28 12 12)"
                  />
                  <circle cx="12" cy="12" r="2" fill="white" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold tracking-tight text-white">
                    StudySprint
                  </span>
                  <span className="text-zinc-600">·</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                    {onboardingMode === 'edit' ? 'Edit Profile' : 'Student Setup'}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  {authUser
                    ? `Google Account · ${authUser.email || authUser.displayName}`
                    : 'Guest Session · Browser-local data'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExitToWelcome}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-950 px-3.5 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-white/35 hover:text-white"
            >
              {onboardingMode === 'edit' ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{authUser ? 'Switch Account' : 'Back to Welcome'}</span>
                </>
              )}
            </button>
          </div>

          {/* Progress indicator */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono uppercase tracking-[0.16em] text-zinc-400">
                Step {step + 1} of {STEP_META.length} — {STEP_META[step].title}
              </span>
              <span className="font-mono tabular-nums text-zinc-300">{progressPct}%</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <nav aria-label="Onboarding steps" className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {STEP_META.map((item, idx) => {
                const isActive = idx === step;
                const isDone = idx < step;
                const clickable = idx <= step;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!clickable}
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => clickable && goToStep(idx)}
                    className={`flex items-center justify-center gap-1.5 rounded-full border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      isActive
                        ? 'border-white bg-white text-black'
                        : isDone
                          ? 'border-white/25 bg-zinc-900 text-zinc-200 hover:border-white/45'
                          : 'border-white/8 bg-transparent text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-3 w-3 shrink-0" />
                    ) : (
                      <span className="font-mono text-[10px]">{idx + 1}</span>
                    )}
                    <span className="truncate">{item.short}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Main Card */}
        <main className="my-6 flex-1">
          <div className="rounded-3xl border border-white/12 bg-zinc-950/90 p-5 sm:p-8 shadow-2xl">
            {savingDone ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center gap-4 py-16 text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-white text-black">
                  <Check className="h-8 w-8" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-bold text-white">
                    Welcome, {resolvedDisplayName}
                  </h2>
                  <p className="text-sm text-zinc-400">
                    Your StudySprint learning profile is ready. Opening your dashboard...
                  </p>
                </div>
              </motion.div>
            ) : (
              <>
                <div className="mb-6 flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-zinc-400">
                      <CurrentIcon className="h-4 w-4 text-white" />
                      <span className="font-mono text-[11px] uppercase tracking-[0.18em]">
                        {STEP_META[step].title}
                      </span>
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                      {step === 0 && 'Tell us about yourself.'}
                      {step === 1 && 'Personalize your subjects.'}
                      {step === 2 && 'Define your academic direction.'}
                      {step === 3 && 'Shape your realistic schedule.'}
                      {step === 4 && 'Tune how StudySprint teaches you.'}
                      {step === 5 && 'Review your learning profile.'}
                    </h1>
                    <p className="text-xs sm:text-sm text-zinc-400">
                      {step === 0 && 'Your identity shapes greetings, marksheets, and syllabus guidance across StudySprint.'}
                      {step === 1 && 'Start from editable suggestions or customize your exact class subjects and focus areas.'}
                      {step === 2 && 'Optional goals help your AI Tutor and Study Planner stay focused on what matters most.'}
                      {step === 3 && 'Set realistic daily & weekly goals around school, tuition, and healthy sleep.'}
                      {step === 4 && 'Choose your language, explanation style, and study challenges.'}
                      {step === 5 && 'Double-check your setup before launching your personalized dashboard.'}
                    </p>
                  </div>
                </div>

                {stepError && (
                  <div
                    role="alert"
                    className="mb-5 flex items-center gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-950/35 px-4 py-3 text-xs text-amber-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>{stepError}</span>
                  </div>
                )}

                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
                  >
                    {/* STEP 1: Personal Identity */}
                    {step === 0 && (
                      <div className="space-y-5">
                        {authUser?.email && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/12 bg-black px-4 py-3 text-xs">
                            <span className="text-zinc-400">Signed in Google Email</span>
                            <span className="font-mono text-zinc-100">{authUser.email}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">
                              Full Name <span className="text-white">*</span>
                            </span>
                            <input
                              type="text"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Enter your full name"
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                          </label>

                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">Preferred Name</span>
                            <input
                              type="text"
                              value={preferredName}
                              onChange={(e) => setPreferredName(e.target.value)}
                              placeholder="What should StudySprint call you?"
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                          </label>

                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">Age (optional)</span>
                            <input
                              type="number"
                              min={8}
                              max={25}
                              value={age}
                              onChange={(e) => setAge(e.target.value)}
                              placeholder="e.g., 15"
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                          </label>

                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">
                              Academic Year <span className="text-white">*</span>
                            </span>
                            <select
                              value={academicSession}
                              onChange={(e) => setAcademicSession(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                            >
                              {ACADEMIC_YEARS.map((yr) => (
                                <option key={yr} value={yr}>
                                  {yr}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-medium text-zinc-300">
                            Class / Grade <span className="text-white">*</span>
                          </span>
                          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                            {CLASS_OPTIONS.map((cls) => (
                              <button
                                key={cls}
                                type="button"
                                onClick={() => setStudentClass(cls)}
                                className={`rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                                  studentClass === cls
                                    ? 'border-white bg-white text-black'
                                    : 'border-white/14 bg-black text-zinc-300 hover:border-white/35 hover:text-white'
                                }`}
                              >
                                Class {cls}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">
                              Academic Board <span className="text-white">*</span>
                            </span>
                            <select
                              value={boardChoice}
                              onChange={(e) => setBoardChoice(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                            >
                              {BOARD_OPTIONS.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </label>

                          {boardChoice === 'Other' ? (
                            <label className="space-y-1.5 text-xs">
                              <span className="font-medium text-zinc-300">
                                Specify Board <span className="text-white">*</span>
                              </span>
                              <input
                                type="text"
                                value={customBoard}
                                onChange={(e) => setCustomBoard(e.target.value)}
                                placeholder="e.g., State / NIOS / Cambridge"
                                className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                              />
                            </label>
                          ) : (
                            <label className="space-y-1.5 text-xs">
                              <span className="font-medium text-zinc-300">School (optional)</span>
                              <input
                                type="text"
                                value={school}
                                onChange={(e) => setSchool(e.target.value)}
                                placeholder="School or academy name"
                                className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                              />
                            </label>
                          )}
                        </div>

                        {boardChoice === 'Other' && (
                          <label className="block space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">School (optional)</span>
                            <input
                              type="text"
                              value={school}
                              onChange={(e) => setSchool(e.target.value)}
                              placeholder="School or academy name"
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                          </label>
                        )}
                      </div>
                    )}

                    {/* STEP 2: Subject Personalization */}
                    {step === 1 && (
                      <div className="space-y-6">
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-300">
                              Your Subjects for Class {studentClass} ({resolvedBoard}){' '}
                              <span className="text-white">*</span>
                            </span>
                            <span className="text-[11px] text-zinc-500">
                              Editable starter list — keep only what you study
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {allSubjectChoices.map((subName) => {
                              const selected = selectedSubjectNames.includes(subName);
                              return (
                                <button
                                  key={subName}
                                  type="button"
                                  onClick={() => toggleSubject(subName)}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                    selected
                                      ? 'border-white bg-white text-black'
                                      : 'border-white/14 bg-black text-zinc-400 hover:border-white/35 hover:text-white'
                                  }`}
                                >
                                  {selected && <Check className="h-3 w-3" />}
                                  <span>{subName}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex gap-2 pt-1">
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
                              placeholder="Add custom subject (e.g., Accountancy, Hindi, History)"
                              className="flex-1 rounded-xl border border-white/15 bg-black px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleAddCustomSubject}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white hover:text-black transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">Favourite Subject</span>
                            <select
                              value={favouriteSubject}
                              onChange={(e) => setFavouriteSubject(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black px-3 py-2.5 text-xs text-white focus:border-white focus:outline-none"
                            >
                              <option value="">Choose (optional)</option>
                              {selectedSubjectNames.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">Most Difficult Subject</span>
                            <select
                              value={mostDifficultSubject}
                              onChange={(e) => setMostDifficultSubject(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black px-3 py-2.5 text-xs text-white focus:border-white focus:outline-none"
                            >
                              <option value="">Choose (optional)</option>
                              {selectedSubjectNames.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">Priority to Improve</span>
                            <select
                              value={subjectToImprove}
                              onChange={(e) => setSubjectToImprove(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black px-3 py-2.5 text-xs text-white focus:border-white focus:outline-none"
                            >
                              <option value="">Choose (optional)</option>
                              {selectedSubjectNames.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        {selectedSubjectNames.length > 0 && (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="rounded-2xl border border-white/10 bg-black p-4 space-y-2.5">
                              <p className="text-xs font-semibold text-white">Strong Subjects</p>
                              <div className="flex flex-wrap gap-1.5">
                                {selectedSubjectNames.map((sub) => {
                                  const active = strongSubjects.includes(sub);
                                  return (
                                    <button
                                      key={sub}
                                      type="button"
                                      onClick={() => toggleInList(strongSubjects, setStrongSubjects, sub)}
                                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                                        active
                                          ? 'border-white bg-white text-black'
                                          : 'border-white/12 text-zinc-400 hover:border-white/35 hover:text-white'
                                      }`}
                                    >
                                      {sub}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="rounded-2xl border border-white/10 bg-black p-4 space-y-2.5">
                              <p className="text-xs font-semibold text-white">Needs Extra Focus</p>
                              <div className="flex flex-wrap gap-1.5">
                                {selectedSubjectNames.map((sub) => {
                                  const active = weakSubjects.includes(sub);
                                  return (
                                    <button
                                      key={sub}
                                      type="button"
                                      onClick={() => toggleInList(weakSubjects, setWeakSubjects, sub)}
                                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                                        active
                                          ? 'border-white bg-white text-black'
                                          : 'border-white/12 text-zinc-400 hover:border-white/35 hover:text-white'
                                      }`}
                                    >
                                      {sub}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          {/* Strongest topics */}
                          <div className="space-y-2">
                            <span className="text-xs font-medium text-zinc-300">Strongest Topics</span>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={strongTopicInput}
                                onChange={(e) => setStrongTopicInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addChip(strongTopicInput, strongTopics, setStrongTopics, () => setStrongTopicInput(''));
                                  }
                                }}
                                placeholder="Add topic..."
                                className="flex-1 min-w-0 rounded-xl border border-white/15 bg-black px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => addChip(strongTopicInput, strongTopics, setStrongTopics, () => setStrongTopicInput(''))}
                                className="rounded-xl border border-white/20 px-2.5 text-zinc-200 hover:bg-white hover:text-black"
                                aria-label="Add strong topic"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {strongTopics.map((item) => (
                                <span
                                  key={item}
                                  className="inline-flex items-center gap-1 rounded-full border border-white/18 bg-zinc-900 px-2.5 py-0.5 text-[11px] text-zinc-200"
                                >
                                  <span>{item}</span>
                                  <button
                                    type="button"
                                    onClick={() => setStrongTopics((p) => p.filter((x) => x !== item))}
                                    aria-label={`Remove ${item}`}
                                    className="text-zinc-500 hover:text-white"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Struggling topics */}
                          <div className="space-y-2">
                            <span className="text-xs font-medium text-zinc-300">Struggling Topics</span>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={strugglingTopicInput}
                                onChange={(e) => setStrugglingTopicInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () => setStrugglingTopicInput(''));
                                  }
                                }}
                                placeholder="Add topic..."
                                className="flex-1 min-w-0 rounded-xl border border-white/15 bg-black px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => addChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () => setStrugglingTopicInput(''))}
                                className="rounded-xl border border-white/20 px-2.5 text-zinc-200 hover:bg-white hover:text-black"
                                aria-label="Add struggling topic"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {strugglingTopics.map((item) => (
                                <span
                                  key={item}
                                  className="inline-flex items-center gap-1 rounded-full border border-white/18 bg-zinc-900 px-2.5 py-0.5 text-[11px] text-zinc-200"
                                >
                                  <span>{item}</span>
                                  <button
                                    type="button"
                                    onClick={() => setStrugglingTopics((p) => p.filter((x) => x !== item))}
                                    aria-label={`Remove ${item}`}
                                    className="text-zinc-500 hover:text-white"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Difficult chapters */}
                          <div className="space-y-2">
                            <span className="text-xs font-medium text-zinc-300">Difficult Chapters</span>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={difficultChapterInput}
                                onChange={(e) => setDifficultChapterInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addChip(difficultChapterInput, difficultChaptersList, setDifficultChaptersList, () => setDifficultChapterInput(''));
                                  }
                                }}
                                placeholder="Add chapter..."
                                className="flex-1 min-w-0 rounded-xl border border-white/15 bg-black px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => addChip(difficultChapterInput, difficultChaptersList, setDifficultChaptersList, () => setDifficultChapterInput(''))}
                                className="rounded-xl border border-white/20 px-2.5 text-zinc-200 hover:bg-white hover:text-black"
                                aria-label="Add difficult chapter"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {difficultChaptersList.map((item) => (
                                <span
                                  key={item}
                                  className="inline-flex items-center gap-1 rounded-full border border-white/18 bg-zinc-900 px-2.5 py-0.5 text-[11px] text-zinc-200"
                                >
                                  <span>{item}</span>
                                  <button
                                    type="button"
                                    onClick={() => setDifficultChaptersList((p) => p.filter((x) => x !== item))}
                                    aria-label={`Remove ${item}`}
                                    className="text-zinc-500 hover:text-white"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STEP 3: Academic Goals */}
                    {step === 2 && (
                      <div className="space-y-4">
                        <label className="block space-y-1.5 text-xs">
                          <span className="font-medium text-zinc-300">Academic Goals</span>
                          <textarea
                            rows={3}
                            value={academicGoals}
                            onChange={(e) => setAcademicGoals(e.target.value)}
                            placeholder="e.g., Build consistent daily study habits, strengthen core concepts, and stay ahead of weekly tests."
                            className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                          />
                        </label>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">Target Exams (optional)</span>
                            <input
                              type="text"
                              value={targetExaminations}
                              onChange={(e) => setTargetExaminations(e.target.value)}
                              placeholder="e.g., Board Exams, Olympiad, JEE, NEET, CUET"
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                          </label>

                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">Career Aspirations (optional)</span>
                            <input
                              type="text"
                              value={careerAspirations}
                              onChange={(e) => setCareerAspirations(e.target.value)}
                              placeholder="e.g., Engineering, Medicine, Economics, Design"
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                          </label>
                        </div>

                        <label className="block space-y-1.5 text-xs">
                          <span className="font-medium text-zinc-300">Current Performance Note (optional)</span>
                          <textarea
                            rows={2}
                            value={currentPerformance}
                            onChange={(e) => setCurrentPerformance(e.target.value)}
                            placeholder="Share a quick snapshot of where you stand right now (e.g., steady in theory, need practice in numericals)."
                            className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                          />
                        </label>
                      </div>
                    )}

                    {/* STEP 4: Study Habits & Schedule */}
                    {step === 3 && (
                      <div className="space-y-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">
                              Daily Study Hours <span className="text-white">*</span>
                            </span>
                            <input
                              type="number"
                              step="0.5"
                              min="0.5"
                              max="16"
                              value={dailyAvailableHours}
                              onChange={(e) => setDailyAvailableHours(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white font-mono focus:border-white focus:outline-none"
                            />
                          </label>

                          <label className="space-y-1.5 text-xs">
                            <span className="font-medium text-zinc-300">
                              Weekly Study Goal Hours <span className="text-white">*</span>
                            </span>
                            <input
                              type="number"
                              step="1"
                              min="1"
                              max="100"
                              value={weeklyGoalHours}
                              onChange={(e) => setWeeklyGoalHours(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white font-mono focus:border-white focus:outline-none"
                            />
                          </label>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-medium text-zinc-300">Preferred Study Timings</span>
                          <div className="flex flex-wrap gap-2">
                            {STUDY_TIME_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setPreferredStudyTimings(preset)}
                                className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                                  preferredStudyTimings === preset
                                    ? 'border-white bg-white text-black'
                                    : 'border-white/14 bg-black text-zinc-400 hover:border-white/35 hover:text-white'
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
                            placeholder="Or describe your own rhythm..."
                            className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="rounded-2xl border border-white/10 bg-black p-4 space-y-3">
                            <p className="text-xs font-semibold text-white">School Timings</p>
                            <div className="grid grid-cols-2 gap-2.5">
                              <label className="space-y-1 text-[11px] text-zinc-400">
                                <span>Start</span>
                                <input
                                  type="time"
                                  value={schoolStartTime}
                                  onChange={(e) => setSchoolStartTime(e.target.value)}
                                  className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                                />
                              </label>
                              <label className="space-y-1 text-[11px] text-zinc-400">
                                <span>End</span>
                                <input
                                  type="time"
                                  value={schoolEndTime}
                                  onChange={(e) => setSchoolEndTime(e.target.value)}
                                  className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                                />
                              </label>
                            </div>
                          </div>

                          <div className="rounded-2xl border border-white/10 bg-black p-4 space-y-3">
                            <p className="text-xs font-semibold text-white">Sleep Schedule</p>
                            <div className="grid grid-cols-2 gap-2.5">
                              <label className="space-y-1 text-[11px] text-zinc-400">
                                <span>Bedtime</span>
                                <input
                                  type="time"
                                  value={sleepStartTime}
                                  onChange={(e) => setSleepStartTime(e.target.value)}
                                  className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                                />
                              </label>
                              <label className="space-y-1 text-[11px] text-zinc-400">
                                <span>Wake up</span>
                                <input
                                  type="time"
                                  value={sleepEndTime}
                                  onChange={(e) => setSleepEndTime(e.target.value)}
                                  className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                                />
                              </label>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-black p-4 space-y-3">
                          <label className="flex items-center justify-between gap-2 text-xs font-semibold text-white cursor-pointer">
                            <span>Do you attend tuition / coaching classes?</span>
                            <input
                              type="checkbox"
                              checked={hasTuition}
                              onChange={(e) => setHasTuition(e.target.checked)}
                              className="h-4 w-4 accent-white"
                            />
                          </label>
                          {hasTuition && (
                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                              <label className="space-y-1 text-[11px] text-zinc-400">
                                <span>Tuition Start</span>
                                <input
                                  type="time"
                                  value={tuitionStartTime}
                                  onChange={(e) => setTuitionStartTime(e.target.value)}
                                  className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                                />
                              </label>
                              <label className="space-y-1 text-[11px] text-zinc-400">
                                <span>Tuition End</span>
                                <input
                                  type="time"
                                  value={tuitionEndTime}
                                  onChange={(e) => setTuitionEndTime(e.target.value)}
                                  className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        <label className="block space-y-1.5 text-xs">
                          <span className="font-medium text-zinc-300">Next Examinations / Exam Countdown Note (optional)</span>
                          <input
                            type="text"
                            value={upcomingExamsNote}
                            onChange={(e) => setUpcomingExamsNote(e.target.value)}
                            placeholder="e.g., Unit tests in 3 weeks, Half-yearly in September"
                            className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                          />
                        </label>
                      </div>
                    )}

                    {/* STEP 5: Learning Preferences */}
                    {step === 4 && (
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <span className="text-xs font-medium text-zinc-300">
                            Preferred Language <span className="text-white">*</span>
                          </span>
                          <div className="grid grid-cols-3 gap-2.5">
                            {(['English', 'Hindi', 'Hinglish'] as const).map((lang) => (
                              <button
                                key={lang}
                                type="button"
                                onClick={() => setLanguage(lang)}
                                className={`rounded-xl border py-3 text-xs font-semibold transition-colors ${
                                  language === lang
                                    ? 'border-white bg-white text-black'
                                    : 'border-white/14 bg-black text-zinc-300 hover:border-white/35 hover:text-white'
                                }`}
                              >
                                {lang}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-medium text-zinc-300">Explanation Style</span>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {EXPLANATION_STYLES.map((style) => {
                              const active = preferredExplanationStyle === style.id;
                              return (
                                <button
                                  key={style.id}
                                  type="button"
                                  onClick={() => setPreferredExplanationStyle(style.id)}
                                  className={`rounded-2xl border p-3.5 text-left transition-colors ${
                                    active
                                      ? 'border-white bg-white text-black'
                                      : 'border-white/12 bg-black text-zinc-300 hover:border-white/35 hover:text-white'
                                  }`}
                                >
                                  <p className="text-xs font-semibold">{style.label}</p>
                                  <p className={`mt-1 text-[11px] ${active ? 'text-zinc-700' : 'text-zinc-500'}`}>
                                    {style.desc}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-medium text-zinc-300">
                            Preferred Learning Formats <span className="text-white">*</span>
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {LEARNING_FORMATS.map((fmt) => {
                              const active = learningFormats.includes(fmt.id);
                              return (
                                <button
                                  key={fmt.id}
                                  type="button"
                                  onClick={() => {
                                    setLearningFormats((prev) =>
                                      prev.includes(fmt.id)
                                        ? prev.filter((x) => x !== fmt.id)
                                        : [...prev, fmt.id]
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                    active
                                      ? 'border-white bg-white text-black'
                                      : 'border-white/14 bg-black text-zinc-400 hover:border-white/35 hover:text-white'
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                  <span>{fmt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <label className="block space-y-1.5 text-xs">
                          <span className="font-medium text-zinc-300">Additional Learning Preferences (optional)</span>
                          <input
                            type="text"
                            value={studyPreferences}
                            onChange={(e) => setStudyPreferences(e.target.value)}
                            placeholder="e.g., 45-min focus blocks with short summary cards"
                            className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                          />
                        </label>

                        <div className="space-y-2.5">
                          <span className="text-xs font-medium text-zinc-300">Study Challenges</span>
                          <div className="flex flex-wrap gap-1.5">
                            {CHALLENGE_PRESETS.map((ch) => {
                              const active = studyChallenges.includes(ch);
                              return (
                                <button
                                  key={ch}
                                  type="button"
                                  onClick={() => toggleInList(studyChallenges, setStudyChallenges, ch)}
                                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                                    active
                                      ? 'border-white bg-white text-black'
                                      : 'border-white/12 bg-black text-zinc-400 hover:border-white/35 hover:text-white'
                                  }`}
                                >
                                  {ch}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={customChallengeInput}
                              onChange={(e) => setCustomChallengeInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addChip(customChallengeInput, studyChallenges, setStudyChallenges, () =>
                                    setCustomChallengeInput('')
                                  );
                                }
                              }}
                              placeholder="Add another challenge..."
                              className="flex-1 rounded-xl border border-white/15 bg-black px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                addChip(customChallengeInput, studyChallenges, setStudyChallenges, () =>
                                  setCustomChallengeInput('')
                                )
                              }
                              className="rounded-xl border border-white/20 px-3 text-xs text-zinc-200 hover:bg-white hover:text-black"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STEP 6: Review & Save */}
                    {step === 5 && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                          <div className="rounded-2xl border border-white/12 bg-black p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">Identity</span>
                              <button
                                type="button"
                                onClick={() => goToStep(0)}
                                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
                              >
                                <Edit3 className="h-3 w-3" /> Edit
                              </button>
                            </div>
                            <p className="text-zinc-300">
                              <strong className="text-white">{name || 'Student'}</strong>
                              {preferredName.trim() && preferredName.trim() !== name.trim()
                                ? ` (“${preferredName.trim()}”)`
                                : ''}
                            </p>
                            <p className="text-zinc-400">
                              Class {studentClass} · {resolvedBoard} · {academicSession}
                              {age ? ` · Age ${age}` : ''}
                            </p>
                            {school && <p className="text-zinc-500">{school}</p>}
                            {authUser?.email && (
                              <p className="font-mono text-[11px] text-zinc-500">{authUser.email}</p>
                            )}
                          </div>

                          <div className="rounded-2xl border border-white/12 bg-black p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">Subjects</span>
                              <button
                                type="button"
                                onClick={() => goToStep(1)}
                                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
                              >
                                <Edit3 className="h-3 w-3" /> Edit
                              </button>
                            </div>
                            <p className="text-zinc-300">{selectedSubjectNames.join(', ')}</p>
                            <p className="text-zinc-400">
                              Favourite: {favouriteSubject || '—'} · Focus: {subjectToImprove || mostDifficultSubject || '—'}
                            </p>
                            {difficultChaptersList.length > 0 && (
                              <p className="text-zinc-500">
                                Difficult chapters: {difficultChaptersList.join(', ')}
                              </p>
                            )}
                          </div>

                          <div className="rounded-2xl border border-white/12 bg-black p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">Goals &amp; Schedule</span>
                              <button
                                type="button"
                                onClick={() => goToStep(3)}
                                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
                              >
                                <Edit3 className="h-3 w-3" /> Edit
                              </button>
                            </div>
                            <p className="text-zinc-300">
                              {dailyAvailableHours}h/day · {weeklyGoalHours}h/week goal
                            </p>
                            <p className="text-zinc-400">
                              School: {formatTimeRange(schoolStartTime, schoolEndTime) || '—'}
                              {hasTuition ? ` · Tuition: ${formatTimeRange(tuitionStartTime, tuitionEndTime)}` : ''}
                            </p>
                            {academicGoals && <p className="text-zinc-500 line-clamp-2">{academicGoals}</p>}
                          </div>

                          <div className="rounded-2xl border border-white/12 bg-black p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">Learning Preferences</span>
                              <button
                                type="button"
                                onClick={() => goToStep(4)}
                                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
                              >
                                <Edit3 className="h-3 w-3" /> Edit
                              </button>
                            </div>
                            <p className="text-zinc-300">
                              {language} · {EXPLANATION_STYLES.find((s) => s.id === preferredExplanationStyle)?.label}
                            </p>
                            <p className="text-zinc-400">
                              Formats: {learningFormats.join(', ') || '—'}
                            </p>
                            {studyChallenges.length > 0 && (
                              <p className="text-zinc-500">
                                Challenges: {studyChallenges.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Honest Storage Disclosure */}
                        <div className="flex items-start gap-2.5 rounded-2xl border border-white/12 bg-black/70 p-4 text-xs text-zinc-400">
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                          <p className="leading-relaxed">
                            {authUser ? (
                              <>
                                <strong className="text-white">Account Profile Scope:</strong> Your profile and onboarding completion are saved under your signed-in Google account ID in this browser so you won’t be asked to repeat setup here. Cloud cross-device sync is not enabled yet.
                              </>
                            ) : (
                              <>
                                <strong className="text-white">Guest Session Notice:</strong> Guest data is stored locally in this browser and will not automatically transfer across devices. Your existing local study history is preserved, and each new guest session starts with this quick setup.
                              </>
                            )}
                          </p>
                        </div>

                        {/* Optional AI Starter Strategy */}
                        {profile.aiEnabled && aiStatus.configured && (
                          <div className="rounded-2xl border border-white/15 bg-zinc-900/60 p-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 font-semibold text-white">
                                <Bot className="h-4 w-4" />
                                <span>Optional AI Starter Study Strategy</span>
                              </div>
                              {!aiProposal && !aiLoading && (
                                <button
                                  type="button"
                                  onClick={runAIAnalysis}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white hover:text-black transition-colors"
                                >
                                  <Sparkles className="h-3.5 w-3.5" />
                                  <span>Generate Strategy</span>
                                </button>
                              )}
                            </div>

                            {aiLoading && (
                              <div className="flex items-center gap-2 text-zinc-300">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Drafting recommendations from your schedule &amp; goals...</span>
                              </div>
                            )}

                            {aiError && <p className="text-amber-300">{aiError}</p>}

                            {aiProposal && (
                              <div className="space-y-1.5 text-zinc-300">
                                <p>{aiProposal.interpretedGoal}</p>
                                <p className="text-[11px] text-zinc-500">
                                  Suggested weekly goal: <strong className="text-white">{aiProposal.recommendedWeeklyHours}h</strong> ·{' '}
                                  {aiProposal.starterPlan.length} starter planner task(s) ready to add.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Navigation footer */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    disabled={step === 0}
                    onClick={() => goToStep(Math.max(0, step - 1))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-transparent px-5 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-white hover:text-white disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>

                  {step < STEP_META.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-black transition-all hover:bg-zinc-200"
                    >
                      <span>Continue</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {aiProposal && (
                        <button
                          type="button"
                          onClick={() => handleSaveProfile(false)}
                          className="rounded-full border border-white/20 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:border-white hover:text-white"
                        >
                          Save Profile Only
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSaveProfile(Boolean(aiProposal))}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-black transition-all hover:bg-zinc-200"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {onboardingMode === 'edit' ? 'Save Learning Profile' : 'Create My Learning Profile'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </main>

        <footer className="text-center text-[11px] text-zinc-600">
          StudySprint · Personalized Student Workspace · Your answers can be updated anytime in Profile
        </footer>
      </div>
    </div>
  );
};
