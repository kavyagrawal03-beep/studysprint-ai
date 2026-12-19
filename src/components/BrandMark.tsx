import React from 'react';

export type BrandMarkVariant = 'aether' | 'blue' | 'white' | 'dark' | 'current';

export interface BrandMarkProps {
  size?: number;
  variant?: BrandMarkVariant;
  animated?: boolean;
  className?: string;
}

/**
 * Original StudySprint geometric brand mark.
 * Combines an open book base, an abstract forward-flowing "S" ribbon,
 * and a rising apex arrow symbolizing focused learning and steady progress.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 32,
  variant = 'blue',
  animated = false,
  className = '',
}) => {
  const palette =
    variant === 'aether'
      ? { bg: '#161F36', bgBorder: 'rgba(107, 138, 253, 0.42)', book: '#8DA6FE', ribbon: '#FFFFFF', spark: '#6B8AFD' }
      : variant === 'white'
        ? { bg: '#FFFFFF', bgBorder: 'rgba(23, 27, 34, 0.12)', book: '#285A9B', ribbon: '#285A9B', spark: '#4F82C7' }
        : variant === 'dark'
          ? { bg: '#171B22', bgBorder: 'rgba(255, 255, 255, 0.12)', book: '#E5EDF8', ribbon: '#FFFFFF', spark: '#7FB0EE' }
          : variant === 'current'
            ? { bg: 'currentColor', bgBorder: 'transparent', book: '#FFFFFF', ribbon: '#FFFFFF', spark: '#FFFFFF' }
            : { bg: '#285A9B', bgBorder: 'rgba(255, 255, 255, 0.18)', book: '#B8D0F0', ribbon: '#FFFFFF', spark: '#E5EDF8' };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${animated ? 'ss-brand-animated ' : ''}${className}`}
    >
      {/* Rounded geometric container */}
      {variant !== 'current' && (
        <>
          <rect width="36" height="36" rx="10" fill={palette.bg} />
          <rect
            x="0.75"
            y="0.75"
            width="34.5"
            height="34.5"
            rx="9.25"
            stroke={palette.bgBorder}
            strokeWidth="1.2"
          />
        </>
      )}

      {/* Open book wings forming the learning foundation */}
      <path
        d="M8.5 23.2C11.2 21.8 14.3 21.9 18 24C21.7 21.9 24.8 21.8 27.5 23.2V26.2C24.8 24.8 21.7 24.9 18 27C14.3 24.9 11.2 24.8 8.5 26.2V23.2Z"
        fill={palette.book}
        fillOpacity={variant === 'current' ? 0.55 : 0.92}
        className={animated ? 'ss-brand-book' : undefined}
        style={{ transformOrigin: '18px 25px' }}
      />

      {/* Abstract geometric "S" sweeping upward into forward progress */}
      <path
        d="M22.2 10.6H14.8C12.7 10.6 11.2 12 11.2 13.8C11.2 15.6 12.6 16.9 14.8 16.9H20.6C22.9 16.9 24.4 18.2 24.4 20.1C24.4 21 24 21.8 23.4 22.3"
        stroke={palette.ribbon}
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'ss-brand-ribbon' : undefined}
      />

      {/* Subtle rising progress chevron at the top-right terminal */}
      <path
        d="M20.2 7.8L25.4 10.5L21.6 14.3"
        stroke={palette.spark}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'ss-brand-spark' : undefined}
        style={{ transformOrigin: '22px 11px' }}
      />
    </svg>
  );
};

export interface BrandLogoProps {
  size?: number;
  variant?: BrandMarkVariant;
  subtitle?: string;
  compact?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

/**
 * Primary StudySprint horizontal logo with geometric symbol and wordmark.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 34,
  variant = 'blue',
  subtitle,
  compact = false,
  className = '',
  wordmarkClassName = '',
}) => (
  <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
    <BrandMark size={size} variant={variant} className="shrink-0" />
    {!compact && (
      <span className="min-w-0 leading-none">
        <span
          className={`font-display block text-[18px] font-bold tracking-[-0.03em] whitespace-nowrap ${
            wordmarkClassName || 'text-[var(--text-primary)]'
          }`}
        >
          Study
          <span
            className={
              variant === 'aether'
                ? 'text-[#6B8AFD]'
                : variant === 'dark'
                  ? 'text-[#7FB0EE]'
                  : 'text-[var(--accent-primary)]'
            }
          >
            Sprint
          </span>
        </span>
        {subtitle && (
          <span className="mt-0.5 block text-[11px] font-medium text-[var(--text-muted)] truncate">
            {subtitle}
          </span>
        )}
      </span>
    )}
  </span>
);
