import type {
  Booking,
  SkillOffer,
  SkillSwapDataStore,
  TimeSlot,
  Wallet,
} from '@/src/types';
import { isValidSkillOffer } from './validators';

export const MAX_ACTIVE_BOOKINGS_PER_LEARNER = 3;

export type BookingValidationCode =
  | 'INVALID_OFFER'
  | 'OFFER_INACTIVE'
  | 'INVALID_CREDIT_COST'
  | 'INVALID_DURATION'
  | 'INVALID_SLOT'
  | 'SLOT_MISMATCH'
  | 'SLOT_PAST'
  | 'SLOT_UNAVAILABLE'
  | 'SELF_BOOKING_NOT_ALLOWED'
  | 'WALLET_NOT_FOUND'
  | 'INSUFFICIENT_CREDITS'
  | 'ACTIVE_BOOKING_LIMIT_REACHED'
  | 'SESSION_OVERLAP'
  | 'DUPLICATE_SUBMISSION';

export interface BookingValidationFailure {
  valid: false;
  code: BookingValidationCode;
  message: string;
}

export interface BookingValidationSuccess {
  valid: true;
  offer: SkillOffer;
  slot: TimeSlot;
  wallet: Wallet;
  remainingBalance: number;
}

export type BookingValidationResult = BookingValidationFailure | BookingValidationSuccess;

export interface BookingRequestInput {
  learnerId: string;
  skillOfferId: string;
  timeSlotId: string;
  notes?: string;
  nowMs?: number;
}

/**
 * Checks whether two half-open time intervals [startA, endA) and [startB, endB) overlap.
 * Adjacent sessions touching at an exact boundary (e.g., 10:00–11:00 and 11:00–12:00) do NOT overlap.
 */
export function doTimeIntervalsOverlap(
  startAIso: string,
  endAIso: string,
  startBIso: string,
  endBIso: string,
): boolean {
  const startA = new Date(startAIso).getTime();
  const endA = new Date(endAIso).getTime();
  const startB = new Date(startBIso).getTime();
  const endB = new Date(endBIso).getTime();

  if (
    Number.isNaN(startA) ||
    Number.isNaN(endA) ||
    Number.isNaN(startB) ||
    Number.isNaN(endB)
  ) {
    return false;
  }

  return startA < endB && startB < endA;
}

export function isActiveBookingStatus(status: Booking['status']): boolean {
  return status === 'booked';
}

export function countLearnerActiveBookings(
  bookings: ReadonlyArray<Booking>,
  learnerId: string,
): number {
  return bookings.filter(
    (b) => b.learnerId === learnerId && isActiveBookingStatus(b.status),
  ).length;
}

export function findOverlappingBooking(
  candidateSlot: TimeSlot,
  learnerId: string,
  bookings: ReadonlyArray<Booking>,
  timeSlots: ReadonlyArray<TimeSlot>,
): Booking | undefined {
  const slotById = new Map<string, TimeSlot>(timeSlots.map((s) => [s.id, s]));

  return bookings.find((booking) => {
    if (!isActiveBookingStatus(booking.status)) return false;
    if (booking.learnerId !== learnerId && booking.mentorId !== learnerId) return false;

    const existingSlot = slotById.get(booking.timeSlotId);
    if (!existingSlot) return false;

    return doTimeIntervalsOverlap(
      candidateSlot.startTime,
      candidateSlot.endTime,
      existingSlot.startTime,
      existingSlot.endTime,
    );
  });
}

