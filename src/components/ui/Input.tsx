import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/src/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, leftIcon, rightAdornment, id, className, ...props },
  ref,
) {
  const inputId = id ?? (label ? `ss-input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={inputId} className="block text-xs font-medium text-zinc-700 mb-1.5">
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {leftIcon ? (
          <span className="pointer-events-none absolute left-3 text-zinc-400 inline-flex items-center">
            {leftIcon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full h-9 rounded-md bg-white text-sm text-zinc-900 placeholder:text-zinc-400',
            'border border-zinc-200 transition-[border-color,box-shadow] duration-150',
            'hover:border-zinc-300 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15',
            'disabled:bg-zinc-50 disabled:text-zinc-500 disabled:cursor-not-allowed',
            leftIcon ? 'pl-9' : 'px-3',
            rightAdornment ? 'pr-9' : 'pr-3',
            error ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15' : '',
            className,
          )}
          {...props}
        />
        {rightAdornment ? (
          <span className="absolute right-2.5 inline-flex items-center">{rightAdornment}</span>
        ) : null}
      </div>
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-zinc-500">{helperText}</p>
      ) : null}
    </div>
  );
});
