import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/src/utils/cn';
import { useClickOutside } from '@/src/hooks/useClickOutside';

export interface DropdownProps {
  trigger: (props: { isOpen: boolean; toggle: () => void }) => ReactNode;
  children: (props: { close: () => void }) => ReactNode;
  align?: 'left' | 'right';
  positionClass?: string;
  widthClass?: string;
  className?: string;
  menuLabel?: string;
}

export function Dropdown({
  trigger,
  children,
  align = 'right',
  positionClass,
  widthClass = 'w-64',
  className,
  menuLabel,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  useClickOutside(containerRef, close, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
        const triggerBtn = containerRef.current?.querySelector<HTMLElement>(
          'button[aria-haspopup="menu"]',
        );
        triggerBtn?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [close, isOpen]);

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      {trigger({ isOpen, toggle })}
      {isOpen ? (
        <div
          role="menu"
          aria-label={menuLabel}
          className={cn(
            'ss-animate-popover absolute top-full mt-1.5 z-40 rounded-lg border border-zinc-200/90 bg-white py-1',
            'max-w-[calc(100vw-1.5rem)] shadow-[var(--ss-shadow-overlay)]',
            positionClass ?? (align === 'right' ? 'right-0' : 'left-0'),
            widthClass,
          )}
        >
          {children({ close })}
        </div>
      ) : null}
    </div>
  );
}

export interface DropdownItemProps {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  className?: string;
}

export function DropdownItem({
  children,
  onClick,
  active = false,
  danger = false,
  disabled = false,
  className,
}: DropdownItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2.5 px-3 py-2 text-left text-[13px] transition-colors duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:bg-zinc-100',
        disabled ? 'opacity-50 pointer-events-none' : '',
        danger
          ? 'text-red-700 hover:bg-red-50/90'
          : active
            ? 'bg-zinc-100/90 text-zinc-950 font-medium'
            : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function DropdownSeparator() {
  return <div className="my-1 h-px bg-zinc-200/75" role="separator" />;
}
