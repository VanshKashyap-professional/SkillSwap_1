import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { NavigationRouteId, PersistedAppState, User, Wallet } from '@/src/types';
import { storageService } from '@/src/services/storageService';
import {
  bookingService,
  type BookingExecutionResult,
} from '@/src/services/bookingService';
import {
  cancellationService,
  type CancelBookingResult,
} from '@/src/services/cancellationService';
import {
  completionService,
  type CompleteSessionResult,
} from '@/src/services/completionService';
import {
  offerService,
  type CreateSkillOfferInput,
  type CreateSkillOfferResult,
} from '@/src/services/offerService';
import {
  ratingService,
  type SubmitRatingResult,
} from '@/src/services/ratingService';
import { formatCredits } from '@/src/utils/formatters';
import { useToast } from './ToastContext';

export interface BookSessionInput {
  skillOfferId: string;
  timeSlotId: string;
  notes?: string;
}

export type CreateOfferActionInput = Omit<CreateSkillOfferInput, 'mentorId'>;

export interface SubmitRatingActionInput {
  bookingId: string;
  score: number;
  comment?: string;
}

interface AppContextValue {
  state: PersistedAppState;
  activeUser: User;
  activeWallet: Wallet;
  activeRoute: NavigationRouteId;
  users: User[];
  unreadNotificationCount: number;
  isHydrating: boolean;
  switchMember: (userId: string) => void;
  navigate: (route: NavigationRouteId) => void;
  bookSession: (input: BookSessionInput) => BookingExecutionResult;
  cancelSession: (bookingId: string) => CancelBookingResult;
  completeSession: (bookingId: string) => CompleteSessionResult;
  createSkillOffer: (input: CreateOfferActionInput) => CreateSkillOfferResult;
  submitRating: (input: SubmitRatingActionInput) => SubmitRatingResult;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoWorkspace: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [initialLoad] = useState(() => storageService.loadOrSeed());
  const [state, setState] = useState<PersistedAppState>(initialLoad.state);
  const [isHydrating, setIsHydrating] = useState(false);

  const stateRef = useRef<PersistedAppState>(state);
  stateRef.current = state;
  const mutationLockRef = useRef<boolean>(false);
  const storageWarnedRef = useRef<boolean>(false);

  const notifyIfStorageWriteFailed = useCallback(() => {
    if (!storageService.getLastWriteSucceeded() && !storageWarnedRef.current) {
      storageWarnedRef.current = true;
      showToast({
        title: 'Local storage unavailable',
        description:
          'Changes remain active in this session, but your browser could not save them to local storage.',
        tone: 'warning',
      });
    }
  }, [showToast]);

  useEffect(() => {
    if (initialLoad.wasRecoveredFromMalformedData) {
      showToast({
        title: 'Workspace storage recovered',
        description: 'Malformed local data was detected and restored to clean seed data.',
        tone: 'warning',
      });
    }
  }, [initialLoad.wasRecoveredFromMalformedData, showToast]);

  const activeUser = useMemo<User>(() => {
    const found = state.data.users.find((u) => u.id === state.activeUserId);
    if (found) return found;
    const fallback = state.data.users[0];
    if (!fallback) {
      throw new Error('SkillSwap store initialized with zero users');
    }
    return fallback;
  }, [state.activeUserId, state.data.users]);

  const activeWallet = useMemo<Wallet>(() => {
    const found = state.data.wallets.find((w) => w.userId === activeUser.id);
    if (found) return found;
    return {
      id: `wal_${activeUser.id}`,
      userId: activeUser.id,
      availableCredits: 10,
      reservedCredits: 0,
      lifetimeEarned: 0,
      lifetimeSpent: 0,
      updatedAt: state.lastUpdatedAt,
    };
  }, [activeUser.id, state.data.wallets, state.lastUpdatedAt]);

  const unreadNotificationCount = useMemo(
    () =>
      state.data.notifications.filter((n) => n.userId === activeUser.id && !n.isRead).length,
    [activeUser.id, state.data.notifications],
  );

