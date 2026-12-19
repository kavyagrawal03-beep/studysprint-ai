import React, { useMemo } from 'react';
import { Award, FileCheck2, Play } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { computeGradeFromPercent } from '../utils/analytics';
import { MarksheetReportCard } from '../components/MarksheetReportCard';

export const MarksheetsPage: React.FC = () => {
  const {
    exams,
    profile,
    selectedMarksheetRef,
    openMarksheet,
    clearSelectedMarksheet,
    setActiveSection,
  } = useStudy();

  const completedAttempts = useMemo(() => {
    const items: {
      examId: string;
      examTitle: string;
      examDate: string;
      attemptId: string;
      submittedAt: number;
      awarded: number;
      maxMarks: number;
      pct: number;
    }[] = [];
    exams.forEach((ex) => {
      ex.attempts.forEach((att) => {
        const pct = Math.round((att.totalMarksAwarded / Math.max(1, att.maxMarks)) * 100);
        items.push({
          examId: ex.id,
          examTitle: ex.title,
          examDate: ex.date,
          attemptId: att.id,
          submittedAt: att.submittedAt,
          awarded: att.totalMarksAwarded,
          maxMarks: att.maxMarks,
          pct,
        });
      });
    });
    return items.sort((a, b) => b.submittedAt - a.submittedAt);
  }, [exams]);

  const activeSelection = useMemo(() => {
    if (selectedMarksheetRef) {
      const ex = exams.find((e) => e.id === selectedMarksheetRef.examId);
      const att = ex?.attempts.find((a) => a.id === selectedMarksheetRef.attemptId);
      if (ex && att) return { exam: ex, attempt: att, animateOpen: selectedMarksheetRef.animateOpen };
    }
    return null;
  }, [selectedMarksheetRef, exams]);

  return (
    <div className="space-y-6 ss-enter">
      {/* Header */}
      <div className="no-print ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
            <FileCheck2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">School Marksheets &amp; Report Cards</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Official-style white report cards generated strictly from your completed examinations
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeSelection && (
            <button
              type="button"
              onClick={clearSelectedMarksheet}
              className="ss-btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              All Marksheets ({completedAttempts.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveSection('tests')}
            className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Open Test Centre</span>
          </button>
        </div>
      </div>

      {activeSelection ? (
        <MarksheetReportCard
          exam={activeSelection.exam}
          attempt={activeSelection.attempt}
          animateOpen={activeSelection.animateOpen}
          onReturn={() => {
            const ret = selectedMarksheetRef?.returnSection;
            clearSelectedMarksheet();
            if (ret) setActiveSection(ret);
          }}
        />
      ) : completedAttempts.length === 0 ? (
        <div className="ss-card rounded-2xl p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[#6366F1]">
            <Award className="h-6 w-6" />
          </div>
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">No Marksheets Generated Yet</h3>
          <p className="mx-auto max-w-md text-xs text-[var(--text-muted)]">
            Complete an examination in Test Centre to generate your school-style marksheet with subject marks,
            configurable grades, and AI teacher remarks. Daily Quizzes are tracked separately.
          </p>
          <button
            type="button"
            onClick={() => setActiveSection('tests')}
            className="ss-btn-primary rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Take a Test Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {completedAttempts.map((item) => {
            const band = computeGradeFromPercent(item.pct, profile.gradingScale);
            return (
              <div key={item.attemptId} className="ss-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      {new Date(item.submittedAt).toLocaleDateString()}
                    </span>
                    <span
                      className="rounded-lg border px-2 py-0.5 font-mono text-[11px] font-bold"
                      style={{
                        borderColor: `${band.colorHex}40`,
                        backgroundColor: `${band.colorHex}14`,
                        color: band.colorHex,
                      }}
                    >
                      Grade {band.label}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-sm font-bold text-[var(--text-primary)]">{item.examTitle}</h3>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                    {item.awarded} / {item.maxMarks}{' '}
                    <span className="text-xs font-semibold text-[var(--text-muted)]">({item.pct}%)</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openMarksheet(item.examId, item.attemptId, true, 'marksheets')}
                  className="ss-btn-primary w-full rounded-xl py-2 text-xs font-semibold"
                >
                  Open Marksheet
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
