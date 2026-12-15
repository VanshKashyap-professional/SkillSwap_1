import type {
  SkillCategory,
  SkillDurationMinutes,
  SkillLevel,
  SkillOffer,
  SkillSwapDataStore,
  TimeSlot,
} from '@/src/types';
import {
  isValidSkillOffer,
  sanitizeUserText,
  VALID_SKILL_CATEGORIES,
} from '@/src/utils/validators';

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface OfferSlotDraft {
  startTime: string;
  location: string;
}

export interface CreateSkillOfferInput {
  mentorId: string;
  title: string;
  category: SkillCategory;
  description: string;
  level: SkillLevel;
  durationMinutes: SkillDurationMinutes;
  creditCost: number;
  format?: SkillOffer['format'];
  outcomes?: string[];
  slots: OfferSlotDraft[];
  nowMs?: number;
}

export type OfferCreationErrorCode =
  | 'MENTOR_NOT_FOUND'
  | 'EMPTY_TITLE'
  | 'EMPTY_DESCRIPTION'
  | 'INVALID_CATEGORY'
  | 'INVALID_LEVEL'
  | 'INVALID_DURATION'
  | 'INVALID_CREDIT_COST'
  | 'NO_SLOTS'
  | 'INVALID_SLOT_TIME'
  | 'SLOT_IN_PAST'
  | 'SLOT_BEYOND_SEVEN_DAYS'
  | 'DUPLICATE_SLOT'
  | 'DUPLICATE_SUBMISSION'
  | 'INVALID_OFFER';

export interface CreateSkillOfferSuccess {
  ok: true;
  offer: SkillOffer;
  slots: TimeSlot[];
  nextData: SkillSwapDataStore;
}

export interface CreateSkillOfferFailure {
  ok: false;
  code: OfferCreationErrorCode;
  message: string;
}

export type CreateSkillOfferResult = CreateSkillOfferSuccess | CreateSkillOfferFailure;

const VALID_LEVELS: ReadonlySet<string> = new Set<SkillLevel>([
  'Beginner',
  'Intermediate',
  'Advanced',
]);

let offerSeq = 0;
const inFlightOfferCreations = new Set<string>();

