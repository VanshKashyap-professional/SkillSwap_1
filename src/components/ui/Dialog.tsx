import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      typeof window !== 'undefined' && document.documentElement
        ? Math.max(0, window.innerWidth - document.documentElement.clientWidth)
        : 0;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && panelRef.current) {
        const panel = panelRef.current;
        const focusables = getFocusableElements(panel);
        if (focusables.length === 0) {
          event.preventDefault();
          panel.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || active === panel || !panel.contains(active)) {
            event.preventDefault();
            last.focus({ preventScroll: true });
          }
        } else if (active === last || !panel.contains(active)) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    panelRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  const dialogContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
    >
      <div
        className="ss-animate-fade fixed inset-0 bg-zinc-950/40 backdrop-blur-[1.5px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'ss-animate-popover relative z-10 flex flex-col w-full max-h-[calc(100dvh-1.25rem)] sm:max-h-[calc(100dvh-2rem)] rounded-lg border border-zinc-200/90 bg-white',
          'shadow-[var(--ss-shadow-overlay)] outline-none',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200/80 px-4 sm:px-5 py-4 shrink-0">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-zinc-950"
            >
              {title}
            </h2>
            {description ? (
              <p id={descId} className="mt-1 text-xs sm:text-[13px] text-zinc-500 leading-relaxed">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className={cn(
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 transition-colors duration-150 cursor-pointer',
              designTokens.focus.ringClass,
            )}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 px-4 sm:px-5 py-4 overflow-y-auto">{children}</div>

        {footer ? (
          <div className="flex flex-wrap-reverse sm:flex-nowrap items-center justify-end gap-2 border-t border-zinc-200/80 bg-zinc-50/75 px-4 sm:px-5 py-3 rounded-b-lg shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body && typeof document.body.nodeType === 'number') {
    return createPortal(dialogContent, document.body);
  }

  return dialogContent;
}
