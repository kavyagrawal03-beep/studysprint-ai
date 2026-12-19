import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Archive,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Camera,
  Check,
  Clock,
  Edit3,
  Flame,
  GraduationCap,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  TrendingUp,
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
import { addDays, formatDateShort, formatHoursDecimal, formatMinutes, getTodayStr } from '../utils/date';
import { DEFAULT_AVATAR_CONFIG } from '../utils/storage';
import { AvatarCreator, StudentAvatar } from '../components/AvatarCreator';
import { BrandMark } from '../components/BrandMark';

const COLOR_PRESETS = [
  '#285A9B',
  '#3B82F6',
  '#0E7490',
  '#1E7E5A',
  '#6D28D9',
  '#B46914',
  '#B9382C',
  '#475569',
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

function compressImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const ProfilePage: React.FC = () => {
  const {
    guestId,
    profile,
    updateProfile,
    subjects,
    subjectStats,
    strongestSubject,
    weakestSubjects,
    studyLogs,
    exams,
    focusSessions,
    dailyQuizAttempts,
    dsaProgress,
    studyStreak,
    revisionStreak,
    weeklyProgress,
    badges,
    addSubject,
    updateSubject,
    deleteSubject,
    addPlannerTask,
    setOnboardingOpen,
    setActiveSection,
    aiStatus,
    pushToast,
  } = useStudy();

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [editing, setEditing] = useState(false);
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Editable form state synced with saved profile
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>({
    ...DEFAULT_AVATAR_CONFIG,
    ...(profile.avatarConfig || {}),
  });
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(profile.avatarDataUrl);
  const [name, setName] = useState(profile.name);
  const [preferredName, setPreferredName] = useState(profile.preferredName || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [studentClass, setStudentClass] = useState(profile.studentClass);
  const [board, setBoard] = useState(profile.board);
  const [school, setSchool] = useState(profile.school);
  const [academicSession, setAcademicSession] = useState(profile.academicSession || '2026–27');
  const [language, setLanguage] = useState<'English' | 'Hindi' | 'Hinglish'>(profile.language);

  const [favouriteSubject, setFavouriteSubject] = useState(profile.favouriteSubject || '');
  const [mostDifficultSubject, setMostDifficultSubject] = useState(profile.mostDifficultSubject || '');
  const [subjectToImprove, setSubjectToImprove] = useState(profile.subjectToImprove || '');
  const [strongTopics, setStrongTopics] = useState<string[]>(profile.strongTopics || []);
  const [strongTopicInput, setStrongTopicInput] = useState('');
  const [strugglingTopics, setStrugglingTopics] = useState<string[]>(profile.strugglingTopics || []);
  const [strugglingTopicInput, setStrugglingTopicInput] = useState('');
  const [strongSubjects, setStrongSubjects] = useState<string[]>(profile.strongSubjects);
  const [weakSubjects, setWeakSubjects] = useState<string[]>(profile.weakSubjects);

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

  // Sync draft fields when profile changes externally while not editing
  const resetDraftFromProfile = () => {
    setAvatarConfig({ ...DEFAULT_AVATAR_CONFIG, ...(profile.avatarConfig || {}) });
    setAvatarDataUrl(profile.avatarDataUrl);
    setName(profile.name);
    setPreferredName(profile.preferredName || '');
    setBio(profile.bio || '');
    setAge(profile.age ? String(profile.age) : '');
    setStudentClass(profile.studentClass);
    setBoard(profile.board);
    setSchool(profile.school);
    setAcademicSession(profile.academicSession || '2026–27');
    setLanguage(profile.language);
    setFavouriteSubject(profile.favouriteSubject || '');
    setMostDifficultSubject(profile.mostDifficultSubject || '');
    setSubjectToImprove(profile.subjectToImprove || '');
    setStrongTopics(profile.strongTopics || []);
    setStrugglingTopics(profile.strugglingTopics || []);
    setStrongSubjects(profile.strongSubjects);
    setWeakSubjects(profile.weakSubjects);
    setAcademicGoals(profile.academicGoals);
    setTargetExaminations(profile.targetExaminations);
    setCareerAspirations(profile.careerAspirations);
    setCurrentPerformance(profile.currentPerformance);
    setDailyAvailableHours(String(profile.dailyAvailableHours));
    setWeeklyGoalHours(String(profile.weeklyGoalHours));
    setPreferredStudyTimings(profile.preferredStudyTimings);
    setSchoolTimings(profile.schoolTimings || '');
    setTuitionTimings(profile.tuitionTimings || '');
    setSleepTimings(profile.sleepTimings || '');
    setDifficultChapters(profile.difficultChapters || '');
    setUpcomingExamsNote(profile.upcomingExamsNote);
    setPreferredExplanationStyle(profile.preferredExplanationStyle || 'step_by_step');
    setLearningFormats(profile.learningFormats || ['examples', 'step-by-step']);
    setStudyPreferences(profile.studyPreferences);
    setPersonalChallenges(profile.personalChallenges);
    setFormError(null);
  };

  useEffect(() => {
    if (!editing) {
      resetDraftFromProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  // AI Strategy re-analysis state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pendingAIProposal, setPendingAIProposal] = useState<AIOnboardingAnalysis | null>(null);

  // Subject manager state
  const [newSubName, setNewSubName] = useState('');
  const [newSubColor, setNewSubColor] = useState(COLOR_PRESETS[0]);
  const [newSubPriority, setNewSubPriority] = useState<SubjectPriority>('medium');
  const [newSubTopics, setNewSubTopics] = useState('');
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);

  // Real computed statistics (zero fake numbers)
  const totalStudyMinutes = useMemo(
    () => studyLogs.reduce((sum, entry) => sum + entry.minutes, 0),
    [studyLogs]
  );

  const avgConfidence = useMemo(() => {
    const rated = studyLogs.filter((l) => typeof l.confidence === 'number' && l.confidence > 0);
    if (rated.length === 0) return null;
    return Number((rated.reduce((s, l) => s + l.confidence, 0) / rated.length).toFixed(1));
  }, [studyLogs]);

  const completedExamsCount = useMemo(
    () => exams.reduce((acc, ex) => acc + ex.attempts.length, 0),
    [exams]
  );

  const solvedDsaCount = useMemo(
    () => dsaProgress.reduce((acc, mod) => acc + (mod.solvedExercises?.length || 0), 0),
    [dsaProgress]
  );

  const totalXp = useMemo(() => {
    const logXp = studyLogs.reduce((acc, l) => acc + Math.max(10, Math.round(l.minutes * 0.5)), 0);
    const focusXp = focusSessions.filter((f) => f.mode === 'focus').length * 25;
    const examXp = completedExamsCount * 60 + dailyQuizAttempts.length * 35;
    const dsaXp = solvedDsaCount * 30;
    return logXp + focusXp + examXp + dsaXp;
  }, [studyLogs, focusSessions, completedExamsCount, dailyQuizAttempts.length, solvedDsaCount]);

  const scholarLevel = Math.max(1, Math.floor(totalXp / 250) + 1);
  const xpProgressPct = Math.round(((totalXp % 250) / 250) * 100);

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

  const recentActivity = useMemo(
    () =>
      [...studyLogs]
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 5),
    [studyLogs]
  );

  const subjectNameMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  // Real profile completion percentage
  const profileCompletion = useMemo(() => {
    const checks = [
      Boolean(profile.name?.trim() && profile.name !== 'Student'),
      Boolean(profile.bio?.trim()),
      Boolean(profile.studentClass),
      Boolean(profile.board?.trim()),
      Boolean(profile.school?.trim()),
      Boolean(profile.academicSession?.trim()),
      Boolean(profile.favouriteSubject?.trim()),
      Boolean(profile.academicGoals?.trim()),
      Boolean(profile.preferredStudyTimings?.trim()),
      Boolean(profile.targetExaminations?.trim() || profile.upcomingExamsNote?.trim()),
    ];
    const completed = checks.filter(Boolean).length;
    return {
      completed,
      total: checks.length,
      pct: Math.round((completed / checks.length) * 100),
    };
  }, [profile]);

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

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('error', 'Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      pushToast('error', 'Image is too large. Please pick a file under 8 MB.');
      return;
    }
    setPhotoUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 256);
      setAvatarDataUrl(dataUrl);
      updateProfile({ avatarDataUrl: dataUrl });
      pushToast('success', 'Profile photo saved locally');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setPhotoUploading(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = () => {
    setAvatarDataUrl(undefined);
    updateProfile({ avatarDataUrl: undefined });
    pushToast('info', 'Reverted to custom avatar');
  };

  const handleSaveAvatar = () => {
    setAvatarDataUrl(undefined);
    updateProfile({
      avatarConfig,
      avatarDataUrl: undefined,
      avatarId: avatarConfig.avatarTheme || profile.avatarId,
      preferredName: preferredName.trim(),
    });
    setAvatarStudioOpen(false);
    pushToast('success', 'Custom student avatar saved');
  };

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanedName = name.trim();
    if (!cleanedName) {
      setFormError('Please enter your full name before saving.');
      return;
    }
    const daily = Number(dailyAvailableHours);
    const weekly = Number(weeklyGoalHours);
    if (!Number.isFinite(daily) || daily < 0.5 || daily > 16) {
      setFormError('Daily study target must be between 0.5 and 16 hours.');
      return;
    }
    if (!Number.isFinite(weekly) || weekly < 1 || weekly > 100) {
      setFormError('Weekly study goal must be between 1 and 100 hours.');
      return;
    }
    const parsedAge = age.trim() ? Number(age) : undefined;
    if (age.trim() && (!Number.isFinite(parsedAge) || (parsedAge as number) < 8 || (parsedAge as number) > 25)) {
      setFormError('Age must be between 8 and 25 (or leave blank).');
      return;
    }
    setFormError(null);
    updateProfile({
      name: cleanedName,
      preferredName: preferredName.trim(),
      bio: bio.trim(),
      age: parsedAge ? Math.round(parsedAge) : undefined,
      studentClass,
      board: board.trim() || 'CBSE',
      school: school.trim(),
      schoolName: school.trim() || profile.schoolName,
      academicSession: academicSession.trim() || '2026–27',
      avatarConfig,
      avatarDataUrl,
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
    setEditing(false);
    pushToast('success', 'Student profile saved locally');
  };

  const handleCancelEdit = () => {
    resetDraftFromProfile();
    setEditing(false);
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
          name: profile.name || 'Student',
          preferredName: profile.preferredName || profile.name || 'Student',
          age: profile.age,
          class: profile.studentClass,
          board: profile.board,
          academicYear: profile.academicSession,
          academicGoals: profile.academicGoals,
          targetExaminations: profile.targetExaminations,
          careerAspirations: profile.careerAspirations,
          favouriteSubject: profile.favouriteSubject,
          mostDifficultSubject: profile.mostDifficultSubject,
          subjectToImprove: profile.subjectToImprove,
          strongTopics: profile.strongTopics,
          strugglingTopics: profile.strugglingTopics,
          strongSubjects: profile.strongSubjects,
          weakSubjects: profile.weakSubjects,
          currentPerformance: profile.currentPerformance,
          dailyAvailableHours: profile.dailyAvailableHours || 2.5,
          preferredStudyTimings: profile.preferredStudyTimings,
          upcomingExamsNote: profile.upcomingExamsNote,
          preferredExplanationStyle: profile.preferredExplanationStyle,
          preferredLanguage: profile.language,
          learningFormats: profile.learningFormats,
          studyPreferences: profile.studyPreferences,
          personalChallenges: profile.personalChallenges,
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
  const shownName = profile.preferredName?.trim() || profile.name?.trim() || 'Student';
  const explanationLabel =
    EXPLANATION_OPTIONS.find((o) => o.id === (profile.preferredExplanationStyle || 'step_by_step'))?.label ||
    'Step-by-step';

  return (
    <div className="space-y-6 ss-enter">
      {/* A. Premium Student Profile Header + In-App Student Identity Card */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Profile Header Card */}
        <div className="ss-card rounded-2xl p-6 sm:p-7 xl:col-span-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col sm:flex-row items-start gap-5 min-w-0">
              {/* Avatar / Photo Upload */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="relative shrink-0"
              >
                <StudentAvatar
                  config={avatarConfig}
                  imageUrl={editing ? avatarDataUrl : profile.avatarDataUrl}
                  name={shownName}
                  size={88}
                />
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  aria-label="Upload profile photo"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={photoUploading}
                  title="Upload profile photo"
                  aria-label="Upload profile photo"
                  className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm transition-colors hover:bg-[var(--accent-soft)] disabled:opacity-50"
                >
                  {photoUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                </button>
              </motion.div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                    Local Profile
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">Stored in your browser</span>
                </div>

                <h2 className="font-editorial text-[26px] sm:text-[30px] font-medium leading-tight tracking-[-0.025em] text-[var(--text-primary)] truncate">
                  {profile.name || 'Student'}
                </h2>

                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Class {profile.studentClass} · {profile.board} · {profile.academicSession || '2026–27'}
                  {profile.school ? ` · ${profile.school}` : ''}
                </p>

                <p className="pt-1 text-[13px] leading-relaxed text-[var(--text-secondary)] max-w-xl">
                  {profile.bio?.trim()
                    ? profile.bio
                    : 'Add a short learning introduction to personalize your StudySprint profile and workspace.'}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  <button
                    type="button"
                    onClick={() => setAvatarStudioOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline underline-offset-2"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>{avatarStudioOpen ? 'Hide Avatar Studio' : 'Customize Avatar'}</span>
                  </button>
                  {profile.avatarDataUrl && (
                    <>
                      <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--color-error)]"
                      >
                        Remove Photo
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!editing ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveProfile()}
                    className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save Changes</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setOnboardingOpen(true)}
                className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <UserCheck className="h-3.5 w-3.5 text-[var(--color-success)]" />
                <span>Guided Setup</span>
              </button>
              <button
                type="button"
                onClick={handleReanalyzeWithAI}
                disabled={aiLoading || !profile.aiEnabled || !aiStatus.configured}
                className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                <span>AI Strategy</span>
              </button>
            </div>
          </div>

          {/* Profile Completion Indicator */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">Profile Completion</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--accent-primary)]">
                  {profileCompletion.pct}%
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                {profileCompletion.completed} of {profileCompletion.total} identity, academic, and goal details completed
              </p>
            </div>
            <div className="h-2 w-full sm:w-52 overflow-hidden rounded-full bg-[var(--border-hairline)] shrink-0">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${profileCompletion.pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* B. In-App Student Identity Card (Clearly labeled unofficial) */}
        <div className="xl:col-span-4 rounded-2xl bg-[#285A9B] p-6 text-white shadow-sm flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BrandMark size={30} variant="white" />
              <div className="leading-none">
                <p className="font-display text-sm font-bold tracking-[-0.02em]">StudySprint</p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/75">
                  In-App Learning Card
                </p>
              </div>
            </div>
            <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white/90">
              Unofficial
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="rounded-2xl bg-white/15 p-0.5 shrink-0">
              <StudentAvatar
                config={avatarConfig}
                imageUrl={profile.avatarDataUrl}
                name={shownName}
                size={60}
                showFrameBorder={false}
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold leading-snug truncate">
                {profile.name || 'Student'}
              </p>
              <p className="text-xs text-white/85 truncate">
                Class {profile.studentClass} · {profile.board}
              </p>
              <p className="text-[11px] text-white/70 truncate">
                {profile.school ? profile.school : `Session ${profile.academicSession || '2026–27'}`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/10 p-3 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/70">Academic Year</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums">
                {profile.academicSession || '2026–27'}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/70">Learning Level</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums">
                LVL {scholarLevel} · {totalXp} XP
              </p>
            </div>
            <div className="col-span-2 pt-0.5">
              <div className="flex items-center justify-between text-[10px] text-white/75 mb-1">
                <span>Next level progress</span>
                <span className="font-mono tabular-nums">{xpProgressPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-300"
                  style={{ width: `${xpProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10.5px] text-white/70">
            <span className="font-mono truncate">ID: {guestId}</span>
            <span className="shrink-0">Not an official school ID</span>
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
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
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

      {/* C. Real Learning Statistics Grid */}
      <section aria-label="Learning statistics" className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 xl:grid-cols-7">
        <div className="ss-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Total Hours</span>
            <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {formatHoursDecimal(totalStudyMinutes)}h
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {formatMinutes(totalStudyMinutes)}
          </p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Sessions</span>
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {studyLogs.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Completed logs</p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Rev Streak</span>
            <Flame className="h-3.5 w-3.5 text-[var(--color-warning)]" />
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {revisionStreak}d
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            Study streak: {studyStreak}d
          </p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Weekly Goal</span>
            <TrendingUp className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {weeklyProgress.percentage}%
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {weeklyProgress.completedHours.toFixed(1)} / {weeklyProgress.targetHours.toFixed(1)}h
          </p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Confidence</span>
            <BarChart3 className="h-3.5 w-3.5 text-[var(--color-success)]" />
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {avgConfidence !== null ? `${avgConfidence}/5` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Avg rating</p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Strongest</span>
            <Award className="h-3.5 w-3.5 text-[var(--color-success)]" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)] truncate">
            {strongestSubject ? strongestSubject.subject.name : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {strongestSubject ? `${strongestSubject.averageConfidence}/5 conf` : 'Log more data'}
          </p>
        </div>

        <div className="ss-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Needs Focus</span>
            <Target className="h-3.5 w-3.5 text-[var(--color-warning)]" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)] truncate">
            {weakestSubjects.sufficientData ? weakestSubjects.tiedSubjects[0]?.subject.name || '—' : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {weakestSubjects.sufficientData
              ? `${weakestSubjects.lowestConfidence}/5 conf`
              : testPerformance.averagePercent !== null
                ? `Tests: ${testPerformance.averagePercent}%`
                : 'Need 2+ subjects'}
          </p>
        </div>
      </section>

      {/* AI Strategy & Pending Proposal Review */}
      {(aiError || displayedStrategy) && (
        <section className="ss-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
                <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>
                  {pendingAIProposal ? 'Proposed AI Strategy Update (Review Required)' : 'Active AI Academic Strategy'}
                </span>
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Grounded in your saved student profile, subject priorities, and availability
              </p>
            </div>
            {pendingAIProposal && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAIProposal(null)}
                  className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-medium"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={applyAIProposal}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--color-success)] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Accept &amp; Apply Plan</span>
                </button>
              </div>
            )}
          </div>

          {aiError && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[var(--color-warning)]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {displayedStrategy && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-4 space-y-2">
                <p className="font-semibold text-[var(--text-primary)]">Interpreted Goal</p>
                <p className="text-[var(--text-secondary)]">{displayedStrategy.interpretedGoal}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Recommended weekly target: <strong>{displayedStrategy.recommendedWeeklyHours}h</strong> ·{' '}
                  {displayedStrategy.reasoning}
                </p>
                {displayedStrategy.missingInformation && (
                  <p className="text-[11px] text-[var(--color-warning)]">
                    Missing context: {displayedStrategy.missingInformation}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-4 space-y-2">
                <p className="font-semibold text-[var(--text-primary)]">Priority Allocation &amp; Next Steps</p>
                <div className="space-y-1.5">
                  {displayedStrategy.subjectPriorities.slice(0, 4).map((sp, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[var(--text-primary)]">{sp.subjectName}</span>
                      <span className="font-mono text-[var(--accent-primary)] uppercase">
                        {sp.priority} · {sp.recommendedWeeklyMinutes}m/wk
                      </span>
                    </div>
                  ))}
                </div>
                {displayedStrategy.nextSteps?.length > 0 && (
                  <ul className="mt-2 list-disc pl-4 space-y-1 text-[11px] text-[var(--text-secondary)]">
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

      {/* D. Organized Profile Sections (View Mode vs Edit Mode) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[var(--color-error)]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {editing ? (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              {/* Personal Identity */}
              <section className="ss-card rounded-2xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Personal Identity
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Preferred Name</label>
                    <input
                      type="text"
                      value={preferredName}
                      onChange={(e) => setPreferredName(e.target.value)}
                      placeholder="What should we call you?"
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Age (Optional)</label>
                    <input
                      type="number"
                      min={8}
                      max={25}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Optional"
                      className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Study Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as 'English' | 'Hindi' | 'Hinglish')}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Hinglish">Hinglish</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Personal Learning Introduction
                    </label>
                    <textarea
                      rows={2}
                      maxLength={280}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Write a brief note about how you like to learn and what motivates you..."
                      className="ss-input w-full rounded-xl p-2.5 text-xs"
                    />
                  </div>
                </div>
              </section>

              {/* Academic Information */}
              <section className="ss-card rounded-2xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Academic Information
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Class</label>
                    <select
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value as '6' | '7' | '8' | '9' | '10' | '11' | '12')}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    >
                      {(['6', '7', '8', '9', '10', '11', '12'] as const).map((c) => (
                        <option key={c} value={c}>Class {c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Academic Board</label>
                    <input
                      type="text"
                      value={board}
                      onChange={(e) => setBoard(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Academic Year</label>
                    <input
                      type="text"
                      value={academicSession}
                      onChange={(e) => setAcademicSession(e.target.value)}
                      placeholder="2026–27"
                      className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">School (Optional)</label>
                    <input
                      type="text"
                      value={school}
                      onChange={(e) => setSchool(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </section>

              {/* Learning Preferences */}
              <section className="ss-card rounded-2xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Learning Preferences
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Favourite Subject</label>
                    <select
                      value={favouriteSubject}
                      onChange={(e) => setFavouriteSubject(e.target.value)}
                      className="ss-input w-full rounded-xl px-2.5 py-2 text-xs"
                    >
                      <option value="">None selected</option>
                      {subjects.filter((s) => !s.archived).map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Most Difficult</label>
                    <select
                      value={mostDifficultSubject}
                      onChange={(e) => setMostDifficultSubject(e.target.value)}
                      className="ss-input w-full rounded-xl px-2.5 py-2 text-xs"
                    >
                      <option value="">None selected</option>
                      {subjects.filter((s) => !s.archived).map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Priority to Improve</label>
                    <select
                      value={subjectToImprove}
                      onChange={(e) => setSubjectToImprove(e.target.value)}
                      className="ss-input w-full rounded-xl px-2.5 py-2 text-xs"
                    >
                      <option value="">None selected</option>
                      {subjects.filter((s) => !s.archived).map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Strongest Topics</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={strongTopicInput}
                        onChange={(e) => setStrongTopicInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTopicChip(strongTopicInput, strongTopics, setStrongTopics, () => setStrongTopicInput(''));
                          }
                        }}
                        placeholder="Add strong topic..."
                        className="ss-input flex-1 rounded-xl px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => addTopicChip(strongTopicInput, strongTopics, setStrongTopics, () => setStrongTopicInput(''))}
                        className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        +
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {strongTopics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--color-success)]/30 bg-[var(--color-success)]/10 px-2 py-0.5 text-[11px] text-[var(--color-success)]"
                        >
                          {t}
                          <button type="button" onClick={() => setStrongTopics(strongTopics.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Struggling Topics</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={strugglingTopicInput}
                        onChange={(e) => setStrugglingTopicInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTopicChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () => setStrugglingTopicInput(''));
                          }
                        }}
                        placeholder="Add topic to improve..."
                        className="ss-input flex-1 rounded-xl px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => addTopicChip(strugglingTopicInput, strugglingTopics, setStrugglingTopics, () => setStrugglingTopicInput(''))}
                        className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        +
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {strugglingTopics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 px-2 py-0.5 text-[11px] text-[var(--color-warning)]"
                        >
                          {t}
                          <button type="button" onClick={() => setStrugglingTopics(strugglingTopics.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Strong Subjects</label>
                    <div className="flex flex-wrap gap-1.5">
                      {subjects.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleItem(strongSubjects, setStrongSubjects, s.name)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            strongSubjects.includes(s.name)
                              ? 'border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-[var(--color-success)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                          }`}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Needs Extra Focus</label>
                    <div className="flex flex-wrap gap-1.5">
                      {subjects.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleItem(weakSubjects, setWeakSubjects, s.name)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            weakSubjects.includes(s.name)
                              ? 'border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                          }`}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Explanation Style</label>
                    <select
                      value={preferredExplanationStyle}
                      onChange={(e) => setPreferredExplanationStyle(e.target.value as ExplanationStyle)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    >
                      {EXPLANATION_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Preferred Learning Formats</label>
                    <div className="flex flex-wrap gap-1.5">
                      {FORMAT_OPTIONS.map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => toggleItem(learningFormats, setLearningFormats, fmt.id)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            learningFormats.includes(fmt.id)
                              ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Preferred Study Timings</label>
                    <input
                      type="text"
                      value={preferredStudyTimings}
                      onChange={(e) => setPreferredStudyTimings(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">School Timings</label>
                    <input
                      type="text"
                      value={schoolTimings}
                      onChange={(e) => setSchoolTimings(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Tuition / Sleep</label>
                    <input
                      type="text"
                      value={tuitionTimings || sleepTimings}
                      onChange={(e) => setTuitionTimings(e.target.value)}
                      placeholder="e.g., 4–6 PM tuition"
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </section>

              {/* Study Goals */}
              <section className="ss-card rounded-2xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Study Goals
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Daily Target (hours)</label>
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
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Weekly Goal (hours)</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={weeklyGoalHours}
                      onChange={(e) => setWeeklyGoalHours(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Academic Goals</label>
                  <textarea
                    rows={2}
                    value={academicGoals}
                    onChange={(e) => setAcademicGoals(e.target.value)}
                    placeholder="e.g., Score 95%+ in board exams..."
                    className="ss-input w-full rounded-xl p-2.5 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Target Exams</label>
                    <input
                      type="text"
                      value={targetExaminations}
                      onChange={(e) => setTargetExaminations(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Upcoming Exams Note</label>
                    <input
                      type="text"
                      value={upcomingExamsNote}
                      onChange={(e) => setUpcomingExamsNote(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Career Aspirations</label>
                    <input
                      type="text"
                      value={careerAspirations}
                      onChange={(e) => setCareerAspirations(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Current Performance Note</label>
                    <input
                      type="text"
                      value={currentPerformance}
                      onChange={(e) => setCurrentPerformance(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Difficult Chapters</label>
                    <input
                      type="text"
                      value={difficultChapters}
                      onChange={(e) => setDifficultChapters(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Study Challenges</label>
                    <input
                      type="text"
                      value={personalChallenges}
                      onChange={(e) => setPersonalChallenges(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Additional Study Preferences</label>
                    <input
                      type="text"
                      value={studyPreferences}
                      onChange={(e) => setStudyPreferences(e.target.value)}
                      className="ss-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="ss-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save Student Profile</span>
                  </button>
                </div>
              </section>
            </form>
          ) : (
            <div className="space-y-5">
              {/* View Mode: Personal Identity & Academic Information */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <section className="ss-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      Personal Identity
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <dl className="space-y-2.5 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Full Name</dt>
                      <dd className="font-medium text-[var(--text-primary)] text-right">{profile.name || 'Not set'}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Preferred Name</dt>
                      <dd className="font-medium text-[var(--text-primary)] text-right">{profile.preferredName || '—'}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Age</dt>
                      <dd className="font-mono font-medium text-[var(--text-primary)] text-right">{profile.age || '—'}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Language</dt>
                      <dd className="font-medium text-[var(--text-primary)] text-right">{profile.language}</dd>
                    </div>
                  </dl>
                </section>

                <section className="ss-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[var(--text-primary)]">
                      <GraduationCap className="h-4 w-4 text-[var(--accent-primary)]" />
                      <span>Academic Information</span>
                    </h3>
                  </div>
                  <dl className="space-y-2.5 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Class &amp; Board</dt>
                      <dd className="font-medium text-[var(--text-primary)] text-right">
                        Class {profile.studentClass} · {profile.board}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Academic Year</dt>
                      <dd className="font-mono font-medium text-[var(--text-primary)] text-right">
                        {profile.academicSession || '2026–27'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">School</dt>
                      <dd className="font-medium text-[var(--text-primary)] text-right truncate">
                        {profile.school || 'Not specified'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Favourite Subject</dt>
                      <dd className="font-medium text-[var(--text-primary)] text-right">
                        {profile.favouriteSubject || 'Not selected'}
                      </dd>
                    </div>
                  </dl>
                </section>
              </div>

              {/* View Mode: Learning Preferences */}
              <section className="ss-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Learning Preferences
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">Explanation Style</p>
                    <p className="mt-1 font-semibold text-[var(--text-primary)]">{explanationLabel}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">Preferred Formats</p>
                    <p className="mt-1 font-semibold text-[var(--text-primary)] capitalize">
                      {(profile.learningFormats || ['examples', 'step-by-step']).join(', ')}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">Study Timings</p>
                    <p className="mt-1 font-medium text-[var(--text-primary)]">
                      {profile.preferredStudyTimings || 'Flexible schedule'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">Priority to Improve</p>
                    <p className="mt-1 font-semibold text-[var(--color-warning)]">
                      {profile.subjectToImprove || profile.mostDifficultSubject || 'Not set'}
                    </p>
                  </div>
                </div>
                {(profile.strongTopics?.length || 0) > 0 || (profile.strugglingTopics?.length || 0) > 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
                    <div>
                      <p className="text-[11px] font-medium text-[var(--text-muted)] mb-1.5">Strongest Topics</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(profile.strongTopics || []).map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-[var(--color-success)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--color-success)]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[var(--text-muted)] mb-1.5">Struggling Topics</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(profile.strugglingTopics || []).map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-[var(--color-warning)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--color-warning)]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </section>

              {/* View Mode: Study Goals */}
              <section className="ss-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Study Goals &amp; Targets
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5">
                    <p className="text-[11px] text-[var(--text-muted)]">Weekly Target</p>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {profile.weeklyGoalHours}h
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5">
                    <p className="text-[11px] text-[var(--text-muted)]">Daily Target</p>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {profile.dailyAvailableHours}h
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {profile.academicGoals?.trim()
                    ? profile.academicGoals
                    : 'No academic goals added yet. Click Edit Profile to set your study direction and upcoming exam targets.'}
                </p>
                {(profile.targetExaminations || profile.careerAspirations || profile.upcomingExamsNote) && (
                  <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs border-t border-[var(--border-hairline)] pt-3">
                    {profile.targetExaminations && (
                      <div>
                        <dt className="text-[11px] text-[var(--text-muted)]">Target Exams</dt>
                        <dd className="font-medium text-[var(--text-primary)]">{profile.targetExaminations}</dd>
                      </div>
                    )}
                    {profile.careerAspirations && (
                      <div>
                        <dt className="text-[11px] text-[var(--text-muted)]">Career Aspirations</dt>
                        <dd className="font-medium text-[var(--text-primary)]">{profile.careerAspirations}</dd>
                      </div>
                    )}
                    {profile.upcomingExamsNote && (
                      <div className="sm:col-span-2">
                        <dt className="text-[11px] text-[var(--text-muted)]">Upcoming Exams Note</dt>
                        <dd className="font-medium text-[var(--text-primary)]">{profile.upcomingExamsNote}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </section>

              {/* Recent Learning Activity */}
              <section className="ss-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Recent Learning Activity
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveSection('history')}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    View all
                  </button>
                </div>
                {recentActivity.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                    No study sessions logged yet. Log a study session from the dashboard to see your recent activity here.
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {recentActivity.map((log) => {
                      const sub = subjectNameMap.get(log.subjectId);
                      return (
                        <div key={log.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: sub?.color || 'var(--accent-primary)' }}
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-[var(--text-primary)] truncate">
                                {sub?.name || 'Study Session'}{log.topic ? ` · ${log.topic}` : ''}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {formatDateShort(log.date)} · Confidence {log.confidence}/5
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)] shrink-0">
                            {formatMinutes(log.minutes)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Right Column: Subject Manager + Achievements */}
        <div className="lg:col-span-5 space-y-5">
          {/* Add Subject */}
          <form onSubmit={handleAddSubject} className="ss-card rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Add Subject &amp; Topics
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subject name (e.g., Economics)"
                className="ss-input sm:col-span-2 rounded-xl px-3 py-2 text-xs"
                required
              />
              <select
                value={newSubPriority}
                onChange={(e) => setNewSubPriority(e.target.value as SubjectPriority)}
                className="ss-input rounded-xl px-3 py-2 text-xs"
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
              className="ss-input w-full rounded-xl px-3 py-2 text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewSubColor(c)}
                    aria-label={`Color ${c}`}
                    className={`h-5 w-5 rounded-full border-2 transition-transform ${
                      newSubColor === c ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Subject</span>
              </button>
            </div>
          </form>

          {/* Subject List */}
          <div className="ss-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Subjects ({subjects.length})
              </h3>
              {weakestSubjects.sufficientData && (
                <span className="text-[11px] font-medium text-[var(--color-warning)] truncate">
                  Lowest: {weakestSubjects.tiedSubjects[0]?.subject.name} ({weakestSubjects.lowestConfidence}/5)
                </span>
              )}
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {subjects.map((sub) => {
                const st = subjectStats.find((x) => x.subject.id === sub.id);
                return (
                  <div
                    key={sub.id}
                    className={`rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] p-3.5 space-y-2.5 ${
                      sub.archived ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">{sub.name}</span>
                        {sub.archived && <span className="text-[10px] text-[var(--text-muted)]">(Archived)</span>}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={sub.priority}
                          onChange={(e) => updateSubject(sub.id, { priority: e.target.value as SubjectPriority })}
                          aria-label={`Priority for ${sub.name}`}
                          className="ss-input rounded-lg px-2 py-1 text-[11px]"
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => updateSubject(sub.id, { archived: !sub.archived })}
                          title={sub.archived ? 'Restore subject' : 'Archive subject'}
                          className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
                            className="rounded-lg bg-[var(--color-error)] px-2 py-0.5 text-[11px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSubId(sub.id)}
                            title="Delete subject"
                            className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--color-error)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {st && (
                      <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {st.totalSessions} session(s) · {formatMinutes(st.totalMinutes)} total · Avg{' '}
                        {st.averageConfidence !== null ? `${st.averageConfidence}/5` : '—'}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {sub.topics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                        >
                          <span>{t}</span>
                          <button
                            type="button"
                            onClick={() => updateSubject(sub.id, { topics: sub.topics.filter((x) => x !== t) })}
                            aria-label={`Remove topic ${t}`}
                            className="text-[var(--text-muted)] hover:text-[var(--color-error)]"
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

          {/* Achievements & Badges */}
          <div className="ss-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text-primary)]">
                <Award className="h-4 w-4 text-[var(--color-warning)]" />
                <span>Achievements &amp; Milestones</span>
              </h3>
              <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                {unlockedBadgesCount} / {badges.length}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-xl border p-3 text-xs ${
                    b.unlocked
                      ? 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10 text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{b.title}</span>
                    <span
                      className={`text-[10px] font-bold uppercase shrink-0 ${
                        b.unlocked ? 'text-[var(--color-success)]' : 'text-[var(--text-muted)]'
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
