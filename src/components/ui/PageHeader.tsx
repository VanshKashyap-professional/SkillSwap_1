import type { ReactNode } from 'react';
import { cn } from '@/src/utils/cn';

export interface PageHeaderProps {
  title: string;
  description?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, meta, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between pb-5 sm:pb-6 border-b border-zinc-200/80',
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        {meta ? <div className="text-xs text-zinc-500">{meta}</div> : null}
        <h1 className="text-[22px] sm:text-2xl font-semibold tracking-[-0.025em] text-zinc-950 leading-tight">
          {title}
        </h1>
        {description ? (
          <p className="text-[13px] sm:text-sm text-zinc-500 max-w-2xl leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-end">{actions}</div>
      ) : null}
    </header>
  );
}
