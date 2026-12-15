import type {
  Booking,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapDataStore,
  TimeSlot,
  User,
} from '@/src/types';
import { validateSkillOffers } from '@/src/utils/validators';

export type MarketplaceCategoryFilter = 'All' | SkillCategory;
export type MarketplaceLevelFilter = 'All' | SkillLevel;
export type MarketplaceSortOption = 'default' | 'credit-asc' | 'rating-desc' | 'newest';

export interface MarketplaceFilterCriteria {
  searchQuery: string;
  category: MarketplaceCategoryFilter;
  level: MarketplaceLevelFilter;
  sortBy: MarketplaceSortOption;
}

export interface MarketplaceOfferItem {
  offer: SkillOffer;
  mentor: User | undefined;
  mentorName: string;
  availableSlots: TimeSlot[];
  availableSlotCount: number;
  totalSlotCount: number;
  isFullyBooked: boolean;
  isOwnOffer: boolean;
  canBook: boolean;
}

export const MARKETPLACE_CATEGORIES: ReadonlyArray<MarketplaceCategoryFilter> = [
  'All',
  'Web Development',
  'Programming',
  'UI/UX & Design',
  'Data & Analytics',
  'Media & Creative',
  'Communication',
];

export const MARKETPLACE_LEVELS: ReadonlyArray<MarketplaceLevelFilter> = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const MARKETPLACE_SORT_OPTIONS: ReadonlyArray<{
  value: MarketplaceSortOption;
  label: string;
}> = [
  { value: 'default', label: 'Recommended' },
  { value: 'credit-asc', label: 'Lowest credit cost' },
  { value: 'rating-desc', label: 'Highest rating' },
  { value: 'newest', label: 'Recently added' },
];

/**
 * Computes currently open time slots for an offer, factoring in both slot status
 * and non-cancelled bookings so availability always stays accurate and never drops below 0.
 */
export function computeAvailableSlotsForOffer(
  offerId: string,
  timeSlots: ReadonlyArray<TimeSlot>,
  bookings: ReadonlyArray<Booking>,
  nowMs: number = Date.now(),
): TimeSlot[] {
  const bookedSlotIds = new Set<string>(
    bookings
      .filter((b) => b.skillOfferId === offerId && b.status !== 'cancelled')
      .map((b) => b.timeSlotId),
  );

  return timeSlots
    .filter((slot) => {
      if (slot.skillOfferId !== offerId) return false;
      if (slot.status !== 'available') return false;
      if (bookedSlotIds.has(slot.id)) return false;
      const startMs = new Date(slot.startTime).getTime();
      if (Number.isNaN(startMs) || startMs <= nowMs) return false;
      return true;
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

/**
 * Validates and enriches all active marketplace offers for the current active member.
 */
export function buildMarketplaceCatalog(
  data: SkillSwapDataStore,
  activeUserId: string,
): MarketplaceOfferItem[] {
  const userById = new Map<string, User>(data.users.map((u) => [u.id, u]));
  const validOffers = validateSkillOffers(data.skillOffers);

  return validOffers
    .filter((offer) => offer.status === 'active')
    .map((offer) => {
      const mentor = userById.get(offer.mentorId);
      const mentorName = mentor?.name ?? offer.mentorName;
      const offerSlots = data.timeSlots.filter((s) => s.skillOfferId === offer.id);
      const availableSlots = computeAvailableSlotsForOffer(
        offer.id,
        data.timeSlots,
        data.bookings,
      );
      const availableSlotCount = Math.max(0, availableSlots.length);
      const isFullyBooked = availableSlotCount === 0;
      const isOwnOffer = offer.mentorId === activeUserId;

      return {
        offer,
        mentor,
        mentorName,
        availableSlots,
        availableSlotCount,
        totalSlotCount: Math.max(availableSlotCount, offerSlots.length),
        isFullyBooked,
        isOwnOffer,
        canBook: !isOwnOffer && !isFullyBooked,
      };
    });
}

/**
 * Applies combined case-insensitive title/mentor search, category filter,
 * level filter, and deterministic sorting.
 */
export function filterAndSortMarketplaceItems(
  items: ReadonlyArray<MarketplaceOfferItem>,
  criteria: MarketplaceFilterCriteria,
): MarketplaceOfferItem[] {
  const normalizedQuery = criteria.searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (criteria.category !== 'All' && item.offer.category !== criteria.category) {
      return false;
    }

    if (criteria.level !== 'All' && item.offer.level !== criteria.level) {
      return false;
    }

    if (normalizedQuery.length > 0) {
      const matchesTitle = item.offer.title.toLowerCase().includes(normalizedQuery);
      const matchesMentor = item.mentorName.toLowerCase().includes(normalizedQuery);
      if (!matchesTitle && !matchesMentor) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];

  switch (criteria.sortBy) {
    case 'credit-asc':
      sorted.sort((a, b) => {
        if (a.offer.creditCost !== b.offer.creditCost) {
          return a.offer.creditCost - b.offer.creditCost;
        }
        if (b.offer.averageRating !== a.offer.averageRating) {
          return b.offer.averageRating - a.offer.averageRating;
        }
        return a.offer.title.localeCompare(b.offer.title);
      });
      break;

    case 'rating-desc':
      sorted.sort((a, b) => {
        if (b.offer.averageRating !== a.offer.averageRating) {
          return b.offer.averageRating - a.offer.averageRating;
        }
        if (b.offer.ratingCount !== a.offer.ratingCount) {
          return b.offer.ratingCount - a.offer.ratingCount;
        }
        return a.offer.creditCost - b.offer.creditCost;
      });
      break;

    case 'newest':
      sorted.sort(
        (a, b) =>
          new Date(b.offer.createdAt).getTime() - new Date(a.offer.createdAt).getTime(),
      );
      break;

    case 'default':
    default:
      sorted.sort((a, b) => {
        if (a.isFullyBooked !== b.isFullyBooked) {
          return a.isFullyBooked ? 1 : -1;
        }
        if (b.offer.averageRating !== a.offer.averageRating) {
          return b.offer.averageRating - a.offer.averageRating;
        }
        return (
          new Date(b.offer.createdAt).getTime() - new Date(a.offer.createdAt).getTime()
        );
      });
      break;
  }

  return sorted;
}
