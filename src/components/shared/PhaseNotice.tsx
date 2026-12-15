import { Info } from 'lucide-react';
import { cn } from '@/src/utils/cn';

export interface PhaseNoticeProps {
  title: string;
  description: string;
  className?: string;
}

export function PhaseNotice({ title, description, className }: PhaseNoticeProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-lg border border-zinc-200/90 bg-zinc-50/80 px-4 py-3',
        className,
      )}
    >
      <Info className="h-4 w-4 text-zinc-500 mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-zinc-900">{title}</p>
        <p className="mt-0.5 text-xs text-zinc-600 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