export function validateBookingRequest(
  data: SkillSwapDataStore,
  input: BookingRequestInput,
): BookingValidationResult {
  const nowMs = input.nowMs ?? Date.now();

  // 1. Validate offer existence and integrity
  const offer = data.skillOffers.find((o) => o.id === input.skillOfferId);
  if (!offer || !isValidSkillOffer(offer)) {
    return {
      valid: false,
      code: 'INVALID_OFFER',
      message: 'This skill offer is invalid or no longer available.',
    };
  }

  if (offer.status !== 'active') {
    return {
      valid: false,
      code: 'OFFER_INACTIVE',
      message: 'This skill offer is currently not accepting bookings.',
    };
  }

  if (offer.creditCost < 1 || offer.creditCost > 5) {
    return {
      valid: false,
      code: 'INVALID_CREDIT_COST',
      message: 'Skill offer credit cost must be between 1 and 5 credits.',
    };
  }

  if (offer.durationMinutes !== 30 && offer.durationMinutes !== 60) {
    return {
      valid: false,
      code: 'INVALID_DURATION',
      message: 'Session duration must be 30 or 60 minutes.',
    };
  }

  // 2. Validate selected slot existence, timestamps, and offer ownership
  const slot = data.timeSlots.find((s) => s.id === input.timeSlotId);
  if (!slot) {
    return {
      valid: false,
      code: 'INVALID_SLOT',
      message: 'The selected time slot could not be found.',
    };
  }

  if (slot.skillOfferId !== offer.id) {
    return {
      valid: false,
      code: 'SLOT_MISMATCH',
      message: 'The selected time slot does not belong to this skill offer.',
    };
  }

  const slotStartMs = new Date(slot.startTime).getTime();
  const slotEndMs = new Date(slot.endTime).getTime();
  if (Number.isNaN(slotStartMs) || Number.isNaN(slotEndMs) || slotEndMs <= slotStartMs) {
    return {
      valid: false,
      code: 'INVALID_SLOT',
      message: 'The selected time slot has an invalid schedule window.',
    };
  }

  const slotDurationMinutes = Math.round((slotEndMs - slotStartMs) / 60000);
  if (slotDurationMinutes !== 30 && slotDurationMinutes !== 60) {
    return {
      valid: false,
      code: 'INVALID_DURATION',
      message: 'Time slot duration must be 30 or 60 minutes.',
    };
  }

  // 3. Prevent self-booking
  if (offer.mentorId === input.learnerId || slot.mentorId === input.learnerId) {
    return {
      valid: false,
      code: 'SELF_BOOKING_NOT_ALLOWED',
      message: 'You cannot book a session for your own skill offer.',
    };
  }

  // 4. Reject past slots
  if (slotStartMs <= nowMs) {
    return {
      valid: false,
      code: 'SLOT_PAST',
      message: 'Past time slots cannot be booked. Please choose an upcoming slot.',
    };
  }

  // 5. Check slot availability & one-learner-per-slot invariant
  const alreadyBookedForSlot = data.bookings.some(
    (b) => b.timeSlotId === slot.id && b.status !== 'cancelled',
  );
  if (slot.status !== 'available' || alreadyBookedForSlot) {
    return {
      valid: false,
      code: 'SLOT_UNAVAILABLE',
      message: 'This time slot has already been reserved and is no longer available.',
    };
  }

  // 6. Check wallet existence and sufficient credits (never allow negative balances)
  const wallet = data.wallets.find((w) => w.userId === input.learnerId);
  if (!wallet) {
    return {
      valid: false,
      code: 'WALLET_NOT_FOUND',
      message: 'Active member wallet could not be located.',
    };
  }

  const remainingBalance = wallet.availableCredits - offer.creditCost;
  if (wallet.availableCredits < offer.creditCost || remainingBalance < 0) {
    return {
      valid: false,
      code: 'INSUFFICIENT_CREDITS',
      message: `Insufficient credits. This session requires ${offer.creditCost} cr, but your available balance is ${wallet.availableCredits} cr.`,
    };
  }

  // 7. Enforce maximum 3 active bookings per learner
  const activeCount = countLearnerActiveBookings(data.bookings, input.learnerId);
  if (activeCount >= MAX_ACTIVE_BOOKINGS_PER_LEARNER) {
    return {
      valid: false,
      code: 'ACTIVE_BOOKING_LIMIT_REACHED',
      message: `You have reached the maximum limit of ${MAX_ACTIVE_BOOKINGS_PER_LEARNER} active bookings.`,
    };
  }

  // 8. Prevent overlapping sessions (exact boundary adjacency allowed)
  const overlapping = findOverlappingBooking(
    slot,
    input.learnerId,
    data.bookings,
    data.timeSlots,
  );
  if (overlapping) {
    return {
      valid: false,
      code: 'SESSION_OVERLAP',
      message:
        'This time slot overlaps with one of your existing scheduled sessions. Choose a non-overlapping window.',
    };
  }

  return {
    valid: true,
    offer,
    slot,
    wallet,
    remainingBalance,
  };
}
