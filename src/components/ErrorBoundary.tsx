import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    if (import.meta.env.DEV) {
      console.error('[StudySprint ErrorBoundary]', error);
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="ss-obsidian-ambient flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
        <div className="ss-card ss-glow-edge w-full max-w-md rounded-3xl border border-[var(--border-luminous)] p-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
            <BrandMark size={26} className="text-[var(--text-primary)]" />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <AlertCircle className="h-3.5 w-3.5 text-[var(--color-warning)]" />
              <span>Recovery Mode</span>
            </div>
            <h1 className="font-editorial text-2xl font-medium text-[var(--text-primary)]">
              Something interrupted StudySprint
            </h1>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Your local study logs, notes, and saved conversations remain intact. Try resuming or reloading this screen.
            </p>
            {this.state.message && (
              <p className="mt-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[11px] text-[var(--text-muted)] break-words">
                {this.state.message}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReset}
              className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