  const switchMember = useCallback(
    (userId: string) => {
      if (userId === stateRef.current.activeUserId) return;
      const targetUser = stateRef.current.data.users.find((u) => u.id === userId);
      if (!targetUser) return;

      setIsHydrating(true);
      const next = storageService.updateActiveUser(stateRef.current, userId);
      stateRef.current = next;
      setState(next);
      window.setTimeout(() => setIsHydrating(false), 120);

      showToast({
        title: `Switched to ${targetUser.name}`,
        description: `Roll No. ${targetUser.rollNumber} · Viewing member dashboard`,
        tone: 'neutral',
      });
    },
    [showToast],
  );

  const navigate = useCallback((route: NavigationRouteId) => {
    if (stateRef.current.activeRoute === route) return;
    const next = storageService.updateActiveRoute(stateRef.current, route);
    stateRef.current = next;
    setState(next);
  }, []);

  const bookSession = useCallback(
    (input: BookSessionInput): BookingExecutionResult => {
      if (mutationLockRef.current) {
        return {
          ok: false,
          code: 'DUPLICATE_SUBMISSION',
          message: 'Another operation is currently in progress. Please wait a moment.',
        };
      }

      mutationLockRef.current = true;
      try {
        const current = stateRef.current;
        const result = bookingService.createBooking(current.data, {
          learnerId: current.activeUserId,
          skillOfferId: input.skillOfferId,
          timeSlotId: input.timeSlotId,
          notes: input.notes,
        });

        if (!result.ok) return result;

        const nextPersisted = storageService.saveState({
          ...current,
          data: result.nextData,
        });
        stateRef.current = nextPersisted;
        setState(nextPersisted);
        notifyIfStorageWriteFailed();

        showToast({
          title: 'Session booked successfully',
          description: `${formatCredits(Math.abs(result.transaction.amount))} deducted · Remaining balance: ${formatCredits(result.wallet.availableCredits)}`,
          tone: 'success',
        });

        return result;
      } finally {
        mutationLockRef.current = false;
      }
    },
    [notifyIfStorageWriteFailed, showToast],
  );

  const cancelSession = useCallback(
    (bookingId: string): CancelBookingResult => {
      if (mutationLockRef.current) {
        return {
          ok: false,
          code: 'DUPLICATE_SUBMISSION',
          message: 'Cancellation is already being processed.',
        };
      }

      mutationLockRef.current = true;
      try {
        const current = stateRef.current;
        const result = cancellationService.cancelBooking(current.data, {
          bookingId,
          learnerId: current.activeUserId,
        });

        if (!result.ok) return result;

        const nextPersisted = storageService.saveState({
          ...current,
          data: result.nextData,
        });
        stateRef.current = nextPersisted;
        setState(nextPersisted);
        notifyIfStorageWriteFailed();

        showToast({
          title: 'Session cancelled',
          description:
            result.refund.refundAmount > 0
              ? `${formatCredits(result.refund.refundAmount)} refunded (${result.refund.refundPercent}% policy) · Slot released.`
              : 'No credit refund applied under 2-hour policy · Slot released.',
          tone: 'neutral',
        });

        return result;
      } finally {
        mutationLockRef.current = false;
      }
    },
    [notifyIfStorageWriteFailed, showToast],
  );

  const completeSession = useCallback(
    (bookingId: string): CompleteSessionResult => {
      if (mutationLockRef.current) {
        return {
          ok: false,
          code: 'DUPLICATE_SUBMISSION',
          message: 'Session completion is already being processed.',
        };
      }

      mutationLockRef.current = true;
      try {
        const current = stateRef.current;
        const result = completionService.completeSession(current.data, {
          bookingId,
          mentorId: current.activeUserId,
        });

        if (!result.ok) return result;

        const nextPersisted = storageService.saveState({
          ...current,
          data: result.nextData,
        });
        stateRef.current = nextPersisted;
        setState(nextPersisted);
        notifyIfStorageWriteFailed();

        showToast({
          title: 'Session marked completed',
          description: `+${formatCredits(result.transaction.amount)} credited to your wallet · Balance: ${formatCredits(result.mentorWallet.availableCredits)}`,
          tone: 'success',
        });

        return result;
      } finally {
        mutationLockRef.current = false;
      }
    },
    [notifyIfStorageWriteFailed, showToast],
  );

