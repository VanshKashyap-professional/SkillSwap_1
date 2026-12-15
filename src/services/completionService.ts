import type {
  Booking,
  Notification,
  SkillOffer,
  SkillSwapDataStore,
  TimeSlot,
  Wallet,
  WalletTransaction,
} from '@/src/types';
import { transactionService } from './transactionService';
import { walletService } from './walletService';

export interface CompleteSessionInput {
  bookingId: string;
  mentorId: string;
  nowMs?: number;
}

export type CompletionErrorCode =
  | 'BOOKING_NOT_FOUND'
  | 'OFFER_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'INVALID_STATUS'
  | 'SLOT_NOT_FOUND'
  | 'SESSION_NOT_STARTED'
  | 'DUPLICATE_EARNING'
  | 'DUPLICATE_SUBMISSION'
  | 'WALLET_ERROR';

export interface CompleteSessionSuccess {
  ok: true;
  booking: Booking;
  transaction: WalletTransaction;
  mentorWallet: Wallet;
  updatedSlot: TimeSlot;
  nextData: SkillSwapDataStore;
}

export interface CompleteSessionFailure {
  ok: false;
  code: CompletionErrorCode;
  message: string;
}

export type CompleteSessionResult = CompleteSessionSuccess | CompleteSessionFailure;

const inFlightCompletions = new Set<string>();

export function canMentorCompleteSession(
  booking: Booking,
  slot: TimeSlot | undefined,
  mentorId: string,
  nowMs: number = Date.now(),
  offer?: SkillOffer,
): { eligible: boolean; reason?: string } {
  if (booking.mentorId !== mentorId || (offer && offer.mentorId !== mentorId)) {
    return { eligible: false, reason: 'Only the mentor hosting this offer can complete it.' };
  }
  if (booking.status !== 'booked') {
    return {
      eligible: false,
      reason:
        booking.status === 'completed'
          ? 'Session has already been completed.'
          : 'Cancelled sessions cannot be completed.',
    };
  }
  if (!slot) {
    return { eligible: false, reason: 'Session time slot could not be found.' };
  }
  const startMs = new Date(slot.startTime).getTime();
  if (Number.isNaN(startMs) || nowMs < startMs) {
    return {
      eligible: false,
      reason: 'Available once the scheduled session start time is reached.',
    };
  }
  return { eligible: true };
}

export const completionService = {
  completeSession(
    data: SkillSwapDataStore,
    input: CompleteSessionInput,
  ): CompleteSessionResult {
    const lockKey = `complete:${input.bookingId}`;
    if (inFlightCompletions.has(lockKey)) {
      return {
        ok: false,
        code: 'DUPLICATE_SUBMISSION',
        message: 'Session completion is already being processed.',
      };
    }

    inFlightCompletions.add(lockKey);

    try {
      const nowMs = input.nowMs ?? Date.now();
      const nowIso = new Date(nowMs).toISOString();

      const booking = data.bookings.find((b) => b.id === input.bookingId);
      if (!booking) {
        return {
          ok: false,
          code: 'BOOKING_NOT_FOUND',
          message: 'Booking could not be found.',
        };
      }

      const offer = data.skillOffers.find((o) => o.id === booking.skillOfferId);
      if (!offer) {
        return {
          ok: false,
          code: 'OFFER_NOT_FOUND',
          message: 'Associated skill offer could not be found.',
        };
      }

      if (booking.mentorId !== input.mentorId || offer.mentorId !== input.mentorId) {
        return {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Only the mentor who owns this skill offer can complete the session.',
        };
      }

      if (booking.status !== 'booked') {
        return {
          ok: false,
          code: 'INVALID_STATUS',
          message:
            booking.status === 'completed'
              ? 'This session has already been marked completed.'
              : 'Cancelled sessions cannot be completed.',
        };
      }

      const slot = data.timeSlots.find((s) => s.id === booking.timeSlotId);
      if (!slot) {
        return {
          ok: false,
          code: 'SLOT_NOT_FOUND',
          message: 'Associated time slot could not be found.',
        };
      }

      const startMs = new Date(slot.startTime).getTime();
      if (Number.isNaN(startMs) || nowMs < startMs) {
        return {
          ok: false,
          code: 'SESSION_NOT_STARTED',
          message: 'A session cannot be completed before its scheduled start time.',
        };
      }

      if (
        transactionService.hasDuplicateTransaction(
          data.walletTransactions,
          input.mentorId,
          'mentor_earning',
          booking.id,
        )
      ) {
        return {
          ok: false,
          code: 'DUPLICATE_EARNING',
          message: 'Mentor earnings have already been credited for this booking.',
        };
      }

      const earnedAmount = booking.creditsReserved;
      const walletResult = walletService.creditMentorEarning(
        data.wallets,
        data.walletTransactions,
        {
          userId: input.mentorId,
          amount: earnedAmount,
          relatedBookingId: booking.id,
          description: `Mentor earning for completing "${offer.title}"`,
          timestampIso: nowIso,
        },
      );

      if (!walletResult.ok) {
        return {
          ok: false,
          code: 'WALLET_ERROR',
          message: walletResult.error,
        };
      }

      const updatedBooking: Booking = {
        ...booking,
        status: 'completed',
        completedAt: nowIso,
      };

      const updatedSlot: TimeSlot = {
        ...slot,
        status: 'completed',
      };

      const mentorNotif: Notification = {
        id: `not_earn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: input.mentorId,
        kind: 'credit',
        title: `Earned +${earnedAmount} cr`,
        message: `Completed "${offer.title}" · Credits added to your wallet.`,
        isRead: false,
        createdAt: nowIso,
      };

      const learnerNotif: Notification = {
        id: `not_comp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: booking.learnerId,
        kind: 'session',
        title: `Session completed: ${offer.title}`,
        message: 'You can now rate your mentoring experience from My Sessions.',
        isRead: false,
        createdAt: nowIso,
      };

      const nextData: SkillSwapDataStore = {
        ...data,
        bookings: data.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
        timeSlots: data.timeSlots.map((s) => (s.id === slot.id ? updatedSlot : s)),
        wallets: walletResult.nextWallets,
        walletTransactions: walletResult.nextTransactions,
        notifications: [mentorNotif, learnerNotif, ...data.notifications],
      };

      return {
        ok: true,
        booking: updatedBooking,
        transaction: walletResult.transaction,
        mentorWallet: walletResult.wallet,
        updatedSlot,
        nextData,
      };
    } finally {
      inFlightCompletions.delete(lockKey);
    }
  },
};
