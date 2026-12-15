import { ToastProvider } from '@/src/context/ToastContext';
import { AppProvider, useApp } from '@/src/context/AppContext';
import { ErrorBoundary } from '@/src/components/shared/ErrorBoundary';
import { AppShell } from '@/src/layout/AppShell';
import { OverviewPage } from '@/src/pages/OverviewPage';
import { MarketplacePage } from '@/src/pages/MarketplacePage';
import { SessionsPage } from '@/src/pages/SessionsPage';
import { WalletPage } from '@/src/pages/WalletPage';
import { MentorDeskPage } from '@/src/pages/MentorDeskPage';

function WorkspaceRouter() {
  const { activeRoute } = useApp();

  switch (activeRoute) {
    case 'overview':
      return <OverviewPage />;
    case 'marketplace':
      return <MarketplacePage />;
    case 'sessions':
      return <SessionsPage />;
    case 'wallet':
      return <WalletPage />;
    case 'mentor-desk':
      return <MentorDeskPage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppProvider>
          <AppShell>
            <WorkspaceRouter />
          </AppShell>
        </AppProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
