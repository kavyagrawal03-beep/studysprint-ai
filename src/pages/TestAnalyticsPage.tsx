import React, { useMemo } from 'react';
import { Award, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { evaluateQuestionAttempt } from '../utils/analytics';

export const TestAnalyticsPage: React.FC = () => {
  const { exams, dailyQuizAttempts, subjects, mistakeNotebook, setActiveSection } = useStudy();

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
        items.push({
          id: att.id,
          title: ex.title,
          date: new Date(att.submittedAt).toISOString().slice(0, 10),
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
    const map = new Map<string, { topic: string; subject: string; correct: number; total: number }>();
    exams.forEach((ex) => {
      ex.attempts.forEach((att) => {
        ex.questions.forEach((q) => {
          const topicName = q.topic || q.chapter || 'General';
          const subName = subjects.find((s) => s.id === q.subjectId)?.name || 'Subject';
          const key = `${subName}|${topicName}`;
          const cur = map.get(key) || { topic: topicName, subject: subName, correct: 0, total: 0 };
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
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-[#8B5CF6]">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#172033]">Test Performance Analytics</h2>
            <p className="text-xs text-[#64748B]">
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
          <p className="text-xs text-[#64748B]">Average Test Score</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#172033]">
            {avgExamScore !== null ? `${avgExamScore}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">{allExamAttempts.length} formal test(s)</p>
        </div>

        <div className="ss-card rounded-2xl p-4 border-t-4 border-t-[#10B981]">
          <p className="text-xs text-[#64748B]">Correct vs Incorrect</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#172033]">
            {totalCorrect} <span className="text-sm text-[#64748B]">/</span>{' '}
            <span className="text-[#EF4444]">{totalWrong}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Across tests &amp; daily quizzes</p>
        </div>

        <div className="ss-card rounded-2xl p-4 border-t-4 border-t-[#06B6D4]">
          <p className="text-xs text-[#64748B]">Avg Time / Question</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#172033]">
            {avgSecondsPerQuestion !== null ? `${avgSecondsPerQuestion}s` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Response pacing</p>
        </div>

        <div className="ss-card rounded-2xl p-4 border-t-4 border-t-[#F59E0B]">
          <p className="text-xs text-[#64748B]">Open Mistakes to Revise</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#EF4444]">
            {mistakeNotebook.filter((m) => !m.mastered).length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">{dailyQuizAttempts.length} daily quiz(zes) taken</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Score Trend SVG Bar/Line */}
        <div className="ss-card rounded-2xl p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#172033]">
            <Award className="h-4 w-4 text-[#6366F1]" />
            <span>Score Trend Across Tests</span>
          </h3>

          {allExamAttempts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E8EDF3] bg-[#F8FAFC] py-12 text-center text-xs text-[#64748B]">
              Submit at least one test in Test Centre to view your score trend chart.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-end gap-3 h-44 border-b border-[#E8EDF3] pb-2 pt-4 px-2 overflow-x-auto">
                {allExamAttempts.slice(-10).map((att) => (
                  <div key={att.id} className="flex flex-1 min-w-[44px] flex-col items-center gap-1.5 h-full justify-end">
                    <span className="font-mono text-[11px] font-bold text-[#172033]">{att.pct}%</span>
                    <div
                      className="w-full max-w-[36px] rounded-t-lg transition-all"
                      style={{
                        height: `${Math.max(8, att.pct)}%`,
                        background:
                          att.pct >= 75
                            ? '#10B981'
                            : att.pct >= 50
                            ? '#3B82F6'
                            : '#F59E0B',
                      }}
                    />
                    <span className="text-[10px] font-mono text-[#64748B] truncate max-w-[60px]" title={att.title}>
                      {att.date.slice(5)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Subject-wise Accuracy */}
        <div className="ss-card rounded-2xl p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#172033]">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            <span>Subject-Wise Accuracy</span>
          </h3>

          {subjectAccuracy.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E8EDF3] bg-[#F8FAFC] py-12 text-center text-xs text-[#64748B]">
              No evaluated questions yet. Attempt a test or daily quiz to compare subject accuracy.
            </div>
          ) : (
            <div className="space-y-3">
              {subjectAccuracy.map((sub) => (
                <div key={sub.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#172033]">{sub.name}</span>
                    <span className="font-mono text-[#475569]">
                      {sub.pct}% ({sub.correct}✓ / {sub.qTotal} Qs)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${sub.pct || 0}%`, backgroundColor: sub.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Topic-Wise Accuracy & Revision Priorities */}
      <div className="ss-card rounded-2xl p-6 space-y-4">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#172033]">
          <Clock className="h-4 w-4 text-[#F59E0B]" />
          <span>Topic Accuracy &amp; Revision Priorities</span>
        </h3>

        {topicBreakdown.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            Topic-level insights will appear automatically once you submit tests with topic-tagged questions.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topicBreakdown.map((t, i) => (
              <div
                key={`${t.subject}-${t.topic}-${i}`}
                className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-3.5 text-xs flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-[#172033] truncate">{t.topic}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {t.subject} · {t.correct}/{t.total} correct
                  </p>
                </div>
                <span
                  className={`font-mono font-bold shrink-0 ${
                    t.pct >= 75 ? 'text-[#10B981]' : t.pct >= 50 ? 'text-[#3B82F6]' : 'text-[#EF4444]'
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
