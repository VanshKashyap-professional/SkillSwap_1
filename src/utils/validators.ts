import type {
  Booking,
  BookingStatus,
  NavigationRouteId,
  Notification,
  NotificationKind,
  PersistedAppState,
  Rating,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillOfferStatus,
  TimeSlot,
  TimeSlotStatus,
  User,
  Wallet,
} from '@/src/types';
import { STARTER_CREDITS } from '@/src/data/projectOwner';

const VALID_ROUTES: ReadonlySet<string> = new Set<NavigationRouteId>([
  'overview',
  'marketplace',
  'sessions',
  'wallet',
  'mentor-desk',
]);

export const VALID_SKILL_CATEGORIES: ReadonlySet<SkillCategory> = new Set<SkillCategory>([
  'Web Development',
  'Programming',
  'UI/UX & Design',
  'Data & Analytics',
  'Media & Creative',
  'Communication',
]);

const VALID_SKILL_LEVELS: ReadonlySet<SkillLevel> = new Set<SkillLevel>([
  'Beginner',
  'Intermediate',
  'Advanced',
]);

const VALID_OFFER_STATUSES: ReadonlySet<SkillOfferStatus> = new Set<SkillOfferStatus>([
  'active',
  'paused',
  'draft',
]);

const VALID_BOOKING_STATUSES: ReadonlySet<BookingStatus> = new Set<BookingStatus>([
  'booked',
  'completed',
  'cancelled',
]);

const VALID_SLOT_STATUSES: ReadonlySet<TimeSlotStatus> = new Set<TimeSlotStatus>([
  'available',
  'reserved',
  'completed',
  'unavailable',
]);

const VALID_NOTIFICATION_KINDS: ReadonlySet<NotificationKind> = new Set<NotificationKind>([
  'session',
  'credit',
  'mentor',
  'system',
]);

const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Strips non-printable ASCII control characters, trims surrounding whitespace,
 * and enforces a safe maximum character length for user-supplied text.
 */
export function sanitizeUserText(value: string, maxLength: number): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(CONTROL_CHAR_REGEX, '').trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return cleaned.slice(0, maxLength).trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidIsoTimestamp(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false;
  return !Number.isNaN(new Date(value).getTime());
}

export function isValidNavigationRoute(value: unknown): value is NavigationRouteId {
  return typeof value === 'string' && VALID_ROUTES.has(value);
}

export function isValidUser(value: unknown): value is User {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return false;
  if (!isNonEmptyString(value.rollNumber) || !isNonEmptyString(value.institution)) return false;
  if (typeof value.bio !== 'string' || typeof value.email !== 'string') return false;
  if (!Array.isArray(value.skillsTeaching) || !Array.isArray(value.skillsLearning)) return false;
  if (!isValidIsoTimestamp(value.joinedAt)) return false;
  return true;
}

export function isValidSkillOffer(value: unknown): value is SkillOffer {
  if (!isRecord(value)) return false;

  if (!isNonEmptyString(value.id)) return false;
  if (!isNonEmptyString(value.mentorId)) return false;
  if (!isNonEmptyString(value.mentorName)) return false;
  if (!isNonEmptyString(value.title)) return false;
  if (!isNonEmptyString(value.description)) return false;

  if (
    typeof value.category !== 'string' ||
    !VALID_SKILL_CATEGORIES.has(value.category as SkillCategory)
  ) {
    return false;
  }

  if (typeof value.level !== 'string' || !VALID_SKILL_LEVELS.has(value.level as SkillLevel)) {
    return false;
  }

  if (
    typeof value.status !== 'string' ||
    !VALID_OFFER_STATUSES.has(value.status as SkillOfferStatus)
  ) {
    return false;
  }

  if (value.durationMinutes !== 30 && value.durationMinutes !== 60) return false;

  if (
    typeof value.creditCost !== 'number' ||
    !Number.isInteger(value.creditCost) ||
    value.creditCost < 1 ||
    value.creditCost > 5
  ) {
    return false;
  }

  if (
    typeof value.averageRating !== 'number' ||
    !Number.isFinite(value.averageRating) ||
    value.averageRating < 0 ||
    value.averageRating > 5
  ) {
    return false;
  }

  if (
    typeof value.ratingCount !== 'number' ||
    !Number.isInteger(value.ratingCount) ||
    value.ratingCount < 0
  ) {
    return false;
  }

  if (!Array.isArray(value.outcomes)) return false;
  if (!isValidIsoTimestamp(value.createdAt)) return false;

  return true;
}

export function isValidTimeSlot(value: unknown): value is TimeSlot {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.skillOfferId)) return false;
  if (!isNonEmptyString(value.mentorId) || typeof value.location !== 'string') return false;
  if (!isValidIsoTimestamp(value.startTime) || !isValidIsoTimestamp(value.endTime)) return false;
  if (new Date(value.endTime).getTime() <= new Date(value.startTime).getTime()) return false;
  if (typeof value.status !== 'string' || !VALID_SLOT_STATUSES.has(value.status as TimeSlotStatus)) {
    return false;
  }
  return true;
}

export function isValidBooking(value: unknown): value is Booking {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.skillOfferId)) return false;
  if (!isNonEmptyString(value.timeSlotId) || !isNonEmptyString(value.learnerId)) return false;
  if (!isNonEmptyString(value.mentorId) || typeof value.notes !== 'string') return false;
  if (
    typeof value.creditsReserved !== 'number' ||
    !Number.isInteger(value.creditsReserved) ||
    value.creditsReserved < 1 ||
    value.creditsReserved > 5
  ) {
    return false;
  }
  if (
    typeof value.status !== 'string' ||
    !VALID_BOOKING_STATUSES.has(value.status as BookingStatus)
  ) {
    return false;
  }
  if (!isValidIsoTimestamp(value.createdAt)) return false;
  if (
    value.refundAmount !== undefined &&
    (typeof value.refundAmount !== 'number' ||
      !Number.isInteger(value.refundAmount) ||
      value.refundAmount < 0)
  ) {
    return false;
  }
  return true;
}

