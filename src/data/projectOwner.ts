import type { NavigationRouteMeta, ProjectOwnerIdentity } from '@/src/types';

export const PROJECT_OWNER: ProjectOwnerIdentity = {
  name: 'Vansh Kashyap',
  rollNumber: '2601030139',
  institution: 'PW IOI (NOIDA)',
};

export const STARTER_CREDITS = 10;

export const NAVIGATION_ROUTES: ReadonlyArray<NavigationRouteMeta> = [
  {
    id: 'overview',
    label: 'Overview',
    pageTitle: 'Overview',
    description: 'Your skill exchange summary, credit standing, and active peer sessions.',
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    pageTitle: 'Marketplace',
    description: 'Browse peer-taught skill sessions available across campus cohorts.',
  },
  {
    id: 'sessions',
    label: 'My Sessions',
    pageTitle: 'My Sessions',
    description: 'Track active, upcoming, and completed teaching and learning sessions.',
  },
  {
    id: 'wallet',
    label: 'Credit Wallet',
    pageTitle: 'Credit Wallet',
    description: 'Review your time-credit balance, reserved holds, and ledger entries.',
  },
  {
    id: 'mentor-desk',
    label: 'Mentor Desk',
    pageTitle: 'Mentor Desk',
    description: 'Manage the skill offers, availability windows, and peer reviews you host.',
  },
];
