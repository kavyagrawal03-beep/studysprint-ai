import React, { useEffect, useRef, useState } from 'react';
import { Bot, Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { getTodayStr } from '../utils/date';
import { analyzePerformanceWithAI } from '../services/aiClient';

export const FocusCenterPage: React.FC = () => {
  const { subjects, focusSessions, recordFocusSession, profile, aiStatus, pushToast, isFullscreen, toggleFullscreen } = useStudy();

  const [mode, setMode] = useState<'focus' | 'shortBreak' | 'longBreak'>('focus');
  const [focusMins, setFocusMins] = useState(25);
  const [shortBreakMins, setShortBreakMins] = useState(5);
  const [longBreakMins, setLongBreakMins] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [topic, setTopic] = useState('');
  const [autoLogStudy, setAutoLogStudy] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [aiFocusTip, setAiFocusTip] = useState<string | null>(null);
  const [aiTipLoading, setAiTipLoading] = useState(false);

  const totalModeSeconds =
    (mode === 'focus' ? focusMins : mode === 'shortBreak' ? shortBreakMins : longBreakMins) * 60;

  const endTimestampRef = useRef<number | null>(null);
  const latestFocusConfigRef = useRef({
    mode,
    focusMins,
    shortBreakMins,
    longBreakMins,
    subjectId,
    topic,
    autoLogStudy,
    soundEnabled,
    recordFocusSession,
    pushToast,
  });
  latestFocusConfigRef.current = {
    mode,
    focusMins,
    shortBreakMins,
    longBreakMins,
    subjectId,
    topic,
    autoLogStudy,
    soundEnabled,
    recordFocusSession,
    pushToast,
  };

  const playChime = (enabled: boolean) => {
    if (!enabled) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 700);
    } catch {
      // audio blocked
    }
  };

  useEffect(() => {
    if (!running) {
      endTimestampRef.current = null;
      return;
    }
    endTimestampRef.current = Date.now() + secondsLeft * 1000;
    const interval = setInterval(() => {
      if (!endTimestampRef.current) return;
      const rem = Math.max(0, Math.round((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        setRunning(false);
        const cfg = latestFocusConfigRef.current;
        playChime(cfg.soundEnabled);
        const mins =
          cfg.mode === 'focus'
            ? cfg.focusMins
            : cfg.mode === 'shortBreak'
            ? cfg.shortBreakMins
            : cfg.longBreakMins;
        cfg.recordFocusSession(
          {
            date: getTodayStr(),
            mode: cfg.mode,
            durationMinutes: mins,
            subjectId: cfg.mode === 'focus' ? cfg.subjectId : undefined,
            topic: cfg.mode === 'focus' ? cfg.topic || 'Pomodoro Focus' : undefined,
          },
          cfg.autoLogStudy && cfg.mode === 'focus'
        );
        cfg.pushToast(
          'success',
          cfg.mode === 'focus'
            ? `Completed ${mins}m Focus session`
            : `Completed ${mins}m break`
        );
      }
    }, 500);

    return () => clearInterval(interval);
  }, [running]);

  const switchMode = (nextMode: 'focus' | 'shortBreak' | 'longBreak') => {
    setRunning(false);
    setMode(nextMode);
    const m = nextMode === 'focus' ? focusMins : nextMode === 'shortBreak' ? shortBreakMins : longBreakMins;
    setSecondsLeft(m * 60);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(totalModeSeconds);
  };

  const pct = totalModeSeconds > 0 ? Math.round(((totalModeSeconds - secondsLeft) / totalModeSeconds) * 100) : 0;
  const minsDisp = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisp = String(secondsLeft % 60).padStart(2, '0');

  const analyzeFocusWithAI = async () => {
    if (!profile.aiEnabled || !aiStatus.configured) return;
    setAiTipLoading(true);
    try {
      const res = await analyzePerformanceWithAI({
        snapshot: {
          focusSessionsCount: focusSessions.length,
          recentFocusSessions: focusSessions.slice(0, 12),
          preferredDuration: focusMins,
        },
        model: profile.aiModel,
      });
      setAiFocusTip(res.aiInterpretations.join(' ') || res.nextStepRecommendations[0]?.recommendation || null);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to analyze focus history.');
    } finally {
      setAiTipLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 ss-enter">
      {/* Main Timer Card */}
      <div className="ss-card rounded-2xl p-6 lg:col-span-7 flex flex-col items-center justify-between space-y-6">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)]">
            {[
              { id: 'focus', label: 'Focus' },
              { id: 'shortBreak', label: 'Short Break' },
              { id: 'longBreak', label: 'Long Break' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => switchMode(m.id as 'focus' | 'shortBreak' | 'longBreak')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  mode === m.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen focus' : 'Enter fullscreen focus'}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute chime' : 'Enable chime'}
              className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)]"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Circular Timer */}
        <div className="relative flex h-56 w-56 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
            <circle cx={100} cy={100} r={88} fill="none" stroke="var(--bg-elevated)" strokeWidth={10} />
            <circle
              cx={100}
              cy={100}
              r={88}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 88}
              strokeDashoffset={2 * Math.PI * 88 * (1 - pct / 100)}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-5xl font-bold tabular-nums text-[var(--text-primary)]">
              {minsDisp}:{secsDisp}
            </span>
            <span className="mt-1 text-xs text-[var(--text-muted)] capitalize">
              {mode === 'focus' ? 'Focus Sprint' : mode === 'shortBreak' ? 'Short Break' : 'Long Break'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-contrast)]"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{running ? 'Pause' : secondsLeft < totalModeSeconds ? 'Resume' : 'Start Focus'}</span>
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>

        {/* Custom Duration Settings */}
        <div className="grid w-full grid-cols-3 gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">Focus (min)</label>
            <input
              type="number"
              min={1}
              max={180}
              value={focusMins}
              onChange={(e) => {
                const v = Math.max(1, Number(e.target.value) || 25);
                setFocusMins(v);
                if (mode === 'focus' && !running) setSecondsLeft(v * 60);
              }}
              className="ss-input w-full rounded-lg px-2.5 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">Short Break (min)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={shortBreakMins}
              onChange={(e) => {
                const v = Math.max(1, Number(e.target.value) || 5);
                setShortBreakMins(v);
                if (mode === 'shortBreak' && !running) setSecondsLeft(v * 60);
              }}
              className="ss-input w-full rounded-lg px-2.5 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">Long Break (min)</label>
            <input
              type="number"
              min={1}
              max={90}
              value={longBreakMins}
              onChange={(e) => {
                const v = Math.max(1, Number(e.target.value) || 15);
                setLongBreakMins(v);
                if (mode === 'longBreak' && !running) setSecondsLeft(v * 60);
              }}
              className="ss-input w-full rounded-lg px-2.5 py-1.5 font-mono"
            />
          </div>
        </div>
      </div>

      {/* Session Context & History */}
      <div className="lg:col-span-5 space-y-4">
        <div className="ss-card rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Link Session to Subject
          </h3>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="ss-input w-full rounded-lg px-3 py-2 text-xs"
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
            placeholder="Topic (e.g., Rotational Motion)"
            className="ss-input w-full rounded-lg px-3 py-2 text-xs"
          />
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={autoLogStudy}
              onChange={(e) => setAutoLogStudy(e.target.checked)}
            />
            <span>Automatically log completed Focus sprints to Study History</span>
          </label>
          <p className="text-[11px] text-[var(--text-muted)]">
            Focus Center tracks only timer sessions run inside StudySprint; it does not monitor external apps or browser tabs.
          </p>
        </div>

        <div className="ss-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Completed Focus Sessions ({focusSessions.length})
            </h3>
            {profile.aiEnabled && aiStatus.configured && focusSessions.length > 0 && (
              <button
                type="button"
                onClick={analyzeFocusWithAI}
                disabled={aiTipLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)]"
              >
                <Bot className="h-3 w-3" />
                <span>{aiTipLoading ? 'Analyzing...' : 'AI Insight'}</span>
              </button>
            )}
          </div>

          {aiFocusTip && (
            <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] p-3 text-xs text-[var(--text-primary)]">
              <span className="font-semibold text-[var(--accent-primary)]">AI Focus Insight: </span>
              {aiFocusTip}
            </div>
          )}

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {focusSessions.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                Complete a Focus timer session to record it here.
              </p>
            ) : (
              focusSessions.map((fs) => {
                const sub = subjects.find((s) => s.id === fs.subjectId);
                return (
                  <div
                    key={fs.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">
                        {fs.mode === 'focus' ? sub?.name || 'Focus' : 'Break'} · {fs.topic || fs.mode}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">{fs.date}</p>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                      {fs.durationMinutes}m
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
