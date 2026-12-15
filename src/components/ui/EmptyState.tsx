import type { ReactNode } from 'react';
import { cn } from '@/src/utils/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-lg border border-zinc-200/90 bg-white px-6 py-11 ss-animate-fade',
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200/90 bg-zinc-50 text-zinc-500">
          {icon}
        </div>
      ) : null}
      <h3 className="text-sm font-semibold tracking-[-0.01em] text-zinc-950">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-zinc-500 leading-relaxed">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