export const offerService = {
  createSkillOffer(
    data: SkillSwapDataStore,
    input: CreateSkillOfferInput,
  ): CreateSkillOfferResult {
    const lockKey = `offer:${input.mentorId}`;
    if (inFlightOfferCreations.has(lockKey)) {
      return {
        ok: false,
        code: 'DUPLICATE_SUBMISSION',
        message: 'Skill offer publication is already in progress.',
      };
    }

    inFlightOfferCreations.add(lockKey);

    try {
      const nowMs = input.nowMs ?? Date.now();
      const nowIso = new Date(nowMs).toISOString();

      const mentor = data.users.find((u) => u.id === input.mentorId);
      if (!mentor) {
        return {
          ok: false,
          code: 'MENTOR_NOT_FOUND',
          message: 'Active mentor profile could not be located.',
        };
      }

      const title = sanitizeUserText(input.title, 100);
      if (title.length < 3) {
        return {
          ok: false,
          code: 'EMPTY_TITLE',
          message: 'Please enter a descriptive skill title (at least 3 characters).',
        };
      }

      const description = sanitizeUserText(input.description, 500);
      if (description.length < 10) {
        return {
          ok: false,
          code: 'EMPTY_DESCRIPTION',
          message: 'Please enter a concise description (at least 10 characters).',
        };
      }

      if (!VALID_SKILL_CATEGORIES.has(input.category)) {
        return {
          ok: false,
          code: 'INVALID_CATEGORY',
          message: 'Please choose a valid skill category.',
        };
      }

      if (!VALID_LEVELS.has(input.level)) {
        return {
          ok: false,
          code: 'INVALID_LEVEL',
          message: 'Skill level must be Beginner, Intermediate, or Advanced.',
        };
      }

      if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
        return {
          ok: false,
          code: 'INVALID_DURATION',
          message: 'Session duration must be either 30 or 60 minutes.',
        };
      }

      if (
        !Number.isInteger(input.creditCost) ||
        input.creditCost < 1 ||
        input.creditCost > 5
      ) {
        return {
          ok: false,
          code: 'INVALID_CREDIT_COST',
          message: 'Credit cost must be a whole number between 1 and 5.',
        };
      }

      if (!Array.isArray(input.slots) || input.slots.length === 0) {
        return {
          ok: false,
          code: 'NO_SLOTS',
          message: 'Add at least one available time slot within the next 7 days.',
        };
      }

      const maxWindowMs = nowMs + SEVEN_DAYS_MS;
      const seenStartMinutes = new Set<number>();
      const existingMentorStartMinutes = new Set<number>(
        data.timeSlots
          .filter((s) => s.mentorId === mentor.id && s.status !== 'unavailable')
          .map((s) => Math.floor(new Date(s.startTime).getTime() / 60000) * 60000),
      );

      offerSeq += 1;
      const offerId = `off_${Date.now()}_${offerSeq}_${Math.random().toString(36).slice(2, 6)}`;

      const builtSlots: TimeSlot[] = [];

      for (let i = 0; i < input.slots.length; i += 1) {
        const draft = input.slots[i];
        if (!draft || !draft.startTime.trim()) {
          return {
            ok: false,
            code: 'INVALID_SLOT_TIME',
            message: `Time slot #${i + 1} is missing a valid date and time.`,
          };
        }

        const startDate = new Date(draft.startTime);
        const startMs = startDate.getTime();
        if (Number.isNaN(startMs)) {
          return {
            ok: false,
            code: 'INVALID_SLOT_TIME',
            message: `Time slot #${i + 1} has an invalid timestamp.`,
          };
        }

        if (startMs <= nowMs) {
          return {
            ok: false,
            code: 'SLOT_IN_PAST',
            message: 'All published time slots must be scheduled in the future.',
          };
        }

        if (startMs > maxWindowMs) {
          return {
            ok: false,
            code: 'SLOT_BEYOND_SEVEN_DAYS',
            message: 'Time slots must fall within the next 7 days.',
          };
        }

        // Normalize to minute precision to prevent duplicate slots
        const normalizedMinuteMs = Math.floor(startMs / 60000) * 60000;
        if (seenStartMinutes.has(normalizedMinuteMs)) {
          return {
            ok: false,
            code: 'DUPLICATE_SLOT',
            message:
              'Duplicate time slots are not allowed. Each slot must have a unique start time.',
          };
        }
        if (existingMentorStartMinutes.has(normalizedMinuteMs)) {
          return {
            ok: false,
            code: 'DUPLICATE_SLOT',
            message: 'You already have another published slot at that exact start time.',
          };
        }
        seenStartMinutes.add(normalizedMinuteMs);

        const endIso = new Date(startMs + input.durationMinutes * 60000).toISOString();
        const sanitizedLocation = sanitizeUserText(draft.location ?? '', 100);
        builtSlots.push({
          id: `slot_${Date.now()}_${offerSeq}_${i + 1}_${Math.random().toString(36).slice(2, 5)}`,
          skillOfferId: offerId,
          mentorId: mentor.id,
          startTime: startDate.toISOString(),
          endTime: endIso,
          location: sanitizedLocation || 'PW IOI Campus · Study Pod',
          status: 'available',
        });
      }

      const cleanedOutcomes = (input.outcomes ?? [])
        .map((o) => sanitizeUserText(o, 140))
        .filter((o) => o.length > 0);

      const newOffer: SkillOffer = {
        id: offerId,
        mentorId: mentor.id,
        mentorName: mentor.name,
        title,
        category: input.category,
        level: input.level,
        description,
        outcomes:
          cleanedOutcomes.length > 0
            ? cleanedOutcomes
            : ['Hands-on peer guidance tailored to your goals'],
        creditCost: input.creditCost,
        durationMinutes: input.durationMinutes,
        averageRating: 0,
        ratingCount: 0,
        format: input.format ?? '1-on-1 Live',
        status: 'active',
        createdAt: nowIso,
      };

      if (!isValidSkillOffer(newOffer)) {
        return {
          ok: false,
          code: 'INVALID_OFFER',
          message: 'Skill offer failed validation. Please review all fields.',
        };
      }

      const nextData: SkillSwapDataStore = {
        ...data,
        skillOffers: [newOffer, ...data.skillOffers],
        timeSlots: [...builtSlots, ...data.timeSlots],
      };

      return {
        ok: true,
        offer: newOffer,
        slots: builtSlots,
        nextData,
      };
    } finally {
      inFlightOfferCreations.delete(lockKey);
    }
  },
};
