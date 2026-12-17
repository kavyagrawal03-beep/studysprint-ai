import React, { useState } from 'react';
import {
  AlertCircle,
  Archive,
  Bot,
  Check,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AIOnboardingAnalysis, SubjectPriority } from '../types/studysprint';
import { analyzeOnboardingWithAI } from '../services/aiClient';
import { addDays, formatMinutes, getTodayStr } from '../utils/date';

const AVATAR_OPTIONS = [
  { id: 'indigo', label: 'Indigo', cls: 'bg-indigo-600' },
  { id: 'cyan', label: 'Cyan', cls: 'bg-cyan-600' },
  { id: 'emerald', label: 'Emerald', cls: 'bg-emerald-600' },
  { id: 'amber', label: 'Amber', cls: 'bg-amber-600' },
  { id: 'rose', label: 'Rose', cls: 'bg-rose-600' },
];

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

export const ProfilePage: React.FC = () => {
  const {
    profile,
    updateProfile,
    subjects,
    addSubject,
    updateSubject,
    deleteSubject,
    addPlannerTask,
    subjectStats,
    weakestSubjects,
    setOnboardingOpen,
    aiStatus,
    pushToast,
  } = useStudy();

  // Form states for student profile fields
  const [name, setName] = useState(profile.name);
  const [studentClass, setStudentClass] = useState(profile.studentClass);
  const [board, setBoard] = useState(profile.board);
  const [school, setSchool] = useState(profile.school);
  const [avatarId, setAvatarId] = useState(profile.avatarId);
  const [language, setLanguage] = useState(profile.language);
  const [academicGoals, setAcademicGoals] = useState(profile.academicGoals);
  const [targetExaminations, setTargetExaminations] = useState(profile.targetExaminations);
  const [careerAspirations, setCareerAspirations] = useState(profile.careerAspirations);
  const [currentPerformance, setCurrentPerformance] = useState(profile.currentPerformance);
  const [dailyAvailableHours, setDailyAvailableHours] = useState(String(profile.dailyAvailableHours));
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(String(profile.weeklyGoalHours));
  const [preferredStudyTimings, setPreferredStudyTimings] = useState(profile.preferredStudyTimings);
  const [upcomingExamsNote, setUpcomingExamsNote] = useState(profile.upcomingExamsNote);
  const [studyPreferences, setStudyPreferences] = useState(profile.studyPreferences);
  const [personalChallenges, setPersonalChallenges] = useState(profile.personalChallenges);
  const [strongSubjects, setStrongSubjects] = useState<string[]>(profile.strongSubjects);
  const [weakSubjects, setWeakSubjects] = useState<string[]>(profile.weakSubjects);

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

  const toggleStrength = (list: string[], setter: (v: string[]) => void, item: string) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const daily = Math.max(0.5, Math.min(16, Number(dailyAvailableHours) || 2.5));
    const weekly = Math.max(1, Math.min(100, Number(weeklyGoalHours) || 14));
    updateProfile({
      name: name.trim() || 'Student',
      studentClass,
      board: board.trim() || 'CBSE',
      school: school.trim(),
      avatarId,
      language,
      academicGoals: academicGoals.trim(),
      targetExaminations: targetExaminations.trim(),
      careerAspirations: careerAspirations.trim(),
      currentPerformance: currentPerformance.trim(),
      dailyAvailableHours: daily,
      weeklyGoalHours: weekly,
      preferredStudyTimings: preferredStudyTimings.trim(),
      upcomingExamsNote: upcomingExamsNote.trim(),
      studyPreferences: studyPreferences.trim(),
      personalChallenges: personalChallenges.trim(),
      strongSubjects,
      weakSubjects,
    });
    pushToast('success', 'Student profile updated');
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

  return (
    <div className="space-y-6 ss-enter">
      {/* Header Banner */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl font-display text-lg font-bold text-white ${
              AVATAR_OPTIONS.find((a) => a.id === avatarId)?.cls || 'bg-indigo-600'
            }`}
          >
            {(name || 'S').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {profile.name || 'Student'} · Class {profile.studentClass} ({profile.board})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Manage your 15-point academic profile, AI goal interpretation, and custom subject syllabus
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnboardingOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Re-run Onboarding Wizard</span>
          </button>
          <button
            type="button"
            onClick={handleReanalyzeWithAI}
            disabled={aiLoading || !profile.aiEnabled || !aiStatus.configured}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
            <span>Re-analyze Goals with AI</span>
          </button>
        </div>
      </div>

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
                Interpreted from your free-text academic goals and daily availability
              </p>
            </div>
            {pendingAIProposal && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAIProposal(null)}
                  className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Discard Proposal
                </button>
                <button
                  type="button"
                  onClick={applyAIProposal}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Accept & Apply Plan</span>
                </button>
              </div>
            )}
          </div>

          {aiError && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {displayedStrategy && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-2">
                <p className="font-semibold text-[var(--text-primary)]">Interpreted Goal</p>
                <p className="text-[var(--text-secondary)]">{displayedStrategy.interpretedGoal}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Recommended weekly target: <strong>{displayedStrategy.recommendedWeeklyHours}h</strong> ·{' '}
                  {displayedStrategy.reasoning}
                </p>
                {displayedStrategy.missingInformation && (
                  <p className="text-[11px] text-amber-500">
                    Missing context: {displayedStrategy.missingInformation}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-2">
                <p className="font-semibold text-[var(--text-primary)]">Priority Allocation & Next Steps</p>
                <div className="space-y-1.5">
                  {displayedStrategy.subjectPriorities.slice(0, 4).map((sp, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[var(--text-primary)]">{sp.subjectName}</span>
                      <span className="font-mono text-[var(--accent-secondary)] uppercase">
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

      {/* Main Grid: Profile Form & Subject Manager */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 15-Dimension Profile Editor */}
        <form onSubmit={handleSaveProfile} className="ss-card rounded-2xl p-5 lg:col-span-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Student Academic Profile
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Student Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Class</label>
              <select
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value as '9' | '10' | '11' | '12')}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              >
                <option value="9">Class 9</option>
                <option value="10">Class 10</option>
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Board</label>
              <input
                type="text"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">School (Optional)</label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Avatar Accent</label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${
                    avatarId === av.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className={`h-3 w-3 rounded-full ${av.cls}`} />
                  <span>{av.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Academic Goals (Free-text)
            </label>
            <textarea
              rows={2}
              value={academicGoals}
              onChange={(e) => setAcademicGoals(e.target.value)}
              placeholder="e.g., Score 95%+ in board exams, crack JEE Main..."
              className="ss-input w-full rounded-lg p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Target Exams</label>
              <input
                type="text"
                value={targetExaminations}
                onChange={(e) => setTargetExaminations(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Career Aspirations</label>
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
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Strong Subjects
              </label>
              <div className="flex flex-wrap gap-1">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleStrength(strongSubjects, setStrongSubjects, s.name)}
                    className={`rounded border px-2 py-0.5 text-[11px] ${
                      strongSubjects.includes(s.name)
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Weak Subjects
              </label>
              <div className="flex flex-wrap gap-1">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleStrength(weakSubjects, setWeakSubjects, s.name)}
                    className={`rounded border px-2 py-0.5 text-[11px] ${
                      weakSubjects.includes(s.name)
                        ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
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
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Daily Hours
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
                Weekly Goal (h)
              </label>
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
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Language</label>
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Preferred Study Timings
              </label>
              <input
                type="text"
                value={preferredStudyTimings}
                onChange={(e) => setPreferredStudyTimings(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Current Performance Note
              </label>
              <input
                type="text"
                value={currentPerformance}
                onChange={(e) => setCurrentPerformance(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Upcoming Exams Note
              </label>
              <input
                type="text"
                value={upcomingExamsNote}
                onChange={(e) => setUpcomingExamsNote(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Learning Preferences
              </label>
              <input
                type="text"
                value={studyPreferences}
                onChange={(e) => setStudyPreferences(e.target.value)}
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Personal Study Challenges
            </label>
            <input
              type="text"
              value={personalChallenges}
              onChange={(e) => setPersonalChallenges(e.target.value)}
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
          >
            Save Student Profile
          </button>
        </form>

        {/* Subject Manager */}
        <div className="lg:col-span-6 space-y-4">
          {/* Add Subject */}
          <form onSubmit={handleAddSubject} className="ss-card rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Add Subject & Topics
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
                      newSubColor === c ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Subject</span>
              </button>
            </div>
          </form>

          {/* Subject List */}
          <div className="ss-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Subjects ({subjects.length})
              </h3>
              {weakestSubjects.sufficientData && (
                <span className="text-xs text-amber-500 font-medium">
                  Lowest confidence: {weakestSubjects.tiedSubjects.map((s) => s.subject.name).join(', ')} (
                  {weakestSubjects.lowestConfidence}/5)
                </span>
              )}
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {subjects.map((sub) => {
                const st = subjectStats.find((x) => x.subject.id === sub.id);
                return (
                  <div
                    key={sub.id}
                    className={`rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5 ${
                      sub.archived ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: sub.color }} />
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {sub.name}
                        </span>
                        {sub.archived && <span className="text-[11px] text-[var(--text-muted)]">(Archived)</span>}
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
                          className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
                            className="rounded p-1 text-[var(--text-muted)] hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {st && (
                      <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {st.totalSessions} session(s) · {formatMinutes(st.totalMinutes)} total · Avg confidence{' '}
                        {st.averageConfidence !== null ? `${st.averageConfidence}/5` : '—'}
                      </p>
                    )}

                    {/* Topics */}
                    <div className="flex flex-wrap gap-1.5">
                      {sub.topics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                        >
                          <span>{t}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSubject(sub.id, { topics: sub.topics.filter((x) => x !== t) })
                            }
                            aria-label={`Remove topic ${t}`}
                            className="text-[var(--text-muted)] hover:text-red-500"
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
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
