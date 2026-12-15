import type {
  Booking,
  Notification,
  SkillSwapDataStore,
  TimeSlot,
  Wallet,
  WalletTransaction,
} from '@/src/types';
import {
  validateBookingRequest,
  type BookingRequestInput,
  type BookingValidationCode,
} from '@/src/utils/bookingValidation';
import { sanitizeUserText } from '@/src/utils/validators';
import { walletService } from './walletService';

export interface BookingExecutionSuccess {
  ok: true;
  booking: Booking;
  transaction: WalletTransaction;
  wallet: Wallet;
  updatedSlot: TimeSlot;
  nextData: SkillSwapDataStore;
}

export interface BookingExecutionFailure {
  ok: false;
  code: BookingValidationCode | 'WALLET_ERROR';
  message: string;
}

export type BookingExecutionResult = BookingExecutionSuccess | BookingExecutionFailure;

let bookingSequenceCounter = 0;

// In-flight submission lock preventing duplicate bookings from rapid repeated clicks.
const inFlightBookingKeys = new Set<string>();

function generateBookingId(): string {
  bookingSequenceCounter += 1;
  const rand = Math.random().toString(36).slice(2, 6);
  return `bk_${Date.now()}_${bookingSequenceCounter}_${rand}`;
}

function generateNotificationId(): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `not_${Date.now()}_${rand}`;
}

export const bookingService = {
  /**
   * Validates and executes the full 12-step booking workflow atomically against a store snapshot.
   * Returns a new immutable SkillSwapDataStore only if every validation & wallet check passes.
   */
  createBooking(
    data: SkillSwapDataStore,
    input: BookingRequestInput,
  ): BookingExecutionResult {
    const lockKey = `${input.learnerId}:${input.timeSlotId}`;
    if (inFlightBookingKeys.has(lockKey)) {
      return {
        ok: false,
        code: 'DUPLICATE_SUBMISSION',
        message: 'A booking request for this slot is already being processed.',
      };
    }

    inFlightBookingKeys.add(lockKey);

    try {
      // Steps 1–7: Validate offer, slot, self-booking, credits, active limit, overlap, availability
      const validation = validateBookingRequest(data, input);
      if (!validation.valid) {
        return {
          ok: false,
          code: validation.code,
          message: validation.message,
        };
      }

      const { offer, slot } = validation;
      const nowIso = new Date(input.nowMs ?? Date.now()).toISOString();

      // Step 8: Generate unique booking ID
      const bookingId = generateBookingId();

      // Step 9: Create booking object
      const booking: Booking = {
        id: bookingId,
        skillOfferId: offer.id,
        timeSlotId: slot.id,
        learnerId: input.learnerId,
        mentorId: offer.mentorId,
        creditsReserved: offer.creditCost,
        status: 'booked',
        notes:
          sanitizeUserText(input.notes ?? '', 200) ||
          `Booked ${offer.title} (${offer.durationMinutes} min) with ${offer.mentorName}.`,
        createdAt: nowIso,
      };

      // Steps 10–11: Atomically deduct credits and record corresponding ledger entry
      const walletResult = walletService.deductCreditsForBooking(
        data.wallets,
        data.walletTransactions,
        {
          userId: input.learnerId,
          amount: offer.creditCost,
          relatedBookingId: bookingId,
          description: `Booked "${offer.title}" with ${offer.mentorName}`,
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

      // Step 12: Reserve the time slot so it can no longer be booked
      const updatedSlot: TimeSlot = {
        ...slot,
        status: 'reserved',
      };
      const nextTimeSlots = data.timeSlots.map((s) =>
        s.id === slot.id ? updatedSlot : s,
      );

      // Add learner confirmation notification
      const learnerNotification: Notification = {
        id: generateNotificationId(),
        userId: input.learnerId,
        kind: 'session',
        title: `Booked ${offer.title}`,
        message: `${offer.creditCost} cr deducted · Session with ${offer.mentorName} at ${slot.location}.`,
        isRead: false,
        createdAt: nowIso,
      };

      const nextData: SkillSwapDataStore = {
        ...data,
        bookings: [booking, ...data.bookings],
        timeSlots: nextTimeSlots,
        wallets: walletResult.nextWallets,
        walletTransactions: walletResult.nextTransactions,
        notifications: [learnerNotification, ...data.notifications],
      };

      return {
        ok: true,
        booking,
        transaction: walletResult.transaction,
        wallet: walletResult.wallet,
        updatedSlot,
        nextData,
      };
    } finally {
      inFlightBookingKeys.delete(lockKey);
    }
  },
};
