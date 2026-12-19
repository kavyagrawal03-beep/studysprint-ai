import React from 'react';

export interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Original StudySprint monochrome orbital mark (AETHER X design system).
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 28, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect width="32" height="32" rx="9" fill="currentColor" fillOpacity="0.08" />
    <rect
      x="0.75"
      y="0.75"
      width="30.5"
      height="30.5"
      rx="8.25"
      stroke="currentColor"
      strokeOpacity="0.18"
      strokeWidth="1.2"
    />
    <circle cx="16" cy="16" r="8.75" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.92" />
    <ellipse
      cx="16"
      cy="16"
      rx="10.25"
      ry="3.9"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeOpacity="0.62"
      transform="rotate(-28 16 16)"
    />
    <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    <circle cx="23.2" cy="11.8" r="1.15" fill="currentColor" />
  </svg>
);
