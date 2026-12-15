import type { ReactNode } from 'react';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface NavItemConfig<T extends string = string> {
  id: T;
  label: string;
  icon: ReactNode;
  count?: number;
}

export interface NavigationListProps<T extends string = string> {
  items: ReadonlyArray<NavItemConfig<T>>;
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function NavigationList<T extends string = string>({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Primary navigation',
  className,
}: NavigationListProps<T>) {
  return (
    <nav aria-label={ariaLabel} className={cn('space-y-0.5', className)}>
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'group w-full flex items-center justify-between gap-2.5 rounded-md px-2.5 h-9 text-[13px] whitespace-nowrap',
              'transition-[background-color,color,box-shadow] duration-150 cursor-pointer',
              designTokens.focus.ringClass,
              isActive
                ? 'bg-zinc-100/95 text-zinc-950 font-medium ring-1 ring-inset ring-zinc-200/80'
                : 'text-zinc-600 hover:bg-zinc-100/65 hover:text-zinc-950 font-normal',
            )}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span
                className={cn(
                  'shrink-0 inline-flex items-center justify-center transition-colors duration-150',
                  isActive ? 'text-indigo-600' : 'text-zinc-400 group-hover:text-zinc-700',
                )}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </span>
            {typeof item.count === 'number' && item.count > 0 ? (
              <span
                className={cn(
                  'font-mono text-[11px] tabular-nums shrink-0 px-1.5 py-0.5 rounded-[4px] leading-none',
                  isActive
                    ? 'bg-white text-zinc-700 ring-1 ring-zinc-200/80'
                    : 'text-zinc-400 group-hover:text-zinc-600',
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}
