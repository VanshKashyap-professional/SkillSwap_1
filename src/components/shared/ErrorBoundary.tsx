import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { PROJECT_OWNER } from '@/src/data/projectOwner';

export interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Intentionally omit exposing internal stack traces to end users.
  }

  private handleReload = () => {
    window.location.reload();
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-4 py-10 text-zinc-900">
        <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-[var(--ss-shadow-sm)] space-y-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-700">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-base font-semibold text-zinc-950">
                Something went wrong
              </h1>
              <p className="mt-1 text-sm text-zinc-600 leading-relaxed">
                SkillSwap encountered an unexpected display error. Your locally stored session and
                wallet data remain safe.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-200/80">
            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {PROJECT_OWNER.name} · {PROJECT_OWNER.rollNumber}
            </span>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reload workspace
            </button>
          </div>
        </div>
      </div>
    );
  }
}
