import type {
  Booking,
  Notification,
  SkillSwapDataStore,
  TimeSlot,
  Wallet,
  WalletTransaction,
} from '@/src/types';
import { transactionService } from './transactionService';
import { walletService } from './walletService';

export const FULL_REFUND_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface RefundCalculation {
  creditsPaid: number;
  refundAmount: number;
  refundPercent: 100 | 50;
  msUntilStart: number;
  qualifiesForFullRefund: boolean;
}

export interface CancelBookingInput {
  bookingId: string;
  learnerId: string;
  nowMs?: number;
}

export type CancellationErrorCode =
  | 'BOOKING_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'INVALID_STATUS'
  | 'SLOT_NOT_FOUND'
  | 'DUPLICATE_REFUND'
  | 'DUPLICATE_SUBMISSION'
  | 'WALLET_ERROR';

export interface CancelBookingSuccess {
  ok: true;
  booking: Booking;
  refund: RefundCalculation;
  transaction: WalletTransaction | null;
  wallet: Wallet;
  releasedSlot: TimeSlot;
  nextData: SkillSwapDataStore;
}

export interface CancelBookingFailure {
  ok: false;
  code: CancellationErrorCode;
  message: string;
}

export type CancelBookingResult = CancelBookingSuccess | CancelBookingFailure;

const inFlightCancellations = new Set<string>();

/**
 * Refund policy:
 * - >= 2 hours before session start: 100% refund
 * - < 2 hours before session start: 50% refund, rounded down (Math.floor)
 */
export function calculateCancellationRefund(
  creditsPaid: number,
  slotStartTimeIso: string,
  nowMs: number = Date.now(),
): RefundCalculation {
  const safeCredits = Math.max(0, Math.floor(creditsPaid));
  const startMs = new Date(slotStartTimeIso).getTime();
  const msUntilStart = Number.isNaN(startMs) ? -1 : startMs - nowMs;
  const qualifiesForFullRefund = msUntilStart >= FULL_REFUND_WINDOW_MS;

  const refundAmount = qualifiesForFullRefund
    ? safeCredits
    : Math.floor(safeCredits * 0.5);

  return {
    creditsPaid: safeCredits,
    refundAmount,
    refundPercent: qualifiesForFullRefund ? 100 : 50,
    msUntilStart,
    qualifiesForFullRefund,
  };
}

export function canLearnerCancelBooking(
  booking: Booking,
  memberId: string,
): boolean {
  return (
    booking.status === 'booked' &&
    booking.learnerId === memberId &&
    booking.mentorId !== memberId
  );
}

export const cancellationService = {
  previewRefund(
    data: SkillSwapDataStore,
    bookingId: string,
    nowMs: number = Date.now(),
  ): RefundCalculation | null {
    const booking = data.bookings.find((b) => b.id === bookingId);
    if (!booking) return null;
    const slot = data.timeSlots.find((s) => s.id === booking.timeSlotId);
    if (!slot) return null;
    return calculateCancellationRefund(booking.creditsReserved, slot.startTime, nowMs);
  },

  cancelBooking(
    data: SkillSwapDataStore,
    input: CancelBookingInput,
  ): CancelBookingResult {
    const lockKey = `cancel:${input.bookingId}`;
    if (inFlightCancellations.has(lockKey)) {
      return {
        ok: false,
        code: 'DUPLICATE_SUBMISSION',
        message: 'Cancellation for this booking is already in progress.',
      };
    }

    inFlightCancellations.add(lockKey);

    try {
      const nowMs = input.nowMs ?? Date.now();
      const nowIso = new Date(nowMs).toISOString();

      const booking = data.bookings.find((b) => b.id === input.bookingId);
      if (!booking) {
        return {
          ok: false,
          code: 'BOOKING_NOT_FOUND',
          message: 'Booking record could not be found.',
        };
      }

      if (booking.learnerId !== input.learnerId || booking.mentorId === input.learnerId) {
        return {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Only the learner who booked this session can cancel it.',
        };
      }

      if (booking.status !== 'booked') {
        return {
          ok: false,
          code: 'INVALID_STATUS',
          message:
            booking.status === 'cancelled'
              ? 'This booking has already been cancelled.'
              : 'Completed sessions cannot be cancelled.',
        };
      }

      const slot = data.timeSlots.find((s) => s.id === booking.timeSlotId);
      if (!slot) {
        return {
          ok: false,
          code: 'SLOT_NOT_FOUND',
          message: 'Associated session time slot could not be found.',
        };
      }

      if (
        transactionService.hasDuplicateTransaction(
          data.walletTransactions,
          input.learnerId,
          'cancellation_refund',
          booking.id,
        )
      ) {
        return {
          ok: false,
          code: 'DUPLICATE_REFUND',
          message: 'A cancellation refund has already been processed for this booking.',
        };
      }

      const learnerWallet = data.wallets.find((w) => w.userId === input.learnerId);
      if (!learnerWallet) {
        return {
          ok: false,
          code: 'WALLET_ERROR',
          message: 'Learner wallet could not be located.',
        };
      }

      const offer = data.skillOffers.find((o) => o.id === booking.skillOfferId);
      const refund = calculateCancellationRefund(
        booking.creditsReserved,
        slot.startTime,
        nowMs,
      );

      let nextWallets = data.wallets;
      let nextTransactions = data.walletTransactions;
      let updatedWallet = learnerWallet;
      let refundTransaction: WalletTransaction | null = null;

      // Only credit wallet and create a ledger entry when refundAmount > 0
      if (refund.refundAmount > 0) {
        const walletResult = walletService.creditCancellationRefund(
          data.wallets,
          data.walletTransactions,
          {
            userId: input.learnerId,
            amount: refund.refundAmount,
            relatedBookingId: booking.id,
            description: `Cancellation refund (${refund.refundPercent}%) for "${offer?.title ?? 'Peer Session'}"`,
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

        nextWallets = walletResult.nextWallets;
        nextTransactions = walletResult.nextTransactions;
        updatedWallet = walletResult.wallet;
        refundTransaction = walletResult.transaction;
      }

      const updatedBooking: Booking = {
        ...booking,
        status: 'cancelled',
        cancelledAt: nowIso,
        refundAmount: refund.refundAmount,
      };

      const releasedSlot: TimeSlot = {
        ...slot,
        status: 'available',
      };

      const learnerNotification: Notification = {
        id: `not_cancel_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: input.learnerId,
        kind: 'credit',
        title: `Cancelled ${offer?.title ?? 'Session'}`,
        message:
          refund.refundAmount > 0
            ? `${refund.refundAmount} cr refunded (${refund.refundPercent}% policy) · Slot released.`
            : 'Session cancelled under 2 hours before start · 0 cr refund applied.',
        isRead: false,
        createdAt: nowIso,
      };

      const nextData: SkillSwapDataStore = {
        ...data,
        bookings: data.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
        timeSlots: data.timeSlots.map((s) => (s.id === slot.id ? releasedSlot : s)),
        wallets: nextWallets,
        walletTransactions: nextTransactions,
        notifications: [learnerNotification, ...data.notifications],
      };

      return {
        ok: true,
        booking: updatedBooking,
        refund,
        transaction: refundTransaction,
        wallet: updatedWallet,
        releasedSlot,
        nextData,
      };
    } finally {
      inFlightCancellations.delete(lockKey);
    }
  },
};
