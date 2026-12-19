import React, { useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { formatDateShort } from '../../utils/date';
import {
  BarChartDatum,
  buildSmoothBezierPath,
  DonutChartSlice,
  TimeSeriesPoint,
} from '../../utils/chartData';

export type { BarChartDatum, DonutChartSlice, TimeSeriesPoint };

export interface ChartContainerProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  legend?: React.ReactNode;
  loading?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  actions,
  legend,
  loading = false,
  children,
  footer,
  className = '',
}) => (
  <div
    className={`ss-card ss-glow-edge rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-visible ${className}`}
  >
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="font-editorial text-[17px] sm:text-[19px] font-medium leading-snug text-[var(--text-primary)]">
          {title}
        </h3>
        {subtitle && <p className="mt-1 text-xs text-[var(--text-muted)]">{subtitle}</p>}
      </div>
      {(actions || legend) && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {legend}
          {actions}
        </div>
      )}
    </div>

    {loading ? (
      <div className="h-44 w-full rounded-2xl bg-[var(--bg-elevated)] animate-pulse" aria-busy="true" />
    ) : (
      <div className="w-full overflow-visible">{children}</div>
    )}

    {footer && (
      <div className="border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--text-muted)]">
        {footer}
      </div>
    )}
  </div>
);

export const ChartEmptyState: React.FC<{
  message: string;
  heightClass?: string;
  action?: React.ReactNode;
}> = ({ message, heightClass = 'h-44', action }) => (
  <div
    className={`flex ${heightClass} flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 px-4 text-center`}
  >
    <BarChart3 className="h-5 w-5 text-[var(--text-muted)] opacity-70" />
    <p className="max-w-xs text-xs sm:text-sm text-[var(--text-muted)]">{message}</p>
    {action}
  </div>
);

export interface ChartTooltipProps {
  visible: boolean;
  xPercent: number;
  yPercent?: number;
  title: string;
  valueText: string;
  comparisonText?: string;
  color?: string;
}

export const ChartTooltip: React.FC<ChartTooltipProps> = ({
  visible,
  xPercent,
  yPercent = 14,
  title,
  valueText,
  comparisonText,
  color = 'var(--accent-primary)',
}) => {
  if (!visible) return null;

  const clampedLeft = Math.max(6, Math.min(94, xPercent));
  const alignTransform =
    clampedLeft <= 20
      ? 'translate(0%, -100%)'
      : clampedLeft >= 80
      ? 'translate(-100%, -100%)'
      : 'translate(-50%, -100%)';

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute z-40 min-w-[120px] max-w-[220px] rounded-xl border border-white/15 bg-[#0C0C0C]/95 px-3 py-2 text-left text-white shadow-2xl backdrop-blur-md transition-all duration-100"
      style={{
        left: `${clampedLeft}%`,
        top: `${Math.max(16, Math.min(72, yPercent))}%`,
        transform: alignTransform,
      }}
    >
      <p className="truncate text-[10px] font-medium text-[#BFC2C5]">{title}</p>
      <div className="mt-0.5 flex items-center gap-1.5">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        <span className="font-mono text-xs font-bold tabular-nums text-white">{valueText}</span>
      </div>
      {comparisonText && (
        <p className="mt-0.5 truncate font-mono text-[10px] text-[#D9DADD]">{comparisonText}</p>
      )}
    </div>
  );
};

