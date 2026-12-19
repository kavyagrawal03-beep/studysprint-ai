import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calculator, Delete, Ruler, Shapes, Sigma } from 'lucide-react';
import { evaluateMathExpression } from '../utils/analytics';
import {
  UNIT_CATEGORIES,
  UnitCategory,
  convertUnitValue,
  gcd,
  solveLinearEquation,
  solveQuadraticEquation,
} from '../utils/mathTools';

export const CalculatorPage: React.FC = () => {
  const [toolTab, setToolTab] = useState<'scientific' | 'solver' | 'converter' | 'geometry'>('scientific');

  // Scientific calculator state
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState<string>('0');
  const [error, setError] = useState<string | null>(null);
  const [angleMode, setAngleMode] = useState<'DEG' | 'RAD'>('DEG');
  const [history, setHistory] = useState<{ expr: string; res: string }[]>([]);

  // Solver state
  const [solverMode, setSolverMode] = useState<'quadratic' | 'linear'>('quadratic');
  const [coefA, setCoefA] = useState('1');
  const [coefB, setCoefB] = useState('-5');
  const [coefC, setCoefC] = useState('6');
  const [fracNum, setFracNum] = useState('24');
  const [fracDen, setFracDen] = useState('36');
  const [pctPart, setPctPart] = useState('42');
  const [pctWhole, setPctWhole] = useState('50');

  // Unit converter state
  const [unitCat, setUnitCat] = useState<UnitCategory>('length');
  const [unitVal, setUnitVal] = useState('5');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('m');

  // Geometry state
  const [geoShape, setGeoShape] = useState<'circle' | 'triangle' | 'cylinder' | 'sphere'>('circle');
  const [geoR, setGeoR] = useState('7');
  const [geoH, setGeoH] = useState('10');

  const append = useCallback((val: string) => {
    setError(null);
    setExpr((e) => e + val);
  }, []);

  const clearAll = useCallback(() => {
    setExpr('');
    setResult('0');
    setError(null);
  }, []);

  const backspace = useCallback(() => {
    setError(null);
    setExpr((e) => e.slice(0, -1));
  }, []);

  const exprRef = useRef(expr);
  const angleModeRef = useRef(angleMode);
  exprRef.current = expr;
  angleModeRef.current = angleMode;

  const evaluateNow = useCallback(() => {
    const current = exprRef.current;
    if (!current.trim()) return;
    try {
      const val = evaluateMathExpression(current, angleModeRef.current);
      const formatted = String(val);
      setResult(formatted);
      setError(null);
      setHistory((h) => [{ expr: current, res: formatted }, ...h.slice(0, 14)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid expression');
    }
  }, []);

  useEffect(() => {
    if (toolTab !== 'scientific') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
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
  }, [toolTab, append, backspace, clearAll, evaluateNow]);

  const equationSolution = useMemo(() => {
    const a = Number(coefA);
    const b = Number(coefB);
    const c = Number(coefC);
    return solverMode === 'quadratic'
      ? solveQuadraticEquation(a, b, c)
      : solveLinearEquation(a, b);
  }, [solverMode, coefA, coefB, coefC]);

  const simplifiedFraction = useMemo(() => {
    const n = Number(fracNum);
    const d = Number(fracDen);
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return 'Undefined (denominator ≠ 0)';
    const g = gcd(n, d);
    return `${Math.trunc(n) / g} / ${Math.trunc(d) / g} (HCF = ${g})`;
  }, [fracNum, fracDen]);

  const pctOutput = useMemo(() => {
    const p = Number(pctPart);
    const w = Number(pctWhole);
    if (!Number.isFinite(p) || !Number.isFinite(w) || w === 0) return '—';
    return `${((p / w) * 100).toFixed(2).replace(/\.?0+$/, '')}%`;
  }, [pctPart, pctWhole]);

  const convertedOutput = useMemo(() => {
    const v = Number(unitVal);
    if (!Number.isFinite(v)) return '0';
    const out = convertUnitValue(unitCat, v, fromUnit, toUnit);
    return out.toFixed(6).replace(/\.?0+$/, '');
  }, [unitCat, unitVal, fromUnit, toUnit]);

  const handleCategoryChange = (nextCat: UnitCategory) => {
    setUnitCat(nextCat);
    const units = UNIT_CATEGORIES[nextCat].units;
    setFromUnit(units[0].id);
    setToUnit(units[Math.min(1, units.length - 1)].id);
  };

  const geoResults = useMemo(() => {
    const r = Math.max(0, Number(geoR) || 0);
    const h = Math.max(0, Number(geoH) || 0);
    const fmt = (n: number) => n.toFixed(4).replace(/\.?0+$/, '');
    if (geoShape === 'circle') {
      return [
        { label: 'Circumference (2πr)', value: fmt(2 * Math.PI * r) },
        { label: 'Area (πr²)', value: fmt(Math.PI * r * r) },
      ];
    }
    if (geoShape === 'triangle') {
      return [
        { label: 'Area (½ × b × h)', value: fmt(0.5 * r * h) },
        { label: 'Right-Triangle Hypotenuse (√(b²+h²))', value: fmt(Math.hypot(r, h)) },
      ];
    }
    if (geoShape === 'cylinder') {
      return [
        { label: 'Curved Surface Area (2πrh)', value: fmt(2 * Math.PI * r * h) },
        { label: 'Total Surface Area (2πr(r+h))', value: fmt(2 * Math.PI * r * (r + h)) },
        { label: 'Volume (πr²h)', value: fmt(Math.PI * r * r * h) },
      ];
    }
    return [
      { label: 'Surface Area (4πr²)', value: fmt(4 * Math.PI * r * r) },
      { label: 'Volume (4/3 πr³)', value: fmt((4 / 3) * Math.PI * Math.pow(r, 3)) },
    ];
  }, [geoShape, geoR, geoH]);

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
    <div className="space-y-6 ss-enter">
      {/* Tool Switcher Header */}
      <div className="ss-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Math Toolkit &amp; Scientific Calculator</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Scientific expression evaluator, step-by-step equation solver, unit converter, and geometry helper
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1">
          {[
            { id: 'scientific' as const, label: 'Scientific Calc', icon: Calculator },
            { id: 'solver' as const, label: 'Equation & Ratio Solver', icon: Sigma },
            { id: 'converter' as const, label: 'Unit Converter', icon: Ruler },
            { id: 'geometry' as const, label: 'Geometry & Formulas', icon: Shapes },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setToolTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  toolTab === t.id ? 'bg-white text-[#4F46E5] shadow-2xs' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {toolTab === 'scientific' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="ss-card rounded-2xl p-6 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Keyboard &amp; button expression support
              </span>
              <button
                type="button"
                onClick={() => setAngleMode((m) => (m === 'DEG' ? 'RAD' : 'DEG'))}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-xs font-bold text-[#4F46E5]"
              >
                {angleMode}
              </button>
            </div>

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
                {error ? <span className="text-sm text-[#EF4444]">{error}</span> : result}
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {sciButtons.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => append(b.val)}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-2.5 font-mono text-xs font-semibold text-[var(--text-secondary)] hover:bg-white hover:text-[var(--text-primary)]"
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={clearAll}
                className="col-span-2 rounded-xl border border-red-200 bg-red-50 py-3 text-xs font-bold text-[#EF4444]"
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
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-3 font-mono text-xs font-semibold text-[#4F46E5]"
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
                        ? 'border-indigo-200 bg-[var(--accent-soft)] text-[#4F46E5]'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {k}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={evaluateNow}
                className="col-span-4 rounded-xl bg-[#4F46E5] py-3.5 font-mono text-base font-bold text-white"
              >
                =
              </button>
            </div>
          </div>

          <div className="ss-card rounded-2xl p-5 lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Calculation History</h3>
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
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left hover:border-[#4F46E5]"
                  >
                    <span className="font-mono text-xs text-[var(--text-secondary)] truncate mr-2">{item.expr}</span>
                    <span className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      = {item.res}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {toolTab === 'solver' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="ss-card rounded-2xl p-6 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Step-by-Step Equation Solver
              </h3>
              <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSolverMode('quadratic')}
                  className={`rounded-md px-3 py-1 font-semibold ${
                    solverMode === 'quadratic' ? 'bg-white text-[#4F46E5]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  Quadratic (ax² + bx + c = 0)
                </button>
                <button
                  type="button"
                  onClick={() => setSolverMode('linear')}
                  className={`rounded-md px-3 py-1 font-semibold ${
                    solverMode === 'linear' ? 'bg-white text-[#4F46E5]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  Linear (ax + b = 0)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">a</label>
                <input
                  type="number"
                  value={coefA}
                  onChange={(e) => setCoefA(e.target.value)}
                  className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">b</label>
                <input
                  type="number"
                  value={coefB}
                  onChange={(e) => setCoefB(e.target.value)}
                  className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
              {solverMode === 'quadratic' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">c</label>
                  <input
                    type="number"
                    value={coefC}
                    onChange={(e) => setCoefC(e.target.value)}
                    className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                  />
                </div>
              )}
            </div>

            {equationSolution.valid ? (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-2.5">
                <p className="font-mono text-sm font-bold text-[#4338CA]">
                  Solution: {equationSolution.roots.join(' , ')}
                </p>
                <ol className="list-decimal pl-5 space-y-1 text-xs text-[var(--text-primary)]">
                  {equationSolution.steps.map((st, idx) => (
                    <li key={idx} className="font-mono">
                      {st}
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <p className="text-xs text-[#EF4444]">{equationSolution.error}</p>
            )}
          </div>

          <div className="ss-card rounded-2xl p-6 lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Fraction / Ratio Simplifier</h3>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={fracNum}
                  onChange={(e) => setFracNum(e.target.value)}
                  className="ss-input w-24 rounded-xl px-3 py-2 font-mono text-xs"
                />
                <span className="font-mono text-sm text-[var(--text-muted)]">/</span>
                <input
                  type="number"
                  value={fracDen}
                  onChange={(e) => setFracDen(e.target.value)}
                  className="ss-input w-24 rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
              <p className="font-mono text-xs font-bold text-[#047857]">Simplified: {simplifiedFraction}</p>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-4 space-y-2">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Percentage Calculator</h3>
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="number"
                  value={pctPart}
                  onChange={(e) => setPctPart(e.target.value)}
                  className="ss-input w-24 rounded-xl px-3 py-2 font-mono text-xs"
                />
                <span className="text-[var(--text-muted)]">out of</span>
                <input
                  type="number"
                  value={pctWhole}
                  onChange={(e) => setPctWhole(e.target.value)}
                  className="ss-input w-24 rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
              <p className="font-mono text-lg font-bold text-[#4F46E5]">{pctOutput}</p>
            </div>
          </div>
        </div>
      )}

      {toolTab === 'converter' && (
        <div className="ss-card rounded-2xl p-6 space-y-5 max-w-3xl">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Scientific Unit Converter</h3>

          <div className="flex flex-wrap gap-2">
            {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  unitCat === cat
                    ? 'border-[#4F46E5] bg-[var(--accent-soft)] text-[#4338CA]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {UNIT_CATEGORIES[cat].label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Value</label>
              <input
                type="number"
                value={unitVal}
                onChange={(e) => setUnitVal(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 font-mono text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">From</label>
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {UNIT_CATEGORIES[unitCat].units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">To</label>
              <select
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {UNIT_CATEGORIES[unitCat].units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <p className="text-xs text-[#047857]">Converted Value</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
              {unitVal || '0'} {fromUnit} = {convertedOutput} {toUnit}
            </p>
          </div>
        </div>
      )}

      {toolTab === 'geometry' && (
        <div className="ss-card rounded-2xl p-6 space-y-5 max-w-3xl">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Geometry &amp; Mensuration Calculator</h3>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'circle', label: 'Circle' },
                { id: 'triangle', label: 'Triangle' },
                { id: 'cylinder', label: 'Cylinder' },
                { id: 'sphere', label: 'Sphere' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setGeoShape(s.id)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
                  geoShape === s.id
                    ? 'border-[#4F46E5] bg-[var(--accent-soft)] text-[#4338CA]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                {geoShape === 'triangle' ? 'Base (b)' : 'Radius (r)'}
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={geoR}
                onChange={(e) => setGeoR(e.target.value)}
                className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
              />
            </div>
            {(geoShape === 'triangle' || geoShape === 'cylinder') && (
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Height (h)</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={geoH}
                  onChange={(e) => setGeoH(e.target.value)}
                  className="ss-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {geoResults.map((res) => (
              <div key={res.label} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                <p className="text-[11px] text-[var(--text-muted)]">{res.label}</p>
                <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">{res.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
