import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bot,
  CheckCircle2,
  Download,
  FileCheck2,
  Loader2,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ExamAttempt, ExamRecord } from '../types/studysprint';
import { buildMarksheetData } from '../utils/analytics';
import { generateMarksheetRemarkWithAI } from '../services/aiClient';
import { downloadTextFile } from '../utils/storage';

interface MarksheetReportCardProps {
  exam: ExamRecord;
  attempt: ExamAttempt;
  animateOpen?: boolean;
  onReturn?: () => void;
}

export const MarksheetReportCard: React.FC<MarksheetReportCardProps> = ({
  exam,
  attempt,
  animateOpen = true,
  onReturn,
}) => {
  const { profile, subjects, saveAttemptMarksheetInsight, aiStatus, pushToast } = useStudy();

  const sheet = buildMarksheetData({ exam, attempt, profile, subjects });

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [coverPhase, setCoverPhase] = useState<boolean>(Boolean(animateOpen && !prefersReducedMotion));
  const [animKey, setAnimKey] = useState(0);
  const [displayPct, setDisplayPct] = useState<number>(
    animateOpen && !prefersReducedMotion ? 0 : sheet.overallPercent
  );
  const [remarkLoading, setRemarkLoading] = useState(false);

  // Brief report card folder preview -> smooth unfold
  useEffect(() => {
    if (!animateOpen || prefersReducedMotion) {
      setCoverPhase(false);
      setDisplayPct(sheet.overallPercent);
      return;
    }
    setCoverPhase(true);
    setDisplayPct(0);
    const openTimer = setTimeout(() => {
      setCoverPhase(false);
    }, 520);
    return () => clearTimeout(openTimer);
  }, [animateOpen, prefersReducedMotion, exam.id, attempt.id, animKey, sheet.overallPercent]);

  // Smooth numeric percentage count-up once unfolded
  useEffect(() => {
    if (coverPhase || prefersReducedMotion) {
      if (!coverPhase) setDisplayPct(sheet.overallPercent);
      return;
    }
    let frame = 0;
    const totalFrames = 24;
    const timer = setInterval(() => {
      frame += 1;
      const eased = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplayPct(Math.round(sheet.overallPercent * eased));
      if (frame >= totalFrames) {
        clearInterval(timer);
        setDisplayPct(sheet.overallPercent);
      }
    }, 24);
    return () => clearInterval(timer);
  }, [coverPhase, prefersReducedMotion, sheet.overallPercent]);

  const handleGenerateAIRemark = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) {
      pushToast('error', 'AI service is unavailable or disabled in Settings.');
      return;
    }
    setRemarkLoading(true);
    try {
      const snapshot = {
        examTitle: sheet.examTitle,
        examDate: sheet.examDate,
        totalMarksObtained: sheet.totalMarksObtained,
        totalMaxMarks: sheet.totalMaxMarks,
        overallPercent: sheet.overallPercent,
        overallGrade: sheet.overallGrade.label,
        resultStatus: sheet.resultStatus,
        subjectBreakdown: sheet.subjectRows.map((r) => ({
          subject: r.subjectName,
          obtained: r.marksObtained,
          maxMarks: r.maxMarks,
          percentage: r.percentage,
          grade: r.grade,
          status: r.status,
        })),
        coveredChapters: sheet.coveredChapters,
        excludedChapters: sheet.excludedChapters,
        correctCount: sheet.correctCount,
        wrongCount: sheet.wrongCount,
        unattemptedCount: sheet.unattemptedCount,
      };
      const res = await generateMarksheetRemarkWithAI({
        marksheetSnapshot: snapshot,
        studentClass: profile.studentClass,
        board: profile.board,
        model: profile.aiModel,
      });
      saveAttemptMarksheetInsight(exam.id, attempt.id, {
        ...res,
        generatedAt: Date.now(),
        aiGenerated: true,
      });
      pushToast('success', 'Teacher remarks & academic insights generated');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to generate teacher remarks');
    } finally {
      setRemarkLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    const rowsHtml = sheet.subjectRows
      .map(
        (r) =>
          `<tr><td>${r.subjectName}</td><td>${r.maxMarks}</td><td>${
            r.marksObtained !== null ? r.marksObtained : '—'
          }</td><td>${r.percentage !== null ? `${r.percentage}%` : '—'}</td><td>${r.grade}</td><td>${
            r.status
          }</td></tr>`
      )
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${sheet.examTitle} - Marksheet</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#172033;background:#fff}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left;font-size:13px}th{background:#f8fafc}.hdr{border-bottom:2px solid #172033;padding-bottom:12px;margin-bottom:16px}.note{font-size:11px;color:#64748b;margin-top:24px}</style></head><body><div class="hdr"><h2>${sheet.schoolName}</h2><p>Personal Academic Progress Marksheet (Unofficial) · Session ${sheet.academicSession}</p><p><strong>Student:</strong> ${sheet.studentName} | <strong>Class:</strong> ${sheet.studentClass}-${sheet.section} | <strong>Roll No:</strong> ${sheet.rollNumber}</p><p><strong>Examination:</strong> ${sheet.examTitle} | <strong>Date:</strong> ${sheet.examDate}</p></div><table><thead><tr><th>Subject</th><th>Max Marks</th><th>Marks Obtained</th><th>Percentage</th><th>Grade</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody><tfoot><tr><th>Total</th><th>${sheet.totalMaxMarks}</th><th>${sheet.totalMarksObtained}</th><th>${sheet.overallPercent}%</th><th>${sheet.overallGrade.label}</th><th>${sheet.resultStatus}</th></tr></tfoot></table>${
      attempt.marksheetInsight
        ? `<p><strong>Teacher Remark:</strong> ${attempt.marksheetInsight.teacherRemark}</p>`
        : ''
    }<p class="note">Unofficial StudySprint personal assessment report generated on ${new Date(
      attempt.submittedAt
    ).toLocaleDateString()}.</p></body></html>`;
    downloadTextFile(`marksheet-${sheet.examDate}-${sheet.studentName.replace(/\s+/g, '_')}.html`, html, 'text/html');
    pushToast('success', 'Report card HTML downloaded');
  };

  const insight = attempt.marksheetInsight;

  return (
    <div className="space-y-4">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print ss-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {onReturn && (
            <button
              type="button"
              onClick={onReturn}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Test Results</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setAnimKey((k) => k + 1)}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#6366F1]" />
            <span>Replay Reveal</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateAIRemark}
            disabled={remarkLoading || !profile.aiEnabled || !aiStatus.configured}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-[#4F46E5] disabled:opacity-50"
          >
            {remarkLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
            <span>{insight ? 'Refresh AI Remarks' : 'Generate AI Teacher Remarks'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span>Print Marksheet</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            title="Choose Save as PDF in print dialog"
            className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <span>Export HTML</span>
          </button>
        </div>
      </div>

      {/* Closed Report Card Cover Preview */}
      {coverPhase ? (
        <div className="ss-keep-light ss-card mx-auto max-w-4xl rounded-3xl border-2 border-[#CBD5E1] bg-white p-10 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
            <FileCheck2 className="h-7 w-7" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-[#64748B]">
            Academic Assessment Report Card
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#172033]">{sheet.schoolName}</h3>
          <p className="mt-1 text-xs text-[#64748B]">
            Opening marksheet for {sheet.studentName} · {sheet.examTitle}...
          </p>
          <button
            type="button"
            onClick={() => {
              setCoverPhase(false);
              setDisplayPct(sheet.overallPercent);
            }}
            className="mt-5 ss-btn-secondary rounded-xl px-4 py-1.5 text-xs font-semibold"
          >
            Open Instantly
          </button>
        </div>
      ) : (
        /* Formal White Paper School Marksheet */
        <div
          key={animKey}
          className="ss-keep-light print-only-area ss-marksheet-unfold mx-auto max-w-4xl rounded-3xl border-2 border-[#CBD5E1] bg-white p-6 sm:p-10 text-[#172033] shadow-lg space-y-6"
        >
          {/* Stage 1: School Letterhead + Student Bio */}
          <div className="ss-marksheet-stage-1 border-b-2 border-[#172033] pb-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#4F46E5] font-display text-xl font-bold">
                  {sheet.schoolName.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">
                    {sheet.schoolName}
                  </h2>
                  <p className="text-xs font-medium text-[#64748B]">
                    Personal Academic Progress Marksheet · Session {sheet.academicSession} (Unofficial Report)
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${
                    sheet.resultStatus === 'PASS'
                      ? 'border-emerald-300 bg-emerald-50 text-[#047857]'
                      : 'border-amber-300 bg-amber-50 text-amber-800'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>RESULT: {sheet.resultStatus}</span>
                </span>
                <p className="mt-1 text-[11px] font-mono text-[#64748B]">
                  Exam Date: {sheet.examDate}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-[#64748B]">Student Name</p>
                <p className="mt-0.5 font-semibold text-[#172033]">{sheet.studentName}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Class &amp; Section</p>
                <p className="mt-0.5 font-semibold text-[#172033]">
                  Class {sheet.studentClass} — {sheet.section}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Roll Number</p>
                <p className="mt-0.5 font-mono font-semibold text-[#172033]">{sheet.rollNumber}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Examination</p>
                <p className="mt-0.5 font-semibold text-[#172033] truncate" title={sheet.examTitle}>
                  {sheet.examTitle}
                </p>
              </div>
            </div>
          </div>

          {/* Stage 2: Subject-Wise Marks Table */}
          <div className="ss-marksheet-stage-2 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-xs">
              <thead>
                <tr className="border-y border-[#CBD5E1] bg-[#F8FAFC] text-[#475569]">
                  <th className="py-2.5 px-3 text-left font-bold">Subject</th>
                  <th className="py-2.5 px-3 text-right font-bold">Max Marks</th>
                  <th className="py-2.5 px-3 text-right font-bold">Marks Obtained</th>
                  <th className="py-2.5 px-3 text-right font-bold">Percentage</th>
                  <th className="py-2.5 px-3 text-center font-bold">Grade</th>
                  <th className="py-2.5 px-3 text-right font-bold">Remarks / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EDF3]">
                {sheet.subjectRows.map((row) => (
                  <tr key={row.subjectId} className="hover:bg-[#F8FAFC]/60">
                    <td className="py-3 px-3 font-semibold text-[#172033]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: row.subjectColor }}
                        />
                        {row.subjectName}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {row.maxMarks}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-[#172033]">
                      {row.marksObtained !== null ? row.marksObtained : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {row.percentage !== null ? `${row.percentage}%` : '—'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className="inline-block rounded-lg border px-2 py-0.5 font-mono text-[11px] font-bold"
                        style={{
                          borderColor: `${row.gradeColor}40`,
                          backgroundColor: `${row.gradeColor}14`,
                          color: row.gradeColor,
                        }}
                      >
                        {row.grade}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right text-[11px] text-[#64748B]">{row.status}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#172033] bg-[#F8FAFC] font-bold text-[#172033]">
                  <td className="py-3 px-3">GRAND TOTAL</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{sheet.totalMaxMarks}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{sheet.totalMarksObtained}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{displayPct}%</td>
                  <td className="py-3 px-3 text-center font-mono" style={{ color: sheet.overallGrade.colorHex }}>
                    {sheet.overallGrade.label}
                  </td>
                  <td className="py-3 px-3 text-right text-[11px]">{sheet.overallGrade.remark}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Stage 3: Summary Metrics & Highlights */}
          <div className="ss-marksheet-stage-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-3.5 text-center">
              <p className="text-[11px] text-[#64748B]">Overall Percentage</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#3B82F6]">{displayPct}%</p>
            </div>
            <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-3.5 text-center">
              <p className="text-[11px] text-[#64748B]">Overall Grade</p>
              <p
                className="mt-1 font-mono text-2xl font-bold"
                style={{ color: sheet.overallGrade.colorHex }}
              >
                {sheet.overallGrade.label}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-3.5 text-center">
              <p className="text-[11px] text-[#64748B]">Accuracy Tally</p>
              <p className="mt-1 font-mono text-sm font-bold text-[#172033]">
                {sheet.correctCount}✓ · {sheet.wrongCount}✕ · {sheet.unattemptedCount}—
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-3.5 text-center">
              <p className="text-[11px] text-[#64748B]">Time Taken</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
                {Math.floor(sheet.timeSpentSeconds / 60)}m {sheet.timeSpentSeconds % 60}s
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            {sheet.highestSubject && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <span className="font-semibold text-[#047857]">Highest Scoring Subject: </span>
                <span className="text-[#172033]">
                  {sheet.highestSubject.subjectName} ({sheet.highestSubject.marksObtained}/
                  {sheet.highestSubject.maxMarks} · {sheet.highestSubject.percentage}%)
                </span>
              </div>
            )}
            {sheet.weakestSubject && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                <span className="font-semibold text-amber-800">Needs More Attention: </span>
                <span className="text-[#172033]">
                  {sheet.weakestSubject.subjectName} ({sheet.weakestSubject.marksObtained}/
                  {sheet.weakestSubject.maxMarks} · {sheet.weakestSubject.percentage}%)
                </span>
              </div>
            )}
          </div>

          {/* Chapter coverage */}
          {(sheet.coveredChapters.length > 0 || sheet.excludedChapters.length > 0) && (
            <div className="rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-3 text-xs space-y-1">
              {sheet.coveredChapters.length > 0 && (
                <p>
                  <strong>Syllabus Covered:</strong> {sheet.coveredChapters.join(', ')}
                </p>
              )}
              {sheet.excludedChapters.length > 0 && (
                <p className="text-[#64748B]">
                  <strong>Excluded Chapters (Not Tested):</strong> {sheet.excludedChapters.join(', ')}
                </p>
              )}
            </div>
          )}

          {/* Stage 4: Teacher Remarks & Grading Key + Signatures */}
          <div className="ss-marksheet-stage-4 space-y-5">
            <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#172033]">
                  <Sparkles className="h-4 w-4 text-[#6366F1]" />
                  <span>Teacher Remarks &amp; Performance Insights</span>
                </h4>
                <span className="text-[11px] text-[#64748B]">
                  {insight ? 'AI-Assisted Teacher Review' : 'Automated Summary'}
                </span>
              </div>

              {insight ? (
                <div className="space-y-3 text-xs">
                  <p className="rounded-xl border border-[#E8EDF3] bg-white p-3 italic text-[#172033] leading-relaxed">
                    &ldquo;{insight.teacherRemark}&rdquo;
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-[#10B981]">Strengths</p>
                      <ul className="mt-1 list-disc pl-4 text-[#475569] space-y-0.5">
                        {insight.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#F59E0B]">Areas to Improve</p>
                      <ul className="mt-1 list-disc pl-4 text-[#475569] space-y-0.5">
                        {insight.areasToImprove.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#3B82F6]">Topics Mastered</p>
                      <ul className="mt-1 list-disc pl-4 text-[#475569] space-y-0.5">
                        {insight.topicsMastered.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#EF4444]">Revision &amp; Next Steps</p>
                      <ul className="mt-1 list-disc pl-4 text-[#475569] space-y-0.5">
                        {[...insight.topicsNeedingRevision, ...insight.recommendedNextSteps]
                          .slice(0, 4)
                          .map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#475569]">
                  Achieved {sheet.totalMarksObtained} out of {sheet.totalMaxMarks} marks ({sheet.overallPercent}% ·
                  Grade {sheet.overallGrade.label}).{' '}
                  {sheet.wrongCount > 0
                    ? `Review the ${sheet.wrongCount} incorrect item(s) in your Mistake Notebook and schedule a focused revision.`
                    : 'Strong accuracy across evaluated questions.'}
                </p>
              )}
            </div>

            {/* Transparent Configurable Grading Key */}
            <div className="rounded-xl border border-[#E8EDF3] p-3 text-[11px] text-[#64748B]">
              <p className="font-semibold text-[#172033] mb-1">
                Grading Scale Reference (Configurable in Settings — Unofficial)
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {sheet.gradingScaleUsed.map((g) => (
                  <span key={g.label} className="font-mono">
                    <strong>{g.label}</strong> (&ge;{g.minPercent}%): {g.remark}
                  </span>
                ))}
              </div>
            </div>

            {/* Blank Unofficial Signature Lines */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs">
              <div>
                <div className="mx-auto w-44 border-b border-[#94A3B8] pb-6" />
                <p className="mt-1.5 font-semibold text-[#172033]">Class Teacher Signature</p>
                <p className="text-[10px] text-[#64748B]">Blank line for optional review</p>
              </div>
              <div>
                <div className="mx-auto w-44 border-b border-[#94A3B8] pb-6" />
                <p className="mt-1.5 font-semibold text-[#172033]">Principal / Guardian Signature</p>
                <p className="text-[10px] text-[#64748B]">Unofficial personal report card</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
