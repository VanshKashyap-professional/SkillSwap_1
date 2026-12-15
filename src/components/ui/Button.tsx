import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-zinc-900 text-white border border-zinc-900 hover:bg-zinc-800 hover:border-zinc-800 active:bg-zinc-950 shadow-[0_1px_2px_rgba(9,9,11,0.08),inset_0_1px_0_rgba(255,255,255,0.08)]',
  accent:
    'bg-indigo-600 text-white border border-indigo-600 hover:bg-indigo-700 hover:border-indigo-700 active:bg-indigo-800 shadow-[0_1px_2px_rgba(79,70,229,0.18),inset_0_1px_0_rgba(255,255,255,0.12)]',
  secondary:
    'bg-white text-zinc-900 border border-zinc-200/95 hover:bg-zinc-50 hover:border-zinc-300 active:bg-zinc-100/90 shadow-[var(--ss-shadow-xs)]',
  ghost:
    'bg-transparent text-zinc-600 border border-transparent hover:bg-zinc-100/90 hover:text-zinc-950 active:bg-zinc-200/60',
  danger:
    'bg-white text-red-700 border border-red-200/90 hover:bg-red-50 hover:border-red-300 active:bg-red-100/80 shadow-[var(--ss-shadow-xs)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-10 px-4 text-sm gap-2',
  icon: 'h-9 w-9 p-0 justify-center',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    leftIcon,
    rightIcon,
    className,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-md font-medium tracking-[-0.005em] whitespace-nowrap shrink-0 select-none',
        'transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.985]',
        'disabled:opacity-45 disabled:pointer-events-none cursor-pointer',
        designTokens.focus.ringClass,
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {leftIcon ? <span className="shrink-0 inline-flex items-center">{leftIcon}</span> : null}
      {children}
      {rightIcon ? <span className="shrink-0 inline-flex items-center">{rightIcon}</span> : null}
    </button>
  );
});
