import type { ReactNode } from 'react';
import { cn } from '@/src/utils/cn';

export type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-zinc-100/90 text-zinc-700 border-zinc-200/90',
  success: 'bg-emerald-50/85 text-emerald-800 border-emerald-200/80',
  warning: 'bg-amber-50/90 text-amber-800 border-amber-200/80',
  danger: 'bg-red-50/85 text-red-700 border-red-200/80',
  info: 'bg-slate-50 text-slate-700 border-slate-200/90',
  brand: 'bg-indigo-50/90 text-indigo-700 border-indigo-200/80',
};

export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[5px] border px-1.5 py-[2px] text-[11px] font-medium leading-4 tracking-[-0.005em] whitespace-nowrap shrink-0',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