  const createSkillOffer = useCallback(
    (input: CreateOfferActionInput): CreateSkillOfferResult => {
      if (mutationLockRef.current) {
        return {
          ok: false,
          code: 'DUPLICATE_SUBMISSION',
          message: 'Skill offer publication is already being processed.',
        };
      }

      mutationLockRef.current = true;
      try {
        const current = stateRef.current;
        const result = offerService.createSkillOffer(current.data, {
          ...input,
          mentorId: current.activeUserId,
        });

        if (!result.ok) return result;

        const nextPersisted = storageService.saveState({
          ...current,
          data: result.nextData,
        });
        stateRef.current = nextPersisted;
        setState(nextPersisted);
        notifyIfStorageWriteFailed();

        showToast({
          title: 'Skill offer published',
          description: `"${result.offer.title}" is now live in the Marketplace with ${result.slots.length} open ${result.slots.length === 1 ? 'slot' : 'slots'}.`,
          tone: 'success',
        });

        return result;
      } finally {
        mutationLockRef.current = false;
      }
    },
    [notifyIfStorageWriteFailed, showToast],
  );

  const submitRating = useCallback(
    (input: SubmitRatingActionInput): SubmitRatingResult => {
      if (mutationLockRef.current) {
        return {
          ok: false,
          code: 'DUPLICATE_SUBMISSION',
          message: 'Rating submission is already being processed.',
        };
      }

      mutationLockRef.current = true;
      try {
        const current = stateRef.current;
        const result = ratingService.submitRating(current.data, {
          bookingId: input.bookingId,
          reviewerId: current.activeUserId,
          score: input.score,
          comment: input.comment,
        });

        if (!result.ok) return result;

        const nextPersisted = storageService.saveState({
          ...current,
          data: result.nextData,
        });
        stateRef.current = nextPersisted;
        setState(nextPersisted);
        notifyIfStorageWriteFailed();

        showToast({
          title: 'Rating submitted',
          description: `Rated ${result.rating.score}/5 · Offer average is now ${result.updatedOffer.averageRating.toFixed(1)}.`,
          tone: 'success',
        });

        return result;
      } finally {
        mutationLockRef.current = false;
      }
    },
    [notifyIfStorageWriteFailed, showToast],
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    const next = storageService.markNotificationRead(stateRef.current, notificationId);
    stateRef.current = next;
    setState(next);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    const next = storageService.markAllNotificationsReadForUser(
      stateRef.current,
      stateRef.current.activeUserId,
    );
    stateRef.current = next;
    setState(next);
    showToast({
      title: 'Notifications cleared',
      description: 'All notifications for the current member are marked as read.',
      tone: 'success',
    });
  }, [showToast]);

  const resetDemoWorkspace = useCallback(() => {
    const fresh = storageService.resetToSeed();
    stateRef.current = fresh;
    setState(fresh);
    showToast({
      title: 'Workspace reset to defaults',
      description: 'Seeded members, 10-credit starter balances, and sessions have been restored.',
      tone: 'success',
    });
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      activeUser,
      activeWallet,
      activeRoute: state.activeRoute,
      users: state.data.users,
      unreadNotificationCount,
      isHydrating,
      switchMember,
      navigate,
      bookSession,
      cancelSession,
      completeSession,
      createSkillOffer,
      submitRating,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoWorkspace,
    }),
    [
      state,
      activeUser,
      activeWallet,
      unreadNotificationCount,
      isHydrating,
      switchMember,
      navigate,
      bookSession,
      cancelSession,
      completeSession,
      createSkillOffer,
      submitRating,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoWorkspace,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
