import React, { useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Info, Minus, TrendingDown, TrendingUp } from 'lucide-react';

export interface StudyStatBar {
  label: string;
  value: number;
  max?: number;
  color?: string;
  tooltip?: string;
}

export interface StudyStatSecondaryMetric {
  label: string;
  value: string;
  unit?: string;
}

export interface StudyStatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor?: string;
  iconSurfaceClass?: string;
  changePercent?: number | null;
  changeDirection?: 'up' | 'down' | 'flat';
  trendMeaning?: 'positive' | 'warning' | 'neutral';
  changeLabel?: string;
  tooltip?: string;
  bars?: StudyStatBar[];
  progressPercent?: number | null;
  secondaryMetrics?: StudyStatSecondaryMetric[];
  footerText?: string;
  loading?: boolean;
  isEmpty?: boolean;
  emptyText?: string;
  onClick?: () => void;
  actionAriaLabel?: string;
  delayIndex?: number;
  className?: string;
}

export const StudyStatCard: React.FC<StudyStatCardProps> = ({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  accentColor = 'var(--accent-primary)',
  iconSurfaceClass = 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-primary)]',
  changePercent = null,
  changeDirection,
  trendMeaning = 'neutral',
  changeLabel,
  tooltip,
  bars,
  progressPercent = null,
  secondaryMetrics,
  footerText,
  loading = false,
  isEmpty = false,
  emptyText = 'Log study sessions to populate this metric.',
  onClick,
  actionAriaLabel,
  delayIndex = 0,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const tooltipId = useId();

  const resolvedDirection =
    changeDirection ??
    (typeof changePercent === 'number'
      ? changePercent > 0
        ? 'up'
        : changePercent < 0
        ? 'down'
        : 'flat'
      : undefined);

  const semanticTrendClass =
    trendMeaning === 'positive'
      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15'
      : trendMeaning === 'warning'
      ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15'
      : 'text-[var(--text-secondary)] bg-[var(--bg-elevated)]';

  const maxBarValue = useMemoMax(bars);

  if (loading) {
    return (
      <div
        className={`ss-card rounded-2xl p-4 sm:p-5 h-full flex flex-col justify-between ${className}`}
        aria-busy="true"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="h-3.5 w-24 rounded-lg bg-[var(--bg-elevated)] animate-pulse" />
          <div className="h-9 w-9 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
        </div>
        <div className="mt-4 space-y-2">
          <div className="h-7 w-28 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
          <div className="h-3 w-36 rounded-lg bg-[var(--bg-elevated)] animate-pulse" />
        </div>
        <div className="mt-4 flex items-end gap-1.5 h-10">
          {[40, 65, 55, 80, 45, 70, 60].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-md bg-[var(--bg-elevated)] animate-pulse"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  const cardBody = (
    <div className="relative flex h-full flex-col justify-between gap-3">
      {/* Top Title + Tooltip + Icon */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">{title}</span>
            {tooltip && (
              <div className="relative inline-flex">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setTooltipOpen((o) => !o);
                  }}
                  onMouseEnter={() => setTooltipOpen(true)}
                  onMouseLeave={() => setTooltipOpen(false)}
                  onFocus={() => setTooltipOpen(true)}
                  onBlur={() => setTooltipOpen(false)}
                  aria-label={`About ${title}`}
                  aria-describedby={tooltipOpen ? tooltipId : undefined}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
                {tooltipOpen && (
                  <div
                    id={tooltipId}
                    role="tooltip"
                    className="absolute left-0 top-6 z-40 w-56 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-[11px] font-normal leading-relaxed text-[var(--text-secondary)] shadow-xl"
                  >
                    {tooltip}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ${iconSurfaceClass}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>

      {/* Main Numeric / Empty Content */}
      {isEmpty ? (
        <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-3 text-xs text-[var(--text-muted)]">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="font-mono text-[24px] font-semibold tracking-tight tabular-nums text-[var(--text-primary)] truncate">
                {value}
              </span>
              {unit && (
                <span className="text-xs font-medium text-[var(--text-muted)] shrink-0">{unit}</span>
              )}
            </div>

            {(typeof changePercent === 'number' || changeLabel) && (
              <span
                className={`inline-flex items-center gap-1 rounded-xl px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums shrink-0 ${semanticTrendClass}`}
              >
                {resolvedDirection === 'up' && <TrendingUp className="h-3 w-3" />}
                {resolvedDirection === 'down' && <TrendingDown className="h-3 w-3" />}
                {resolvedDirection === 'flat' && <Minus className="h-3 w-3" />}
                <span>
                  {typeof changePercent === 'number'
                    ? `${changePercent > 0 ? '+' : ''}${changePercent}%`
                    : changeLabel}
                </span>
              </span>
            )}
          </div>

          {subtitle && (
            <p className="text-xs text-[var(--text-secondary)] truncate">{subtitle}</p>
          )}
        </div>
      )}

      {/* Optional Multi-Metric Strip */}
      {!isEmpty && secondaryMetrics && secondaryMetrics.length > 0 && (
        <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
          {secondaryMetrics.map((m, idx) => (
            <div key={idx} className="min-w-0">
              <p className="truncate text-[11px] text-[var(--text-muted)]">{m.label}</p>
              <p className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)] truncate">
                {m.value}
                {m.unit ? ` ${m.unit}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Optional Animated Progress Indicator */}
      {!isEmpty && typeof progressPercent === 'number' && (
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: accentColor }}
              initial={prefersReducedMotion ? false : { width: 0 }}
              animate={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>
      )}

      {/* Optional Animated Mini Bar Chart with Tooltips */}
      {!isEmpty && bars && bars.length > 0 && (
        <div className="pt-1">
          <div className="flex h-11 items-end gap-1.5" role="list" aria-label={`${title} mini bars`}>
            {bars.map((bar, idx) => {
              const denom = Math.max(1, bar.max ?? maxBarValue);
              const ratio = Math.max(0.08, Math.min(1, bar.value / denom));
              const isHovered = hoveredBarIdx === idx;
              const labelText = bar.tooltip || `${bar.label}: ${bar.value}`;
              return (
                <div
                  key={`${bar.label}-${idx}`}
                  role="listitem"
                  tabIndex={0}
                  aria-label={labelText}
                  onMouseEnter={() => setHoveredBarIdx(idx)}
                  onMouseLeave={() => setHoveredBarIdx(null)}
                  onFocus={() => setHoveredBarIdx(idx)}
                  onBlur={() => setHoveredBarIdx(null)}
                  className="relative flex h-full flex-1 flex-col justify-end rounded-sm focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  {isHovered && (
                    <div className="pointer-events-none absolute -top-7 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)] shadow-md">
                      {labelText}
                    </div>
                  )}
                  <motion.div
                    className="w-full origin-bottom rounded-md transition-opacity"
                    style={{
                      backgroundColor: bar.value > 0 ? bar.color || accentColor : 'var(--bg-elevated)',
                      opacity: hoveredBarIdx === null || isHovered ? 0.92 : 0.45,
                      height: bar.value > 0 ? `${Math.round(ratio * 100)}%` : '14%',
                    }}
                    initial={prefersReducedMotion ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.38,
                      delay: prefersReducedMotion ? 0 : idx * 0.03,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {footerText && (
        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--text-muted)]">
          <span className="truncate">{footerText}</span>
        </div>
      )}
    </div>
  );

  const motionProps = {
    initial: prefersReducedMotion ? false : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: prefersReducedMotion ? 0 : 0.28,
      delay: prefersReducedMotion ? 0 : Math.min(0.24, delayIndex * 0.04),
      ease: [0.16, 1, 0.3, 1] as const,
    },
    whileHover: prefersReducedMotion || !onClick ? undefined : { y: -2 },
  };

  if (onClick) {
    return (
      <motion.div
        {...motionProps}
        role="button"
        tabIndex={0}
        aria-label={actionAriaLabel || title}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        className={`ss-card rounded-2xl p-4 sm:p-5 h-full cursor-pointer text-left transition-all hover:border-[var(--border-strong)] hover:shadow-md focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${className}`}
      >
        {cardBody}
      </motion.div>
    );
  }

  return (
    <motion.div
      {...motionProps}
      className={`ss-card rounded-2xl p-4 sm:p-5 h-full transition-colors hover:border-[var(--border-strong)] ${className}`}
    >
      {cardBody}
    </motion.div>
  );
};

function useMemoMax(bars?: StudyStatBar[]): number {
  if (!bars || bars.length === 0) return 1;
  return Math.max(1, ...bars.map((b) => b.value));
}

export const HealthStatCard = StudyStatCard;
export default StudyStatCard;
