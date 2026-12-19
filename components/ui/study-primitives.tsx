import React from 'react';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  icon,
  action,
  className = '',
}) => (
  <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
    <div className="flex items-center gap-3 min-w-0">
      {icon && (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <h2 className="font-editorial text-[22px] sm:text-[24px] font-medium tracking-[-0.02em] leading-tight text-[var(--text-primary)] truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-2">{subtitle}</p>
        )}
      </div>
    </div>
    {action && <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div>}
  </div>
);

export const PageHeader = SectionHeader;

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  legend?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  legend,
  children,
  footer,
  className = '',
}) => (
  <div className={`ss-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
          {title}
        </h3>
        {subtitle && <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>}
      </div>
      {legend && <div className="shrink-0">{legend}</div>}
    </div>
    <div className="w-full">{children}</div>
    {footer && (
      <div className="border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
        {footer}
      </div>
    )}
  </div>
);

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => (
  <div
    className={`rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 px-6 py-10 text-center space-y-2.5 ${className}`}
  >
    {icon && (
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
        {icon}
      </div>
    )}
    <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
    {description && (
      <p className="mx-auto max-w-md text-xs leading-relaxed text-[var(--text-muted)]">{description}</p>
    )}
    {action && <div className="pt-1.5">{action}</div>}
  </div>
);
