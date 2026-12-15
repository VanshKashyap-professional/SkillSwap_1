import type { Booking, Rating, SkillOffer, SkillSwapDataStore } from '@/src/types';
import { sanitizeUserText } from '@/src/utils/validators';

export interface SubmitRatingInput {
  bookingId: string;
  reviewerId: string;
  score: number;
  comment?: string;
  nowMs?: number;
}

export type RatingErrorCode =
  | 'BOOKING_NOT_FOUND'
  | 'OFFER_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'BOOKING_NOT_COMPLETED'
  | 'INVALID_SCORE'
  | 'DUPLICATE_RATING'
  | 'DUPLICATE_SUBMISSION';

export interface SubmitRatingSuccess {
  ok: true;
  rating: Rating;
  updatedOffer: SkillOffer;
  nextData: SkillSwapDataStore;
}

export interface SubmitRatingFailure {
  ok: false;
  code: RatingErrorCode;
  message: string;
}

export type SubmitRatingResult = SubmitRatingSuccess | SubmitRatingFailure;

let ratingSeq = 0;
const inFlightRatings = new Set<string>();

export function canLearnerRateBooking(
  booking: Booking,
  memberId: string,
  hasExistingRating: boolean,
): boolean {
  return (
    booking.status === 'completed' &&
    booking.learnerId === memberId &&
    booking.mentorId !== memberId &&
    !hasExistingRating
  );
}

export const ratingService = {
  hasRatingForBooking(ratings: ReadonlyArray<Rating>, bookingId: string): boolean {
    return ratings.some((r) => r.bookingId === bookingId);
  },

  submitRating(
    data: SkillSwapDataStore,
    input: SubmitRatingInput,
  ): SubmitRatingResult {
    const lockKey = `rate:${input.bookingId}`;
    if (inFlightRatings.has(lockKey)) {
      return {
        ok: false,
        code: 'DUPLICATE_SUBMISSION',
        message: 'Rating submission for this booking is already in progress.',
      };
    }

    inFlightRatings.add(lockKey);

    try {
      const nowIso = new Date(input.nowMs ?? Date.now()).toISOString();

      const booking = data.bookings.find((b) => b.id === input.bookingId);
      if (!booking) {
        return {
          ok: false,
          code: 'BOOKING_NOT_FOUND',
          message: 'Booking could not be found.',
        };
      }

      if (booking.learnerId !== input.reviewerId || booking.mentorId === input.reviewerId) {
        return {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Only the learner who attended this session can submit a rating.',
        };
      }

      if (booking.status !== 'completed') {
        return {
          ok: false,
          code: 'BOOKING_NOT_COMPLETED',
          message: 'You can only rate sessions that have reached Completed status.',
        };
      }

      if (!Number.isInteger(input.score) || input.score < 1 || input.score > 5) {
        return {
          ok: false,
          code: 'INVALID_SCORE',
          message: 'Rating must be a whole number between 1 and 5.',
        };
      }

      if (this.hasRatingForBooking(data.ratings, booking.id)) {
        return {
          ok: false,
          code: 'DUPLICATE_RATING',
          message: 'This completed session has already been rated.',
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

      ratingSeq += 1;
      const rating: Rating = {
        id: `rat_${Date.now()}_${ratingSeq}_${Math.random().toString(36).slice(2, 5)}`,
        bookingId: booking.id,
        skillOfferId: offer.id,
        reviewerId: input.reviewerId,
        revieweeId: booking.mentorId,
        score: input.score as 1 | 2 | 3 | 4 | 5,
        comment: sanitizeUserText(input.comment ?? '', 280),
        createdAt: nowIso,
      };

      const previousSum = offer.averageRating * offer.ratingCount;
      const nextCount = offer.ratingCount + 1;
      const nextAverage = Math.round(((previousSum + input.score) / nextCount) * 100) / 100;

      const updatedOffer: SkillOffer = {
        ...offer,
        averageRating: nextAverage,
        ratingCount: nextCount,
      };

      const nextData: SkillSwapDataStore = {
        ...data,
        ratings: [rating, ...data.ratings],
        skillOffers: data.skillOffers.map((o) => (o.id === offer.id ? updatedOffer : o)),
      };

      return {
        ok: true,
        rating,
        updatedOffer,
        nextData,
      };
    } finally {
      inFlightRatings.delete(lockKey);
    }
  },
};
