import { Menu } from 'lucide-react';
import { NAVIGATION_ROUTES } from '@/src/data/projectOwner';
import { useApp } from '@/src/context/AppContext';
import { SkillSwapLogo } from '@/src/components/shared/SkillSwapLogo';
import { NotificationMenu } from './NotificationMenu';
import { ProfileMenu } from './ProfileMenu';
import { formatCredits } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
  isMobileMenuOpen?: boolean;
}

export function TopBar({ onOpenMobileMenu, isMobileMenuOpen = false }: TopBarProps) {
  const { activeRoute, activeUser, activeWallet, navigate } = useApp();
  const routeMeta =
    NAVIGATION_ROUTES.find((item) => item.id === activeRoute) ?? NAVIGATION_ROUTES[0];

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-zinc-200/80 bg-white/95 backdrop-blur-sm">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            aria-expanded={isMobileMenuOpen}
            aria-haspopup="dialog"
            className={cn(
              'lg:hidden inline-flex h-10 w-10 -ml-2 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 transition-colors duration-150 cursor-pointer shrink-0',
              designTokens.focus.ringClass,
            )}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="lg:hidden shrink-0">
            <SkillSwapLogo compact />
          </div>

          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] min-w-0">
            <button
              type="button"
              onClick={() => navigate('overview')}
              className={cn(
                'hidden lg:inline text-zinc-500 hover:text-zinc-900 transition-colors duration-150 whitespace-nowrap cursor-pointer rounded',
                designTokens.focus.ringClass,
              )}
            >
              SkillSwap
            </button>
            <span className="hidden lg:inline text-zinc-300 select-none" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-zinc-950 truncate">
              {routeMeta?.pageTitle ?? 'Overview'}
            </span>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('wallet')}
            aria-label={`Available credit balance: ${formatCredits(activeWallet.availableCredits)}. Open Credit Wallet`}
            className={cn(
              'inline-flex items-center gap-2 h-8 px-2.5 rounded-md border border-zinc-200/80 bg-zinc-50/70 text-xs text-zinc-600',
              'hover:bg-zinc-100/80 hover:border-zinc-300 transition-[background-color,border-color] duration-150 whitespace-nowrap cursor-pointer',
              designTokens.focus.ringClass,
            )}
          >
            <span className="hidden md:inline font-mono text-[11px] text-zinc-500 tabular-nums">
              {activeUser.rollNumber}
            </span>
            <span aria-hidden="true" className="hidden md:inline text-zinc-300">
              ·
            </span>
            <span className="font-mono text-xs font-semibold text-zinc-950 tabular-nums">
              {formatCredits(activeWallet.availableCredits)}
            </span>
          </button>

          <NotificationMenu />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
