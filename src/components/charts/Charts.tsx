import React, { useState } from 'react';
import { formatDateShort } from '../../utils/date';

interface BarPoint {
  label: string;
  subLabel?: string;
  value: number;
  color?: string;
}

export const BarChartSVG: React.FC<{
  data: BarPoint[];
  unit?: string;
  emptyMessage?: string;
  height?: number;
}> = ({ data, unit = 'm', emptyMessage = 'No study activity logged yet.', height = 190 }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => d.value), 0);

  if (data.length === 0 || maxVal === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] px-4 text-center text-sm text-[var(--text-muted)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${data.length * 56} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Activity bar chart"
      >
        {[0.25, 0.5, 0.75, 1].map((frac) => {
          const y = height - 28 - frac * (height - 48);
          return (
            <line
              key={frac}
              x1={0}
              x2={data.length * 56}
              y1={y}
              y2={y}
              stroke="var(--border-hairline)"
              strokeDasharray="3 3"
            />
          );
        })}
        {data.map((d, idx) => {
          const barW = 28;
          const x = idx * 56 + 14;
          const usableH = height - 48;
          const barH = maxVal > 0 ? Math.max(d.value > 0 ? 4 : 0, (d.value / maxVal) * usableH) : 0;
          const y = height - 28 - barH;
          const isHovered = hovered === idx;
          return (
            <g
              key={d.label + idx}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={6}
                fill={d.color || 'var(--accent-primary)'}
                opacity={hovered === null || isHovered ? 0.92 : 0.45}
                className="transition-opacity duration-150"
              />
              {isHovered && (
                <g>
                  <rect
                    x={Math.max(0, Math.min(data.length * 56 - 76, x - 22))}
                    y={Math.max(2, y - 28)}
                    width={74}
                    height={22}
                    rx={6}
                    fill="var(--bg-elevated)"
                    stroke="var(--border-strong)"
                  />
                  <text
                    x={Math.max(37, Math.min(data.length * 56 - 39, x + barW / 2))}
                    y={Math.max(17, y - 13)}
                    textAnchor="middle"
                    className="fill-[var(--text-primary)] font-mono text-[10px] font-semibold"
                  >
                    {d.value}
                    {unit}
                  </text>
                </g>
              )}
              <text
                x={x + barW / 2}
                y={height - 10}
                textAnchor="middle"
                className="fill-[var(--text-muted)] text-[10px]"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export const DonutChartSVG: React.FC<{
  slices: DonutSlice[];
  centerLabel: string;
  centerSub?: string;
  emptyMessage?: string;
}> = ({ slices, centerLabel, centerSub, emptyMessage = 'No subject distribution data yet.' }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0);

  if (total === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] px-4 text-center text-sm text-[var(--text-muted)]">
        {emptyMessage}
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90" role="img" aria-label="Distribution donut chart">
          <circle
            cx={75}
            cy={75}
            r={radius}
            fill="none"
            stroke="var(--bg-elevated)"
            strokeWidth={18}
          />
          {slices.map((slice, i) => {
            const frac = slice.value / total;
            const dash = frac * circumference;
            const dashOffset = -offset;
            offset += dash;
            return (
              <circle
                key={slice.label}
                cx={75}
                cy={75}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={hovered === i ? 21 : 18}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={dashOffset}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer transition-all duration-150"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
            {hovered !== null ? `${Math.round((slices[hovered].value / total) * 100)}%` : centerLabel}
          </span>
          <span className="max-w-[84px] truncate text-[11px] text-[var(--text-muted)]">
            {hovered !== null ? slices[hovered].label : centerSub}
          </span>
        </div>
      </div>

      <div className="flex-1 space-y-2 w-full">
        {slices.map((s, i) => {
          const pct = Math.round((s.value / total) * 100);
          return (
            <div
              key={s.label}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--bg-elevated)]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: s.color }} />
                <span className="truncate font-medium text-[var(--text-primary)]">{s.label}</span>
              </div>
              <span className="font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                {s.value}m · {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const LineTrendSVG: React.FC<{
  points: { label: string; value: number }[];
  min?: number;
  max?: number;
  unit?: string;
  color?: string;
  emptyMessage?: string;
}> = ({
  points,
  min = 1,
  max = 5,
  unit = '/5',
  color = 'var(--accent-secondary)',
  emptyMessage = 'Log sessions to view trend line.',
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  if (points.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] px-4 text-center text-sm text-[var(--text-muted)]">
        {emptyMessage}
      </div>
    );
  }

  const w = 360;
  const h = 165;
  const padX = 24;
  const padY = 20;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? w / 2 : padX + (idx / (points.length - 1)) * innerW;
    const ratio = Math.max(0, Math.min(1, (p.value - min) / Math.max(1, max - min)));
    const y = h - padY - ratio * innerH;
    return { x, y, ...p };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" role="img" aria-label="Trend line chart">
      {[0, 0.5, 1].map((t) => {
        const y = h - padY - t * innerH;
        const val = (min + t * (max - min)).toFixed(1);
        return (
          <g key={t}>
            <line x1={padX} x2={w - padX} y1={y} y2={y} stroke="var(--border-hairline)" strokeDasharray="3 3" />
            <text x={4} y={y + 3} className="fill-[var(--text-muted)] font-mono text-[9px]">
              {val}
            </text>
          </g>
        );
      })}
      {coords.length > 1 && (
        <path d={pathD} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {coords.map((c, idx) => (
        <g
          key={c.label + idx}
          onMouseEnter={() => setHovered(idx)}
          onMouseLeave={() => setHovered(null)}
          className="cursor-pointer"
        >
          <circle
            cx={c.x}
            cy={c.y}
            r={hovered === idx ? 5.5 : 3.8}
            fill={color}
            stroke="var(--bg-surface)"
            strokeWidth={2}
          />
          {hovered === idx && (
            <g>
              <rect
                x={Math.max(10, Math.min(w - 102, c.x - 45))}
                y={Math.max(2, c.y - 28)}
                width={90}
                height={22}
                rx={6}
                fill="var(--bg-elevated)"
                stroke="var(--border-strong)"
              />
              <text
                x={Math.max(55, Math.min(w - 57, c.x))}
                y={Math.max(16, c.y - 14)}
                textAnchor="middle"
                className="fill-[var(--text-primary)] font-mono text-[10px] font-semibold"
              >
                {c.label}: {c.value}
                {unit}
              </text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
};

export const ProgressRingSVG: React.FC<{
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  subLabel?: string;
}> = ({ percentage, size = 126, strokeWidth = 10, label, subLabel }) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Progress ${clamped}%`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--bg-elevated)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">{label}</span>
        {subLabel && <span className="text-[11px] text-[var(--text-muted)]">{subLabel}</span>}
      </div>
    </div>
  );
};

export const ActivityHeatmapSVG: React.FC<{
  days: { date: string; minutes: number }[];
}> = ({ days }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxMin = Math.max(...days.map((d) => d.minutes), 60);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d, idx) => {
          const intensity = d.minutes === 0 ? 0 : Math.min(4, Math.ceil((d.minutes / maxMin) * 4));
          const opacity = intensity === 0 ? 0.08 : 0.22 + intensity * 0.19;
          return (
            <button
              key={d.date}
              type="button"
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(idx)}
              title={`${formatDateShort(d.date)}: ${d.minutes} mins`}
              className="aspect-square rounded-md border border-[var(--border-hairline)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              style={{
                backgroundColor:
                  intensity === 0 ? 'var(--bg-elevated)' : `rgba(124, 58, 237, ${opacity})`,
              }}
              aria-label={`${d.date}: ${d.minutes} minutes`}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>
          {hovered !== null
            ? `${formatDateShort(days[hovered].date)} · ${days[hovered].minutes}m studied`
            : `Last ${days.length} calendar days`}
        </span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          {[0.1, 0.35, 0.55, 0.75, 0.95].map((op, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-sm border border-[var(--border-hairline)]"
              style={{ backgroundColor: i === 0 ? 'var(--bg-elevated)' : `rgba(124, 58, 237, ${op})` }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};

export const SubjectRadarSVG: React.FC<{
  axes: { label: string; value: number; max: number }[];
}> = ({ axes }) => {
  if (axes.length < 3) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] px-4 text-center text-sm text-[var(--text-muted)]">
        Requires at least 3 active subjects for a radar comparison.
      </div>
    );
  }
  const cx = 110;
  const cy = 95;
  const r = 64;
  const n = axes.length;

  const pointFor = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * r * ratio,
      y: cy + Math.sin(angle) * r * ratio,
    };
  };

  const polyPoints = axes
    .map((a, i) => {
      const ratio = a.max > 0 ? Math.max(0.08, Math.min(1, a.value / a.max)) : 0.08;
      const pt = pointFor(i, ratio);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 220 195" className="mx-auto w-full max-w-[260px]" role="img" aria-label="Subject attention radar">
      {[0.33, 0.66, 1].map((lvl) => (
        <polygon
          key={lvl}
          points={axes
            .map((_, i) => {
              const p = pointFor(i, lvl);
              return `${p.x},${p.y}`;
            })
            .join(' ')}
          fill="none"
          stroke="var(--border-hairline)"
        />
      ))}
      {axes.map((a, i) => {
        const edge = pointFor(i, 1);
        const labelPt = pointFor(i, 1.24);
        return (
          <g key={a.label}>
            <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke="var(--border-hairline)" />
            <text
              x={labelPt.x}
              y={labelPt.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[var(--text-secondary)] text-[9px] font-medium"
            >
              {a.label.slice(0, 10)}
            </text>
          </g>
        );
      })}
      <polygon
        points={polyPoints}
        fill="var(--accent-primary)"
        fillOpacity={0.24}
        stroke="var(--accent-primary)"
        strokeWidth={2}
      />
    </svg>
  );
};
