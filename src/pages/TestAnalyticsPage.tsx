import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  ChartContainer,
  ChartEmptyState,
  PremiumAreaChart,
  PremiumBarChart,
} from '../components/charts/Charts';
import { evaluateQuestionAttempt } from '../utils/analytics';
import { formatDateShort } from '../utils/date';

export const TestAnalyticsPage: React.FC = () => {
  const { exams, dailyQuizAttempts, subjects, mistakeNotebook, setActiveSection } = useStudy();
  const [scoreChartMode, setScoreChartMode] = useState<'bars' | 'curve'>('bars');
  const [topicSubjectFilter, setTopicSubjectFilter] = useState<string>('all');

  const allExamAttempts = useMemo(() => {
    const items: {
      id: string;
      title: string;
      date: string;
      submittedAt: number;
      pct: number;
      awarded: number;
      maxMarks: number;
      timeSec: number;
      qCount: number;
    }[] = [];
    exams.forEach((ex) => {
      ex.attempts.forEach((att) => {
        const pct = Math.round((att.totalMarksAwarded / Math.max(1, att.maxMarks)) * 100);
        const dt = new Date(att.submittedAt);
        const localDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
          dt.getDate()
        ).padStart(2, '0')}`;
        items.push({
          id: att.id,
          title: ex.title,
          date: localDate,
          submittedAt: att.submittedAt,
          pct,
          awarded: att.totalMarksAwarded,
          maxMarks: att.maxMarks,
          timeSec: att.timeSpentSeconds,
          qCount: ex.questions.length,
        });
      });
    });
    return items.sort((a, b) => a.submittedAt - b.submittedAt);
  }, [exams]);

  const recentAttempts = useMemo(() => allExamAttempts.slice(-12), [allExamAttempts]);

  const scoreBarData = useMemo(
    () =>
      recentAttempts.map((att, idx) => {
        const prev = idx > 0 ? recentAttempts[idx - 1].pct : null;
        const delta = prev !== null ? att.pct - prev : null;
        return {
          id: att.id,
          label: att.date.slice(5),
          subLabel: `${att.title} (${att.awarded}/${att.maxMarks})`,
          value: att.pct,
          previousValue: prev ?? undefined,
          comparisonText: delta !== null ? `${delta >= 0 ? '+' : ''}${delta}% vs prior test` : undefined,
          color: att.pct >= 75 ? '#10B981' : att.pct >= 50 ? '#42C8FF' : '#F59E0B',
        };
      }),
    [recentAttempts]
  );

  const scoreLinePoints = useMemo(
    () =>
      recentAttempts.map((att, idx) => {
        const prev = idx > 0 ? recentAttempts[idx - 1].pct : null;
        const delta = prev !== null ? att.pct - prev : null;
        return {
          id: att.id,
          label: att.date.slice(5),
          fullLabel: `${att.title} · ${formatDateShort(att.date)} (${att.awarded}/${att.maxMarks})`,
          value: att.pct,
          previousValue: prev ?? undefined,
          comparisonText: delta !== null ? `${delta >= 0 ? '+' : ''}${delta}% vs prior test` : undefined,
        };
      }),
    [recentAttempts]
  );

  const subjectAccuracy = useMemo(() => {
    const map = new Map<string, { name: string; color: string; awarded: number; max: number; qTotal: number; correct: number; wrong: number }>();
    subjects.forEach((s) =>
      map.set(s.id, { name: s.name, color: s.color, awarded: 0, max: 0, qTotal: 0, correct: 0, wrong: 0 })
    );

    exams.forEach((ex) => {
      ex.attempts.forEach((att) => {
        ex.questions.forEach((q) => {
          const b = map.get(q.subjectId);
          if (!b) return;
          const ev = evaluateQuestionAttempt(q, att.answers[q.id], att.manualMarks[q.id]);
          b.max += q.marks;
          b.awarded += ev.marksAwarded;
          b.qTotal += 1;
          if (ev.status === 'correct') b.correct += 1;
          else if (ev.status === 'incorrect') b.wrong += 1;
        });
      });
    });

    dailyQuizAttempts.forEach((dq) => {
      dq.questions.forEach((q) => {
        const b = map.get(q.subjectId);
        if (!b) return;
        const ev = evaluateQuestionAttempt(q, dq.answers[q.id]);
        b.max += q.marks;
        b.awarded += ev.marksAwarded;
        b.qTotal += 1;
        if (ev.status === 'correct') b.correct += 1;
        else if (ev.status === 'incorrect') b.wrong += 1;
      });
    });

    return Array.from(map.entries())
      .map(([id, v]) => ({
        id,
        ...v,
        pct: v.max > 0 ? Math.round((v.awarded / v.max) * 100) : null,
      }))
      .filter((x) => x.qTotal > 0);
  }, [exams, dailyQuizAttempts, subjects]);

  const topicBreakdown = useMemo(() => {
    const map = new Map<string, { topic: string; subjectId: string; subject: string; correct: number; total: number }>();
    exams.forEach((ex) => {
      ex.attempts.forEach((att) => {
        ex.questions.forEach((q) => {
          const topicName = q.topic || q.chapter || 'General';
          const subName = subjects.find((s) => s.id === q.subjectId)?.name || 'Subject';
          const key = `${q.subjectId}|${topicName}`;
          const cur = map.get(key) || { topic: topicName, subjectId: q.subjectId, subject: subName, correct: 0, total: 0 };
          const ev = evaluateQuestionAttempt(q, att.answers[q.id], att.manualMarks[q.id]);
          cur.total += 1;
          if (ev.status === 'correct' || (ev.marksAwarded >= q.marks && q.marks > 0)) cur.correct += 1;
          map.set(key, cur);
        });
      });
    });
    return Array.from(map.values())
      .map((t) => ({ ...t, pct: Math.round((t.correct / Math.max(1, t.total)) * 100) }))
      .sort((a, b) => a.pct - b.pct);
  }, [exams, subjects]);

  const filteredTopics = useMemo(
    () =>
      topicSubjectFilter === 'all'
        ? topicBreakdown
        : topicBreakdown.filter((t) => t.subjectId === topicSubjectFilter),
    [topicBreakdown, topicSubjectFilter]
  );

  const avgExamScore =
    allExamAttempts.length > 0
      ? Math.round(allExamAttempts.reduce((s, a) => s + a.pct, 0) / allExamAttempts.length)
      : null;

  const avgSecondsPerQuestion = useMemo(() => {
    const totalSec = allExamAttempts.reduce((s, a) => s + a.timeSec, 0) +
      dailyQuizAttempts.reduce((s, d) => s + d.timeSpentSeconds, 0);
    const totalQs = allExamAttempts.reduce((s, a) => s + a.qCount, 0) +
      dailyQuizAttempts.reduce((s, d) => s + d.questions.length, 0);
    return totalQs > 0 ? Math.round(totalSec / totalQs) : null;
  }, [allExamAttempts, dailyQuizAttempts]);

  const totalCorrect = subjectAccuracy.reduce((s, x) => s + x.correct, 0);
  const totalWrong = subjectAccuracy.reduce((s, x) => s + x.wrong, 0);

  return (
    <div className="space-y-6 ss-enter">
      {/* Header */}
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-500/15 text-[#8B7CFF]">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Test Performance Analytics</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Real-time accuracy, trends, pacing, and revision priorities computed strictly from your submitted tests &amp; quizzes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('tests')}
          className="ss-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
        >
          Open Test Centre
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="ss-card rounded-2xl p-4 border-t-4 border-t-[#6366F1]">
          <p className="text-xs text-[var(--text-muted)]">Average Test Score</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {avgExamScore !== null ? `${avgExamScore}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{allExamAttempts.length} formal test(s)</p>
        </div>

        <div className="ss-card rounded-2xl p-4 border-t-4 border-t-[#10B981]">
          <p className="text-xs text-[var(--text-muted)]">Correct vs Incorrect</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {totalCorrect} <span className="text-sm text-[var(--text-muted)]">/</span>{' '}
            <span className="text-[#FF647C]">{totalWrong}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Across tests &amp; daily quizzes</p>
        </div>

        <div className="ss-card rounded-2xl p-4 border-t-4 border-t-[#06B6D4]">
          <p className="text-xs text-[var(--text-muted)]">Avg Time / Question</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {avgSecondsPerQuestion !== null ? `${avgSecondsPerQuestion}s` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Response pacing</p>
        </div>

        <div className="ss-card rounded-2xl p-4 border-t-4 border-t-[#F59E0B]">
          <p className="text-xs text-[var(--text-muted)]">Open Mistakes to Revise</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#FF647C]">
            {mistakeNotebook.filter((m) => !m.mastered).length}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{dailyQuizAttempts.length} daily quiz(zes) taken</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartContainer
          title="Score Trend Across Tests"
          subtitle={`Showing last ${Math.min(12, allExamAttempts.length)} submitted formal test(s)`}
          actions={
            <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5">
              {[
                { id: 'bars', label: 'Bars' },
                { id: 'curve', label: 'Curve' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setScoreChartMode(m.id as 'bars' | 'curve')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    scoreChartMode === m.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          }
          footer={
            <span className="inline-flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Hover, tap, or tab across any test point to inspect exact marks and score change.
            </span>
          }
        >
          {scoreChartMode === 'bars' ? (
            <PremiumBarChart
              data={scoreBarData}
              unit="%"
              emptyMessage="Submit at least one test in Test Centre to view your score trend chart."
              ariaLabel="Test score trend bar chart"
            />
          ) : (
            <PremiumAreaChart
              points={scoreLinePoints}
              min={0}
              max={100}
              unit="%"
              color="#37D99A"
              emptyMessage="Submit at least one test in Test Centre to view your score curve."
              emptyWhenAllZero={false}
              ariaLabel="Test score trend curve"
            />
          )}
        </ChartContainer>

        <ChartContainer
          title="Subject-Wise Accuracy"
          subtitle="Percentage marks achieved across evaluated tests and quizzes"
          footer={
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#37D99A]" />
              Sorted directly from evaluated test &amp; daily quiz responses.
            </span>
          }
        >
          {subjectAccuracy.length === 0 ? (
            <ChartEmptyState message="No evaluated questions yet. Attempt a test or daily quiz to compare subject accuracy." />
          ) : (
            <div className="space-y-3.5 py-1">
              {subjectAccuracy.map((sub) => (
                <div key={sub.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">{sub.name}</span>
                    <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                      {sub.pct}% ({sub.correct}✓ / {sub.qTotal} Qs)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${sub.pct || 0}%`, backgroundColor: sub.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartContainer>
      </div>

      {/* Topic-Wise Accuracy & Revision Priorities */}
      <div className="ss-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
            <Clock className="h-4 w-4 text-[#F5B95C]" />
            <span>Topic Accuracy &amp; Revision Priorities</span>
          </h3>

          {topicBreakdown.length > 0 && (
            <select
              aria-label="Filter topic accuracy by subject"
              value={topicSubjectFilter}
              onChange={(e) => setTopicSubjectFilter(e.target.value)}
              className="ss-input rounded-xl px-3 py-1.5 text-xs font-medium"
            >
              <option value="all">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {filteredTopics.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            {topicBreakdown.length === 0
              ? 'Topic-level insights will appear automatically once you submit tests with topic-tagged questions.'
              : 'No evaluated topic records match the selected subject.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTopics.map((t, i) => (
              <div
                key={`${t.subjectId}-${t.topic}-${i}`}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-[var(--text-primary)] truncate">{t.topic}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {t.subject} · {t.correct}/{t.total} correct
                  </p>
                </div>
                <span
                  className={`font-mono font-bold tabular-nums shrink-0 ${
                    t.pct >= 75 ? 'text-[#37D99A]' : t.pct >= 50 ? 'text-[#42C8FF]' : 'text-[#FF647C]'
                  }`}
                >
                  {t.pct}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

