import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  CATEGORY_META,
  ChemicalElement,
  ElementCategory,
  PERIODIC_ELEMENTS,
} from '../data/periodicTable';

export const PeriodicTablePage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ElementCategory | 'all'>('all');
  const [selected, setSelected] = useState<ChemicalElement>(PERIODIC_ELEMENTS[0]);

  const matchingIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return new Set(
      PERIODIC_ELEMENTS.filter((el) => {
        if (categoryFilter !== 'all' && el.category !== categoryFilter) return false;
        if (q) {
          return (
            el.name.toLowerCase().includes(q) ||
            el.symbol.toLowerCase().includes(q) ||
            String(el.number) === q
          );
        }
        return true;
      }).map((e) => e.number)
    );
  }, [search, categoryFilter]);

  const filteredList = useMemo(
    () => PERIODIC_ELEMENTS.filter((el) => matchingIds.has(el.number)),
    [matchingIds]
  );

  const selectedMeta = CATEGORY_META[selected.category];

  return (
    <div className="space-y-6 ss-enter">
      {/* Controls & Search */}
      <div className="ss-card rounded-2xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 118 elements by name, symbol, or atomic number..."
            aria-label="Search periodic table"
            className="ss-input w-full rounded-lg py-2 pl-8 pr-3 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ElementCategory | 'all')}
            aria-label="Filter by element category"
            className="ss-input rounded-lg px-3 py-2 text-xs"
          >
            <option value="all">All Categories (118)</option>
            {(Object.keys(CATEGORY_META) as ElementCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Element Detail Panel */}
      <div className="ss-card rounded-2xl p-5 grid grid-cols-1 gap-5 lg:grid-cols-12 items-center">
        <div className="lg:col-span-3 flex items-center gap-4">
          <div
            className={`flex h-24 w-24 shrink-0 flex-col justify-between rounded-2xl border p-3 ${selectedMeta.bgClass} ${selectedMeta.borderClass}`}
          >
            <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-secondary)]">
              {selected.number}
            </span>
            <span className="font-display text-3xl font-extrabold text-[var(--text-primary)]">
              {selected.symbol}
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">{selected.atomicMass}</span>
          </div>

          <div>
            <p className={`text-xs font-semibold ${selectedMeta.textClass}`}>{selectedMeta.label}</p>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {selected.name}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Group {selected.group} · Period {selected.period} · {selected.phase}
            </p>
          </div>
        </div>

        <div className="lg:col-span-9 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-hairline)]">
            <p className="text-[11px] text-[var(--text-muted)]">Atomic Mass</p>
            <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
              {selected.atomicMass} u
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-hairline)]">
            <p className="text-[11px] text-[var(--text-muted)]">Electron Configuration</p>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
              {selected.electronConfig}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-hairline)]">
            <p className="text-[11px] text-[var(--text-muted)]">Standard Phase</p>
            <p className="mt-1 font-display text-sm font-bold text-[var(--text-primary)]">
              {selected.phase}
            </p>
          </div>
          <div className="sm:col-span-3 text-xs text-[var(--text-secondary)]">
            {selected.summary}
          </div>
        </div>
      </div>

      {/* Category Legend */}
      <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
        {(Object.keys(CATEGORY_META) as ElementCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter((prev) => (prev === cat ? 'all' : cat))}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1 border ${
              categoryFilter === cat
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                : 'border-transparent hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: CATEGORY_META[cat].color }} />
            <span>{CATEGORY_META[cat].label}</span>
          </button>
        ))}
      </div>

      {/* Desktop 18-Column Periodic Table Grid */}
      <div className="hidden lg:block ss-card rounded-2xl p-4 overflow-x-auto">
        <div
          className="grid gap-1 min-w-[920px]"
          style={{
            gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(10, auto)',
          }}
        >
          {PERIODIC_ELEMENTS.map((el) => {
            const meta = CATEGORY_META[el.category];
            const isMatch = matchingIds.has(el.number);
            const isSelected = selected.number === el.number;
            return (
              <button
                key={el.number}
                type="button"
                onClick={() => setSelected(el)}
                style={{ gridColumn: el.xpos, gridRow: el.ypos }}
                className={`flex flex-col items-start justify-between rounded-lg border p-1.5 text-left transition-all ${
                  meta.bgClass
                } ${meta.borderClass} ${
                  isSelected ? 'ring-2 ring-[var(--accent-primary)] scale-[1.04] z-10' : ''
                } ${isMatch ? 'opacity-100' : 'opacity-20'}`}
              >
                <span className="font-mono text-[9px] tabular-nums text-[var(--text-muted)]">
                  {el.number}
                </span>
                <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                  {el.symbol}
                </span>
                <span className="w-full truncate text-[8px] text-[var(--text-secondary)]">{el.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Mobile/Tablet Compact Grid */}
      <div className="lg:hidden grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {filteredList.map((el) => {
          const meta = CATEGORY_META[el.category];
          return (
            <button
              key={el.number}
              type="button"
              onClick={() => setSelected(el)}
              className={`rounded-xl border p-3 text-left ${meta.bgClass} ${meta.borderClass} ${
                selected.number === el.number ? 'ring-2 ring-[var(--accent-primary)]' : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono">
                <span>#{el.number}</span>
                <span>{el.atomicMass}</span>
              </div>
              <div className="mt-1 font-display text-lg font-bold text-[var(--text-primary)]">
                {el.symbol} · {el.name}
              </div>
              <div className={`mt-0.5 text-[10px] ${meta.textClass}`}>{meta.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
