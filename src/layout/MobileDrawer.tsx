import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { SidebarContent } from './Sidebar';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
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

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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
        if (drawerRef.current?.querySelector('[role="menu"]')) {
          return;
        }
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const drawer = drawerRef.current;
        const focusables = getFocusableElements(drawer);
        if (focusables.length === 0) {
          event.preventDefault();
          drawer.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || active === drawer || !drawer.contains(active)) {
            event.preventDefault();
            last.focus({ preventScroll: true });
          }
        } else if (active === last || !drawer.contains(active)) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    const desktopMediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(min-width: 1024px)')
        : null;

    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        onCloseRef.current();
      }
    };

    if (desktopMediaQuery?.matches) {
      onCloseRef.current();
    } else {
      desktopMediaQuery?.addEventListener('change', handleViewportChange);
    }

    document.addEventListener('keydown', handleKeyDown);
    drawerRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      desktopMediaQuery?.removeEventListener('change', handleViewportChange);
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        className="ss-animate-fade fixed inset-0 bg-zinc-950/40 backdrop-blur-[1.5px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="ss-animate-drawer relative z-10 flex w-[280px] max-w-[85vw] h-full flex-col border-r border-zinc-200 bg-white shadow-[var(--ss-shadow-overlay)] outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className={cn(
            'absolute top-2.5 right-2.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors duration-150 cursor-pointer',
            designTokens.focus.ringClass,
          )}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <SidebarContent onNavigate={onClose} />
      </div>
    </div>
  );
}
