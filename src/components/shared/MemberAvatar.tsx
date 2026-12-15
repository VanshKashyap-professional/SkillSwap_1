import type { User } from '@/src/types';
import { cn } from '@/src/utils/cn';
import { getInitials } from '@/src/utils/formatters';

export interface MemberAvatarProps {
  name: string;
  tone?: User['avatarTone'];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const toneClasses: Record<User['avatarTone'], string> = {
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  sky: 'bg-sky-50 text-sky-800 border-sky-200/80',
  amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
  zinc: 'bg-zinc-100 text-zinc-800 border-zinc-200/90',
};

const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
};

export function MemberAvatar({ name, tone = 'zinc', size = 'md', className }: MemberAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md border font-semibold font-mono tracking-tight select-none',
        toneClasses[tone],
        sizeClasses[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
