import { BookOpenCheck, CalendarClock, Compass, LayoutGrid, Wallet } from 'lucide-react';
import type { NavigationRouteId } from '@/src/types';
import { NavigationList, type NavItemConfig } from '@/src/components/ui';
import { SkillSwapLogo } from '@/src/components/shared/SkillSwapLogo';
import { MemberSwitcher } from './MemberSwitcher';
import { useApp } from '@/src/context/AppContext';
import { useMemberDashboard } from '@/src/hooks/useMemberDashboard';
import { PROJECT_OWNER } from '@/src/data/projectOwner';

export interface SidebarContentProps {
  onNavigate?: () => void;
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  const { activeRoute, navigate } = useApp();
  const { activeSessions, upcomingSessions, memberOffers } = useMemberDashboard();

  const workspaceItems: NavItemConfig<NavigationRouteId>[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <LayoutGrid className="h-4 w-4" />,
    },
    {
      id: 'marketplace',
      label: 'Marketplace',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      id: 'sessions',
      label: 'My Sessions',
      icon: <CalendarClock className="h-4 w-4" />,
      count: activeSessions.length + upcomingSessions.length,
    },
  ];

  const exchangeItems: NavItemConfig<NavigationRouteId>[] = [
    {
      id: 'wallet',
      label: 'Credit Wallet',
      icon: <Wallet className="h-4 w-4" />,
    },
    {
      id: 'mentor-desk',
      label: 'Mentor Desk',
      icon: <BookOpenCheck className="h-4 w-4" />,
      count: memberOffers.length,
    },
  ];

  const handleSelect = (route: NavigationRouteId) => {
    navigate(route);
    onNavigate?.();
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-14 items-center px-4 border-b border-zinc-200/80 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="rounded-md py-1 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 cursor-pointer"
          aria-label="SkillSwap Overview"
        >
          <SkillSwapLogo />
        </button>
      </div>

      <div className="px-3 pt-3 pb-2.5 border-b border-zinc-100 shrink-0">
        <MemberSwitcher align="left" />
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3.5 space-y-5">
        <div>
          <p className="px-2.5 pb-1.5 text-[11px] font-medium text-zinc-400">Workspace</p>
          <NavigationList
            items={workspaceItems}
            activeId={activeRoute}
            onSelect={handleSelect}
            ariaLabel="Workspace navigation"
          />
        </div>

        <div>
          <p className="px-2.5 pb-1.5 text-[11px] font-medium text-zinc-400">Exchange</p>
          <NavigationList
            items={exchangeItems}
            activeId={activeRoute}
            onSelect={handleSelect}
            ariaLabel="Exchange navigation"
          />
        </div>
      </div>

      <div className="border-t border-zinc-200/80 bg-zinc-50/75 px-4 py-3 shrink-0">
        <p className="text-[11px] font-medium text-zinc-500">Project Owner</p>
        <p className="mt-0.5 text-xs font-semibold text-zinc-950">{PROJECT_OWNER.name}</p>
        <p className="mt-0.5 font-mono text-[11px] text-zinc-600 tabular-nums">
          {PROJECT_OWNER.rollNumber} · {PROJECT_OWNER.institution}
        </p>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside
      aria-label="Workspace sidebar"
      className="hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 lg:border-r lg:border-zinc-200/80 lg:h-screen lg:sticky lg:top-0"
    >
      <SidebarContent />
    </aside>
  );
}
