import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2, Play } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AssessmentQuestion, QuestionType, WorksheetRecord } from '../types/studysprint';
import { generateId } from '../utils/storage';

export const WorksheetCenterPage: React.FC = () => {
  const { subjects, worksheets, addWorksheet, deleteWorksheet, submitWorksheetAttempt, pushToast } =
    useStudy();

  const [mode, setMode] = useState<'list' | 'create' | 'attempt'>('list');
  const [activeWs, setActiveWs] = useState<WorksheetRecord | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [submittedResult, setSubmittedResult] = useState<{
    autoMarks: number;
    gradableMaxMarks: number;
  } | null>(null);

  // Builder state
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [topic, setTopic] = useState('');
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState(['', '', '', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [qAnswerKey, setQAnswerKey] = useState('');
  const [qMarks, setQMarks] = useState('2');

  const addQuestion = () => {
    if (!qPrompt.trim()) return;
    const item: AssessmentQuestion = {
      id: generateId('wq'),
      subjectId,
      type: qType,
      prompt: qPrompt.trim(),
      marks: Math.max(1, Number(qMarks) || 1),
      ...(qType === 'mcq'
        ? {
            options: qOptions.map((o, i) => o.trim() || `Option ${i + 1}`),
            correctIndex: qCorrectIndex,
          }
        : { answerKey: qAnswerKey.trim() }),
    };
    setQuestions((p) => [...p, item]);
    setQPrompt('');
    setQOptions(['', '', '', '']);
    setQAnswerKey('');
  };

  const handleCreateWorksheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || questions.length === 0) {
      pushToast('error', 'Enter a worksheet title and add at least one question.');
      return;
    }
    addWorksheet({
      title: title.trim(),
      subjectId,
      topic: topic.trim() || 'Practice Set',
      isSample: false,
      questions,
    });
    setTitle('');
    setTopic('');
    setQuestions([]);
    setMode('list');
    pushToast('success', 'Worksheet saved');
  };

  const startWorksheet = (ws: WorksheetRecord) => {
    setActiveWs(ws);
    setAnswers({});
    setSubmittedResult(null);
    setMode('attempt');
  };

  const submitWorksheet = () => {
    if (!activeWs) return;
    let autoMarks = 0;
    let gradableMaxMarks = 0;

    activeWs.questions.forEach((q) => {
      const ans = answers[q.id];
      if (q.type === 'mcq' && typeof q.correctIndex === 'number') {
        gradableMaxMarks += q.marks;
        if (ans === q.correctIndex) autoMarks += q.marks;
      } else if (q.type === 'short' && q.answerKey) {
        gradableMaxMarks += q.marks;
        if (String(ans || '').trim().toLowerCase() === q.answerKey.trim().toLowerCase()) {
          autoMarks += q.marks;
        }
      }
    });

    submitWorksheetAttempt(activeWs.id, {
      submittedAt: Date.now(),
      answers,
      autoMarks,
      gradableMaxMarks,
    });
    setSubmittedResult({ autoMarks, gradableMaxMarks });
    pushToast('success', 'Worksheet submitted and recorded');
  };

  return (
    <div className="space-y-6 ss-enter">
      <div className="ss-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Worksheet Center
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Create custom MCQ, short-answer, and long-answer practice worksheets with deterministic answer-key checking
          </p>
        </div>

        <div className="flex items-center gap-2">
          {mode !== 'list' && (
            <button
              type="button"
              onClick={() => setMode('list')}
              className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              Back to Worksheets
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('create')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Worksheet</span>
          </button>
        </div>
      </div>

      {mode === 'list' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {worksheets.map((ws) => {
            const sub = subjects.find((s) => s.id === ws.subjectId);
            const last = ws.attempts[ws.attempts.length - 1];
            return (
              <div key={ws.id} className="ss-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {sub?.name || 'Subject'} · {ws.topic} · {ws.questions.length} questions
                        {ws.isSample ? ' · Sample Worksheet' : ''}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                        {ws.title}
                      </h3>
                    </div>
                    {!ws.isSample && (
                      <button
                        type="button"
                        onClick={() => deleteWorksheet(ws.id)}
                        aria-label={`Delete ${ws.title}`}
                        className="rounded p-1 text-[var(--text-muted)] hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                  <span className="text-xs text-[var(--text-muted)]">
                    {last
                      ? `Last auto-checked: ${last.autoMarks}/${last.gradableMaxMarks}`
                      : `${ws.attempts.length} attempt(s)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => startWorksheet(ws)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Attempt</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === 'create' && (
        <form onSubmit={handleCreateWorksheet} className="ss-card rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Worksheet Title"
              className="ss-input rounded-lg px-3 py-2 text-xs"
              required
            />
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="ss-input rounded-lg px-3 py-2 text-xs"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic"
              className="ss-input rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value as QuestionType)}
                className="ss-input rounded-lg px-3 py-2 text-xs"
              >
                <option value="mcq">Multiple Choice</option>
                <option value="short">Short Answer</option>
                <option value="long">Long Answer</option>
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={qMarks}
                onChange={(e) => setQMarks(e.target.value)}
                placeholder="Marks"
                className="ss-input rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>

            <input
              type="text"
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Question prompt..."
              className="ss-input w-full rounded-lg px-3 py-2 text-xs"
            />

            {qType === 'mcq' ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {qOptions.map((o, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="wsCorrect"
                      checked={qCorrectIndex === idx}
                      onChange={() => setQCorrectIndex(idx)}
                    />
                    <input
                      type="text"
                      value={o}
                      onChange={(e) =>
                        setQOptions((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))
                      }
                      placeholder={`Option ${idx + 1}`}
                      className="ss-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <input
                type="text"
                value={qAnswerKey}
                onChange={(e) => setQAnswerKey(e.target.value)}
                placeholder="Answer key / model solution"
                className="ss-input w-full rounded-lg px-3 py-2 text-xs"
              />
            )}

            <button
              type="button"
              onClick={addQuestion}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              + Add Question
            </button>
          </div>

          {questions.length > 0 && (
            <div className="space-y-2">
              {questions.map((q, i) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <span>
                    {i + 1}. [{q.type.toUpperCase()}] {q.prompt}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuestions((p) => p.filter((x) => x.id !== q.id))}
                    className="text-red-500"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            Save Worksheet
          </button>
        </form>
      )}

      {mode === 'attempt' && activeWs && (
        <div className="ss-card rounded-2xl p-6 space-y-5">
          <div>
            <p className="text-xs text-[var(--text-muted)]">
              {activeWs.topic} {activeWs.isSample ? '· Sample Worksheet' : ''}
            </p>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{activeWs.title}</h3>
          </div>

          {submittedResult && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-500">
              Deterministic Score (MCQs & Exact Answer Keys):{' '}
              <strong className="font-mono">
                {submittedResult.autoMarks} / {submittedResult.gradableMaxMarks}
              </strong>
              . Long-answer items reveal their reference solution below for self-review.
            </div>
          )}

          <div className="space-y-4">
            {activeWs.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>
                    Q{idx + 1} · {q.type.toUpperCase()}
                  </span>
                  <span className="font-mono">{q.marks} marks</span>
                </div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{q.prompt}</p>

                {q.type === 'mcq' && q.options ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs ${
                          answers[q.id] === oIdx
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : q.type === 'short' ? (
                  <input
                    type="text"
                    value={String(answers[q.id] || '')}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    className="ss-input w-full rounded-lg px-3 py-2 text-xs"
                    placeholder="Enter short answer..."
                  />
                ) : (
                  <textarea
                    rows={3}
                    value={String(answers[q.id] || '')}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    className="ss-input w-full rounded-lg p-3 text-xs"
                    placeholder="Write long answer..."
                  />
                )}

                {submittedResult && (
                  <p className="text-[11px] text-[var(--accent-secondary)]">
                    Answer Key / Solution:{' '}
                    {q.type === 'mcq' ? q.options?.[q.correctIndex ?? 0] : q.answerKey || 'Self-review'}
                  </p>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={submitWorksheet}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Submit Worksheet</span>
          </button>
        </div>
      )}
    </div>
  );
};
