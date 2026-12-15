import { cn } from '@/src/utils/cn';

export interface SkillSwapLogoProps {
  compact?: boolean;
  className?: string;
}

export function SkillSwapLogo({ compact = false, className }: SkillSwapLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0', className)}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#18181B" />
        <path
          d="M7.5 9.25H16.5M16.5 9.25L13.75 6.5M16.5 9.25L13.75 12"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 14.75H7.5M7.5 14.75L10.25 12M7.5 14.75L10.25 17.5"
          stroke="#A5B4FC"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact ? (
        <span className="font-semibold text-[15px] tracking-[-0.02em] text-zinc-950 font-[var(--ss-font-display)]">
          SkillSwap
        </span>
      ) : null}
    </span>
  );
}
