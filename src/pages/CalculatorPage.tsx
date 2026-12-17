import React, { useEffect, useState } from 'react';
import { Delete } from 'lucide-react';
import { evaluateMathExpression } from '../utils/analytics';

export const CalculatorPage: React.FC = () => {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState<string>('0');
  const [error, setError] = useState<string | null>(null);
  const [angleMode, setAngleMode] = useState<'DEG' | 'RAD'>('DEG');
  const [history, setHistory] = useState<{ expr: string; res: string }[]>([]);

  const append = (val: string) => {
    setError(null);
    setExpr((e) => e + val);
  };

  const clearAll = () => {
    setExpr('');
    setResult('0');
    setError(null);
  };

  const backspace = () => {
    setError(null);
    setExpr((e) => e.slice(0, -1));
  };

  const evaluateNow = () => {
    if (!expr.trim()) return;
    try {
      const val = evaluateMathExpression(expr, angleMode);
      const formatted = String(val);
      setResult(formatted);
      setError(null);
      setHistory((h) => [{ expr, res: formatted }, ...h.slice(0, 14)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid expression');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^[0-9+\-*/().%^]$/.test(e.key)) {
        e.preventDefault();
        append(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        evaluateNow();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        clearAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const sciButtons = [
    { label: 'sin', val: 'sin(' },
    { label: 'cos', val: 'cos(' },
    { label: 'tan', val: 'tan(' },
    { label: '√', val: 'sqrt(' },
    { label: 'log', val: 'log(' },
    { label: 'ln', val: 'ln(' },
    { label: 'xʸ', val: '^' },
    { label: 'x²', val: '^2' },
    { label: 'π', val: 'π' },
    { label: 'e', val: 'e' },
    { label: '(', val: '(' },
    { label: ')', val: ')' },
  ];

  const mainKeys = [
    '7', '8', '9', '÷',
    '4', '5', '6', '×',
    '1', '2', '3', '-',
    '0', '.', '%', '+',
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 ss-enter">
      <div className="ss-card rounded-2xl p-6 lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Scientific Calculator
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Full keyboard support · Safe expression parser
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAngleMode((m) => (m === 'DEG' ? 'RAD' : 'DEG'))}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--accent-secondary)]"
          >
            {angleMode}
          </button>
        </div>

        {/* Display */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-right space-y-1">
          <input
            type="text"
            value={expr}
            onChange={(e) => {
              setExpr(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') evaluateNow();
            }}
            placeholder="0"
            aria-label="Calculator expression"
            className="w-full bg-transparent text-right font-mono text-sm text-[var(--text-secondary)] focus:outline-none"
          />
          <div className="font-mono text-3xl font-bold tabular-nums text-[var(--text-primary)] truncate">
            {error ? <span className="text-sm text-red-500">{error}</span> : result}
          </div>
        </div>

        {/* Scientific Row */}
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {sciButtons.map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={() => append(b.val)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-2.5 font-mono text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Controls + Numeric Pad */}
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={clearAll}
            className="col-span-2 rounded-xl border border-red-500/30 bg-red-500/10 py-3 text-xs font-bold text-red-500"
          >
            AC (Clear)
          </button>
          <button
            type="button"
            onClick={backspace}
            aria-label="Backspace"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-3 flex items-center justify-center text-[var(--text-primary)]"
          >
            <Delete className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => append(result !== '0' ? result : '')}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-3 font-mono text-xs font-semibold text-[var(--accent-secondary)]"
          >
            Ans
          </button>

          {mainKeys.map((k) => {
            const isOp = ['÷', '×', '-', '+', '%'].includes(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => append(k === '÷' ? '/' : k === '×' ? '*' : k)}
                className={`rounded-xl border py-3.5 font-mono text-sm font-semibold transition-colors ${
                  isOp
                    ? 'border-[var(--border-hairline)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {k}
              </button>
            );
          })}

          <button
            type="button"
            onClick={evaluateNow}
            className="col-span-4 rounded-xl bg-[var(--accent-primary)] py-3.5 font-mono text-base font-bold text-white"
          >
            =
          </button>
        </div>
      </div>

      {/* Calculation History Tape */}
      <div className="ss-card rounded-2xl p-5 lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Calculation History
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Clear History
            </button>
          )}
        </div>

        <div className="space-y-2 max-h-[420px] overflow-y-auto">
          {history.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">
              Evaluated expressions appear here. Click any past result to reuse it.
            </p>
          ) : (
            history.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setExpr(item.expr);
                  setResult(item.res);
                }}
                className="flex w-full items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left hover:border-[var(--accent-primary)] border border-[var(--border-hairline)]"
              >
                <span className="font-mono text-xs text-[var(--text-secondary)] truncate mr-2">
                  {item.expr}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                  = {item.res}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