export const ChartLegend: React.FC<{
  items: { id?: string; label: string; color: string; valueText?: string }[];
  activeIndex?: number | null;
  onSelectIndex?: (idx: number | null) => void;
}> = ({ items, activeIndex = null, onSelectIndex }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    {items.map((item, idx) => {
      const isActive = activeIndex === idx;
      return (
        <button
          key={`${item.id || item.label}-${idx}`}
          type="button"
          onMouseEnter={() => onSelectIndex?.(idx)}
          onMouseLeave={() => onSelectIndex?.(null)}
          onClick={() => onSelectIndex?.(isActive ? null : idx)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition-colors ${
            isActive
              ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
          <span className="truncate max-w-[110px]">{item.label}</span>
          {item.valueText && (
            <span className="font-mono tabular-nums text-[var(--text-muted)]">{item.valueText}</span>
          )}
        </button>
      );
    })}
  </div>
);

interface LineChartPointInput {
  id?: string;
  label: string;
  fullLabel?: string;
  value: number;
  previousValue?: number;
  comparisonText?: string;
}

export interface PremiumLineChartProps {
  points: LineChartPointInput[];
  min?: number;
  max?: number;
  unit?: string;
  color?: string;
  showArea?: boolean;
  emptyMessage?: string;
  emptyWhenAllZero?: boolean;
  height?: number;
  ariaLabel?: string;
}

export const PremiumLineChart: React.FC<PremiumLineChartProps> = ({
  points,
  min = 1,
  max = 5,
  unit = '/5',
  color = 'var(--accent-primary)',
  showArea = false,
  emptyMessage = 'Log sessions to view trend line.',
  emptyWhenAllZero,
  height = 190,
  ariaLabel = 'Trend line chart',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, '');
  const glowId = useId().replace(/:/g, '');

  const hideZeroSeries = emptyWhenAllZero ?? min === 0;
  const isAllZero = points.length > 0 && points.every((p) => p.value <= 0);

  if (points.length === 0 || (hideZeroSeries && isAllZero)) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  const w = 440;
  const h = height;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 28;
  const innerW = w - padLeft - padRight;
  const innerH = h - padTop - padBottom;
  const span = Math.max(0.001, max - min);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1 ? padLeft + innerW / 2 : padLeft + (idx / (points.length - 1)) * innerW;
    const ratio = Math.max(0, Math.min(1, (p.value - min) / span));
    const y = h - padBottom - ratio * innerH;
    return { x, y, ...p };
  });

  const curveD = buildSmoothBezierPath(coords, padTop, h - padBottom, 0.22);
  const areaD =
    coords.length > 1
      ? `${curveD} L ${coords[coords.length - 1].x.toFixed(2)} ${(h - padBottom).toFixed(2)} L ${coords[0].x.toFixed(2)} ${(h - padBottom).toFixed(2)} Z`
      : '';

  const midIdx = Math.floor((coords.length - 1) / 2);
  const xTicks =
    coords.length === 1
      ? [coords[0]]
      : coords.length === 2
      ? [coords[0], coords[1]]
      : [coords[0], coords[midIdx], coords[coords.length - 1]];

  const activePoint = hovered !== null ? coords[hovered] : null;

  return (
    <div className="relative w-full overflow-visible">
      <ChartTooltip
        visible={activePoint !== null}
        xPercent={activePoint ? (activePoint.x / w) * 100 : 50}
        yPercent={activePoint ? (activePoint.y / h) * 100 : 20}
        title={activePoint ? activePoint.fullLabel || activePoint.label : ''}
        valueText={activePoint ? `${activePoint.value}${unit}` : ''}
        comparisonText={activePoint?.comparisonText}
        color={color}
      />

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full overflow-visible select-none"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id={`area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={showArea ? 0.34 : 0.14} />
            <stop offset="75%" stopColor={color} stopOpacity={showArea ? 0.08 : 0.02} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          <filter id={`glow-${glowId}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {[0, 0.5, 1].map((t) => {
          const y = h - padBottom - t * innerH;
          const rawVal = min + t * (max - min);
          const val = Number.isInteger(rawVal) ? String(rawVal) : rawVal.toFixed(1);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={w - padRight}
                y1={y}
                y2={y}
                stroke="var(--border-hairline)"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 7}
                y={y + 3}
                textAnchor="end"
                className="fill-[var(--text-muted)] font-mono text-[9.5px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        {xTicks.map((tick, idx) => (
          <text
            key={`xtick-${idx}`}
            x={tick.x}
            y={h - 6}
            textAnchor={
              idx === 0 && coords.length > 1
                ? 'start'
                : idx === xTicks.length - 1 && coords.length > 1
                ? 'end'
                : 'middle'
            }
            className="fill-[var(--text-muted)] text-[9.5px]"
          >
            {tick.label}
          </text>
        ))}

        {areaD && (
          <motion.path
            d={areaD}
            fill={`url(#area-${gradId})`}
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45 }}
          />
        )}

        {coords.length > 1 && (
          <motion.path
            d={curveD}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={prefersReducedMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
        )}

        {/* Vertical Hover Guide Line */}
        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={padTop}
            y2={h - padBottom}
            stroke="var(--border-strong)"
            strokeWidth={1.2}
            strokeDasharray="3 3"
          />
        )}

        {coords.map((c, idx) => {
          const isHovered = hovered === idx;
          const hitWidth = coords.length > 1 ? Math.max(12, innerW / coords.length) : 44;
          return (
            <g
              key={`${c.label}-${idx}`}
              tabIndex={0}
              role="button"
              aria-label={`${c.fullLabel || c.label}: ${c.value}${unit}`}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(idx)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered((prev) => (prev === idx ? null : idx))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setHovered((prev) => (prev === idx ? null : idx));
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <rect
                x={c.x - hitWidth / 2}
                y={padTop}
                width={hitWidth}
                height={innerH + 8}
                fill="transparent"
              />
              {isHovered && (
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={8.5}
                  fill={color}
                  fillOpacity={0.22}
                />
              )}
              <circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 5.2 : coords.length > 18 ? 2.6 : 3.6}
                fill={isHovered ? '#FFFFFF' : color}
                stroke={isHovered ? color : 'var(--bg-surface)'}
                strokeWidth={isHovered ? 2.5 : 1.8}
                filter={isHovered ? `url(#glow-${glowId})` : undefined}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const PremiumAreaChart: React.FC<Omit<PremiumLineChartProps, 'showArea'>> = (props) => (
  <PremiumLineChart {...props} showArea={true} />
);

export const LineTrendSVG = PremiumLineChart;

export interface PremiumBarChartProps {
  data: BarChartDatum[];
  unit?: string;
  emptyMessage?: string;
  height?: number;
  ariaLabel?: string;
}

export const PremiumBarChart: React.FC<PremiumBarChartProps> = ({
  data,
  unit = 'm',
  emptyMessage = 'No study activity logged yet.',
  height = 195,
  ariaLabel = 'Activity bar chart',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState<number | null>(null);
  const gradPrefix = useId().replace(/:/g, '');
  const maxVal = Math.max(...data.map((d) => d.value), 0);

  if (data.length === 0 || maxVal === 0) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  const slotWidth = 56;
  const totalSlots = Math.max(data.length, 5);
  const vbWidth = totalSlots * slotWidth;
  const offsetX = ((totalSlots - data.length) * slotWidth) / 2;
  const usableH = height - 48;

  const activeDatum = hovered !== null ? data[hovered] : null;
  const activeBarX = hovered !== null ? offsetX + hovered * slotWidth + 28 : vbWidth / 2;
  const activeBarH =
    activeDatum && maxVal > 0 ? Math.max(activeDatum.value > 0 ? 5 : 0, (activeDatum.value / maxVal) * usableH) : 0;
  const activeBarY = height - 28 - activeBarH;

  return (
    <div className="relative w-full overflow-visible">
      <ChartTooltip
        visible={activeDatum !== null}
        xPercent={(activeBarX / vbWidth) * 100}
        yPercent={(activeBarY / height) * 100}
        title={activeDatum ? activeDatum.subLabel || activeDatum.label : ''}
        valueText={activeDatum ? `${activeDatum.value}${unit}` : ''}
        comparisonText={activeDatum?.comparisonText}
        color={activeDatum?.color || 'var(--accent-primary)'}
      />

      <svg
        viewBox={`0 0 ${vbWidth} ${height}`}
        className="w-full overflow-visible select-none"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          {data.map((d, idx) => {
            const c = d.color || 'var(--accent-primary)';
            return (
              <linearGradient
                key={`bgrad-${idx}`}
                id={`bar-${gradPrefix}-${idx}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={c} stopOpacity={0.98} />
                <stop offset="100%" stopColor={c} stopOpacity={0.42} />
              </linearGradient>
            );
          })}
        </defs>

        {[0.25, 0.5, 0.75, 1].map((frac) => {
          const y = height - 28 - frac * usableH;
          return (
            <line
              key={frac}
              x1={0}
              x2={vbWidth}
              y1={y}
              y2={y}
              stroke="var(--border-hairline)"
              strokeDasharray="3 3"
            />
          );
        })}

        {data.map((d, idx) => {
          const barW = 28;
          const x = offsetX + idx * slotWidth + 14;
          const barH = maxVal > 0 ? Math.max(d.value > 0 ? 5 : 0, (d.value / maxVal) * usableH) : 0;
          const y = height - 28 - barH;
          const isHovered = hovered === idx;
          const displayLabel = d.label.length > 9 ? `${d.label.slice(0, 8)}…` : d.label;
          const labelStep = data.length > 20 ? 5 : data.length > 14 ? 2 : 1;
          const showXLabel = idx === 0 || idx === data.length - 1 || idx % labelStep === 0;

          return (
            <g
              key={`${d.label}-${idx}`}
              tabIndex={0}
              role="button"
              aria-label={`${d.subLabel || d.label}: ${d.value}${unit}`}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(idx)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered((prev) => (prev === idx ? null : idx))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setHovered((prev) => (prev === idx ? null : idx));
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <rect x={x - 8} y={10} width={barW + 16} height={height - 30} fill="transparent" />
              <motion.rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={7}
                fill={`url(#bar-${gradPrefix}-${idx})`}
                opacity={hovered === null || isHovered ? 0.96 : 0.4}
                initial={prefersReducedMotion ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.36,
                  delay: prefersReducedMotion ? 0 : Math.min(0.25, idx * 0.03),
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{ transformOrigin: `${x + barW / 2}px ${height - 28}px` }}
              />
              {showXLabel && (
                <text
                  x={x + barW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[var(--text-muted)] text-[10px]"
                >
                  {displayLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const BarChartSVG = PremiumBarChart;

export interface PremiumDonutChartProps {
  slices: DonutChartSlice[];
  centerLabel: string;
  centerSub?: string;
  emptyMessage?: string;
  unit?: string;
}

export const PremiumDonutChart: React.FC<PremiumDonutChartProps> = ({
  slices,
  centerLabel,
  centerSub,
  emptyMessage = 'No subject distribution data yet.',
  unit = 'm',
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0);

  if (total === 0) {
    return <ChartEmptyState message={emptyMessage} />;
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
            const pct = Math.round(frac * 100);
            const active = hovered === i;
            return (
              <circle
                key={`${slice.label}-${i}`}
                cx={75}
                cy={75}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={active ? 22 : 18}
                strokeDasharray={`${dash} ${Math.max(0, circumference - dash)}`}
                strokeDashoffset={dashOffset}
                opacity={hovered === null || active ? 1 : 0.45}
                tabIndex={0}
                role="button"
                aria-label={`${slice.label}: ${slice.value}${unit} (${pct}%)`}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                onClick={() => setHovered((prev) => (prev === i ? null : i))}
                className="cursor-pointer transition-all duration-150 focus:outline-none"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
            {hovered !== null ? `${Math.round((slices[hovered].value / total) * 100)}%` : centerLabel}
          </span>
          <span className="max-w-[88px] truncate text-[11px] text-[var(--text-muted)]">
            {hovered !== null ? slices[hovered].label : centerSub}
          </span>
        </div>
      </div>

      <div className="flex-1 space-y-1.5 w-full max-h-48 overflow-y-auto pr-1">
        {slices.map((s, i) => {
          const pct = Math.round((s.value / total) * 100);
          const active = hovered === i;
          return (
            <button
              key={`${s.label}-${i}`}
              type="button"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered((prev) => (prev === i ? null : i))}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                active ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: s.color }} />
                <span className="truncate font-medium text-[var(--text-primary)]">{s.label}</span>
              </div>
              <span className="font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                {s.value}
                {unit} · {pct}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const DonutChartSVG = PremiumDonutChart;

export const PremiumProgressRing: React.FC<{
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  subLabel?: string;
  colorStart?: string;
  colorEnd?: string;
}> = ({
  percentage,
  size = 126,
  strokeWidth = 9,
  label,
  subLabel,
  colorStart = 'var(--accent-primary)',
  colorEnd = 'var(--accent-secondary)',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const gradId = useId().replace(/:/g, '');
  const glowId = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(100, percentage));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible" role="img" aria-label={`Progress ${clamped}%`}>
        <defs>
          <linearGradient id={`ring-${gradId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={colorStart} />
            <stop offset="100%" stopColor={colorEnd} />
          </linearGradient>
          <filter id={`ring-glow-${glowId}`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          filter={clamped > 0 ? `url(#ring-glow-${glowId})` : undefined}
          initial={prefersReducedMotion ? false : { strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">{label}</span>
        {subLabel && <span className="text-[11px] text-[var(--text-muted)]">{subLabel}</span>}
      </div>
    </div>
  );
};

export const ProgressRingSVG = PremiumProgressRing;

export const ActivityHeatmapSVG: React.FC<{
  days: { date: string; minutes: number }[];
}> = ({ days }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxMin = Math.max(...days.map((d) => d.minutes), 60);

  const levelPct = (intensity: number) => {
    if (intensity === 1) return 22;
    if (intensity === 2) return 44;
    if (intensity === 3) return 70;
    return 94;
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d, idx) => {
          const intensity = d.minutes === 0 ? 0 : Math.min(4, Math.ceil((d.minutes / maxMin) * 4));
          const pct = levelPct(intensity);
          return (
            <button
              key={d.date}
              type="button"
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(idx)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered((prev) => (prev === idx ? null : idx))}
              title={`${formatDateShort(d.date)}: ${d.minutes} mins`}
              className="aspect-square rounded-lg border transition-all duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              style={{
                backgroundColor:
                  intensity === 0
                    ? 'var(--bg-elevated)'
                    : `color-mix(in srgb, var(--accent-primary) ${pct}%, transparent)`,
                borderColor:
                  intensity >= 3 ? 'var(--border-luminous)' : 'var(--border-hairline)',
                boxShadow:
                  intensity === 4 ? '0 0 12px -3px var(--glow-color)' : undefined,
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
          {[0, 22, 44, 70, 94].map((pct, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-sm border border-[var(--border-hairline)]"
              style={{
                backgroundColor:
                  pct === 0
                    ? 'var(--bg-elevated)'
                    : `color-mix(in srgb, var(--accent-primary) ${pct}%, transparent)`,
              }}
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
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (axes.length < 3) {
    return (
      <ChartEmptyState message="Requires at least 3 active subjects for a radar comparison." />
    );
  }

  if (axes.every((a) => a.value <= 0)) {
    return (
      <ChartEmptyState message="Log sessions in the last 7 days to populate the subject attention radar." />
    );
  }

  const cx = 120;
  const cy = 100;
  const r = 64;
  const n = axes.length;

  const pointFor = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * r * ratio,
      y: cy + Math.sin(angle) * r * ratio,
    };
  };

  const vertexPoints = axes.map((a, i) => {
    const ratio = a.max > 0 ? Math.max(0.08, Math.min(1, a.value / a.max)) : 0.08;
    return { ...pointFor(i, ratio), axis: a };
  });

  const polyPoints = vertexPoints.map((pt) => `${pt.x},${pt.y}`).join(' ');

  return (
    <div className="space-y-2">
      <svg viewBox="0 0 240 205" className="mx-auto w-full max-w-[280px] overflow-visible" role="img" aria-label="Subject attention radar">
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
                {a.label.length > 10 ? `${a.label.slice(0, 9)}…` : a.label}
              </text>
            </g>
          );
        })}
        <polygon
          points={polyPoints}
          fill="var(--accent-primary)"
          fillOpacity={0.22}
          stroke="var(--accent-primary)"
          strokeWidth={2}
        />
        {vertexPoints.map((vp, idx) => (
          <g
            key={vp.axis.label}
            tabIndex={0}
            role="button"
            aria-label={`${vp.axis.label}: ${Math.round(vp.axis.value)}m`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            onFocus={() => setHoveredIdx(idx)}
            onBlur={() => setHoveredIdx(null)}
            onClick={() => setHoveredIdx((prev) => (prev === idx ? null : idx))}
            className="cursor-pointer focus:outline-none"
          >
            <circle cx={vp.x} cy={vp.y} r={9} fill="transparent" />
            <circle
              cx={vp.x}
              cy={vp.y}
              r={hoveredIdx === idx ? 5 : 3.5}
              fill="var(--accent-primary)"
              stroke="var(--bg-surface)"
              strokeWidth={1.5}
            />
          </g>
        ))}
      </svg>
      <p className="text-center font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
        {hoveredIdx !== null
          ? `${axes[hoveredIdx].label}: ${Math.round(axes[hoveredIdx].value)}m in last 7 days`
          : 'Hover or tap a vertex to inspect weekly minutes'}
      </p>
    </div>
  );
};
