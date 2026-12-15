import { cn } from '@/src/utils/cn';

export interface LoadingStateProps {
  rows?: number;
  label?: string;
  className?: string;
}

export function LoadingState({
  rows = 3,
  label = 'Loading workspace data',
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        'rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75 ss-animate-fade',
        className,
      )}
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center justify-between gap-4 px-4 py-4 animate-pulse">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="h-3.5 w-2/5 max-w-[220px] rounded bg-zinc-200/80" />
            <div className="h-2.5 w-3/5 max-w-[340px] rounded bg-zinc-100" />
          </div>
          <div className="h-7 w-20 rounded-md bg-zinc-100 shrink-0" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