export function isValidRating(value: unknown): value is Rating {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.bookingId)) return false;
  if (!isNonEmptyString(value.skillOfferId) || !isNonEmptyString(value.reviewerId)) return false;
  if (!isNonEmptyString(value.revieweeId) || typeof value.comment !== 'string') return false;
  if (
    typeof value.score !== 'number' ||
    !Number.isInteger(value.score) ||
    value.score < 1 ||
    value.score > 5
  ) {
    return false;
  }
  if (!isValidIsoTimestamp(value.createdAt)) return false;
  return true;
}

export function isValidNotification(value: unknown): value is Notification {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.userId)) return false;
  if (
    typeof value.kind !== 'string' ||
    !VALID_NOTIFICATION_KINDS.has(value.kind as NotificationKind)
  ) {
    return false;
  }
  if (!isNonEmptyString(value.title) || typeof value.message !== 'string') return false;
  if (typeof value.isRead !== 'boolean') return false;
  if (!isValidIsoTimestamp(value.createdAt)) return false;
  return true;
}

export function isValidWallet(value: unknown): value is Wallet {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.userId)) return false;
  if (
    typeof value.availableCredits !== 'number' ||
    !Number.isInteger(value.availableCredits) ||
    value.availableCredits < 0
  ) {
    return false;
  }
  if (
    typeof value.lifetimeEarned !== 'number' ||
    !Number.isInteger(value.lifetimeEarned) ||
    value.lifetimeEarned < 0
  ) {
    return false;
  }
  if (
    typeof value.lifetimeSpent !== 'number' ||
    !Number.isInteger(value.lifetimeSpent) ||
    value.lifetimeSpent < 0
  ) {
    return false;
  }
  return true;
}

export function validateSkillOffers(offers: ReadonlyArray<unknown>): SkillOffer[] {
  const seenIds = new Set<string>();
  const valid: SkillOffer[] = [];

  for (const candidate of offers) {
    if (isValidSkillOffer(candidate) && !seenIds.has(candidate.id)) {
      seenIds.add(candidate.id);
      valid.push(candidate);
    }
  }

  return valid;
}

export function isValidPersistedState(
  value: unknown,
  expectedSchemaVersion: number,
): value is PersistedAppState {
  if (!isRecord(value)) return false;

  if (value.schemaVersion !== expectedSchemaVersion) return false;
  if (!isValidIsoTimestamp(value.seededAt) || !isValidIsoTimestamp(value.lastUpdatedAt)) {
    return false;
  }
  if (!isNonEmptyString(value.activeUserId)) return false;
  if (!isValidNavigationRoute(value.activeRoute)) return false;

  const data = value.data;
  if (!isRecord(data)) return false;

  const requiredArrays = [
    'users',
    'skillOffers',
    'timeSlots',
    'bookings',
    'wallets',
    'walletTransactions',
    'ratings',
    'notifications',
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) {
      return false;
    }
  }

  const users = data.users as unknown[];
  if (users.length === 0 || !users.every((u) => isValidUser(u))) return false;

  const activeUserExists = users.some(
    (entry) => isRecord(entry) && entry.id === value.activeUserId,
  );
  if (!activeUserExists) return false;

  const skillOffers = data.skillOffers as unknown[];
  if (skillOffers.length === 0 || !skillOffers.every((offer) => isValidSkillOffer(offer))) {
    return false;
  }

  const timeSlots = data.timeSlots as unknown[];
  if (!timeSlots.every((slot) => isValidTimeSlot(slot))) return false;

  const bookings = data.bookings as unknown[];
  if (!bookings.every((booking) => isValidBooking(booking))) return false;

  const ratings = data.ratings as unknown[];
  if (!ratings.every((rating) => isValidRating(rating))) return false;

  const notifications = data.notifications as unknown[];
  if (!notifications.every((n) => isValidNotification(n))) return false;

  const wallets = data.wallets as unknown[];
  if (wallets.length === 0 || !wallets.every((w) => isValidWallet(w))) return false;

  const validTxTypes = new Set(['booking_deduction', 'cancellation_refund', 'mentor_earning']);
  const transactions = data.walletTransactions as unknown[];
  const ledgerDeltaByUserId = new Map<string, number>();
  for (const tx of transactions) {
    if (!isRecord(tx)) return false;
    if (
      !isNonEmptyString(tx.id) ||
      !isNonEmptyString(tx.userId) ||
      !isNonEmptyString(tx.relatedBookingId) ||
      typeof tx.description !== 'string'
    ) {
      return false;
    }
    if (typeof tx.type !== 'string' || !validTxTypes.has(tx.type)) return false;
    if (typeof tx.amount !== 'number' || !Number.isInteger(tx.amount) || tx.amount === 0) {
      return false;
    }
    if (
      typeof tx.balanceAfter !== 'number' ||
      !Number.isInteger(tx.balanceAfter) ||
      tx.balanceAfter < 0
    ) {
      return false;
    }
    if (!isValidIsoTimestamp(tx.createdAt)) return false;
    ledgerDeltaByUserId.set(tx.userId, (ledgerDeltaByUserId.get(tx.userId) ?? 0) + tx.amount);
  }

  for (const wallet of wallets as Wallet[]) {
    const expectedBalance = STARTER_CREDITS + (ledgerDeltaByUserId.get(wallet.userId) ?? 0);
    if (wallet.availableCredits !== expectedBalance) {
      return false;
    }
  }

  return true;
}
