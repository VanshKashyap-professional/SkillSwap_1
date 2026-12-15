import { useState, type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileDrawer } from './MobileDrawer';
import { PROJECT_OWNER } from '@/src/data/projectOwner';

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] text-zinc-900 overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-zinc-900 focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <Sidebar />
      <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          isMobileMenuOpen={mobileMenuOpen}
        />

        <main
          id="main-content"
          className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
        >
          {children}
        </main>

        <footer className="border-t border-zinc-200/75 bg-white/60">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs text-zinc-500">
            <p>
              SkillSwap · Peer-to-peer student skill exchange &amp; time-credit platform
            </p>
            <p className="font-mono text-[11px] text-zinc-600 tabular-nums">
              {PROJECT_OWNER.name} · Roll No. {PROJECT_OWNER.rollNumber} · {PROJECT_OWNER.institution}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
