import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export type ToastTone = 'neutral' | 'success' | 'warning';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
}

export interface ToastViewportProps {
  toasts: ReadonlyArray<ToastMessage>;
  onDismiss: (id: string) => void;
}

const toneIcon: Record<ToastTone, typeof Info> = {
  neutral: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
};

const toneAccent: Record<ToastTone, string> = {
  neutral: 'text-zinc-500',
  success: 'text-emerald-600',
  warning: 'text-amber-600',
};

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const tone = toast.tone ?? 'neutral';
        const Icon = toneIcon[tone];
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'ss-animate-toast pointer-events-auto flex items-start gap-3 rounded-lg border border-zinc-200/95 bg-white px-3.5 py-3',
              'shadow-[var(--ss-shadow-overlay)]',
            )}
          >
            <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', toneAccent[tone])} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-zinc-950 leading-snug">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 text-xs text-zinc-500 leading-relaxed">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className={cn(
                'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors duration-150 cursor-pointer',
                designTokens.focus.ringClass,
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
