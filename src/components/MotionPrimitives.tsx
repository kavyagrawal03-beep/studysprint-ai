import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export const AETHER_EASE = [0.16, 1, 0.3, 1] as const;

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
  formatter?: (val: number) => string;
}

/**
 * Smooth GPU-friendly eased counter for real KPIs, streaks, XP, and progress percentages.
 * Immediately renders the exact final value when prefers-reduced-motion is enabled.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  durationMs = 650,
  className = '',
  formatter,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState<number>(prefersReducedMotion ? value : 0);

  useEffect(() => {
    if (prefersReducedMotion || !Number.isFinite(value)) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const startVal = display;
    const delta = value - startVal;
    if (Math.abs(delta) < 0.001) {
      setDisplay(value);
      return;
    }
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplay(startVal + delta * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReducedMotion]);

  const formatted = formatter
    ? formatter(display)
    : decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString();

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

interface AnimatedProgressBarProps {
  percent: number;
  color?: string;
  heightClass?: string;
  className?: string;
  delay?: number;
}

/**
 * Smooth progress bar animating scaleX on the GPU compositor thread (zero layout thrash).
 */
export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  percent,
  color = 'var(--accent-primary)',
  heightClass = 'h-1.5',
  className = '',
  delay = 0,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] ${heightClass} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.65,
          delay: prefersReducedMotion ? 0 : delay,
          ease: AETHER_EASE,
        }}
        className="h-full w-full origin-left rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
};

/**
 * Refined shimmer loading skeleton aligned with Aether dark surfaces.
 */
export const AetherSkeleton: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="space-y-6" aria-busy="true" aria-label={label}>
    <div className="ss-skeleton h-32 rounded-2xl border border-[var(--border-hairline)]" />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="ss-skeleton h-28 rounded-2xl border border-[var(--border-hairline)]" />
      <div className="ss-skeleton h-28 rounded-2xl border border-[var(--border-hairline)]" />
      <div className="ss-skeleton h-28 rounded-2xl border border-[var(--border-hairline)]" />
      <div className="ss-skeleton h-28 rounded-2xl border border-[var(--border-hairline)]" />
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="ss-skeleton h-64 rounded-2xl border border-[var(--border-hairline)] lg:col-span-7" />
      <div className="ss-skeleton h-64 rounded-2xl border border-[var(--border-hairline)] lg:col-span-5" />
    </div>
  </div>
);
