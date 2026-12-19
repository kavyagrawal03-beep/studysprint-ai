import React from 'react';
import { ArrowRight } from 'lucide-react';

export type EmptyStateVariant = 'notebook' | 'book' | 'journey' | 'calendar' | 'analytics';

export interface EmptyStateIllustrationProps {
  variant: EmptyStateVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Education-themed inline SVG empty state illustrations.
 * Friendly, encouraging, lightweight, and dark-mode native.
 */
export const EmptyStateIllustration: React.FC<EmptyStateIllustrationProps> = ({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 px-6 py-10 text-center ${className}`}
    >
      <div className="mb-4 flex h-20 w-24 items-center justify-center ss-motif-float">
        {variant === 'notebook' && (
          <svg viewBox="0 0 96 76" className="h-full w-full" fill="none" aria-hidden="true">
            <rect x="20" y="10" width="56" height="58" rx="8" fill="#181F2C" stroke="#6B8AFD" strokeWidth="2" />
            <line x1="32" y1="24" x2="64" y2="24" stroke="#8DA6FE" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
            <line x1="32" y1="34" x2="60" y2="34" stroke="#8C9BB2" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.4" />
            <line x1="32" y1="44" x2="54" y2="44" stroke="#8C9BB2" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.3" />
            <circle cx="20" cy="24" r="3" fill="#6B8AFD" />
            <circle cx="20" cy="38" r="3" fill="#A78BFA" />
            <circle cx="20" cy="52" r="3" fill="#6B8AFD" />
            <path d="M68 48L78 38L83 43L73 53L67 54L68 48Z" fill="#6B8AFD" fillOpacity="0.3" stroke="#8DA6FE" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
        )}

        {variant === 'book' && (
          <svg viewBox="0 0 96 76" className="h-full w-full" fill="none" aria-hidden="true">
            <path
              d="M48 22C40 16 26 15 16 20V56C26 51 40 52 48 58C56 52 70 51 80 56V20C70 15 56 16 48 22Z"
              fill="#181F2C"
              stroke="#A78BFA"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="48" y1="22" x2="48" y2="58" stroke="#6B8AFD" strokeWidth="2" />
            <path d="M25 30H40M25 38H38M56 30H71M56 38H69" stroke="#8DA6FE" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.65" />
            <path d="M62 12L66 20L62 18L58 20L62 12Z" fill="#6B8AFD" />
          </svg>
        )}

        {variant === 'journey' && (
          <svg viewBox="0 0 96 76" className="h-full w-full" fill="none" aria-hidden="true">
            <path
              d="M14 54C26 54 28 32 42 32C56 32 58 46 72 40C77 38 80 31 82 22"
              stroke="#6B8AFD"
              strokeWidth="2.4"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
            <circle cx="14" cy="54" r="5" fill="#6B8AFD" />
            <circle cx="42" cy="32" r="5" fill="#181F2C" stroke="#A78BFA" strokeWidth="2.2" />
            <circle cx="72" cy="40" r="5" fill="#181F2C" stroke="#8DA6FE" strokeWidth="2.2" />
            <path d="M82 14L85 20L91 21L86.5 25L87.5 31L82 28L76.5 31L77.5 25L73 21L79 20L82 14Z" fill="#FBBF24" fillOpacity="0.85" />
          </svg>
        )}

        {variant === 'calendar' && (
          <svg viewBox="0 0 96 76" className="h-full w-full" fill="none" aria-hidden="true">
            <rect x="16" y="18" width="64" height="46" rx="8" fill="#181F2C" stroke="#6B8AFD" strokeWidth="2" />
            <line x1="16" y1="30" x2="80" y2="30" stroke="#6B8AFD" strokeWidth="1.6" strokeOpacity="0.5" />
            <rect x="30" y="12" width="6" height="10" rx="3" fill="#A78BFA" />
            <rect x="60" y="12" width="6" height="10" rx="3" fill="#A78BFA" />
            <rect x="26" y="38" width="10" height="8" rx="2" fill="#6B8AFD" fillOpacity="0.4" />
            <rect x="43" y="38" width="10" height="8" rx="2" fill="#8C9BB2" fillOpacity="0.22" />
            <rect x="60" y="38" width="10" height="8" rx="2" fill="#8C9BB2" fillOpacity="0.22" />
            <rect x="26" y="51" width="10" height="8" rx="2" fill="#8C9BB2" fillOpacity="0.22" />
            <rect x="43" y="51" width="10" height="8" rx="2" fill="#34D399" fillOpacity="0.35" />
          </svg>
        )}

        {variant === 'analytics' && (
          <svg viewBox="0 0 96 76" className="h-full w-full" fill="none" aria-hidden="true">
            <line x1="16" y1="60" x2="80" y2="60" stroke="#8C9BB2" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.5" />
            <rect x="22" y="42" width="10" height="18" rx="3" fill="#6B8AFD" fillOpacity="0.4" />
            <rect x="38" y="30" width="10" height="30" rx="3" fill="#6B8AFD" fillOpacity="0.7" />
            <rect x="54" y="36" width="10" height="24" rx="3" fill="#A78BFA" fillOpacity="0.65" />
            <rect x="70" y="20" width="10" height="40" rx="3" fill="#34D399" fillOpacity="0.7" />
            <path d="M22 38L43 24L59 31L75 14" stroke="#F1F5F9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.75" />
            <circle cx="75" cy="14" r="3" fill="#6B8AFD" />
          </svg>
        )}
      </div>

      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
        {description}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="ss-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
