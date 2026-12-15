import { useMemo } from 'react';
import type {
  Booking,
  Notification,
  Rating,
  SkillOffer,
  TimeSlot,
  User,
  WalletTransaction,
} from '@/src/types';
import { useApp } from '@/src/context/AppContext';
import { computeAvailableSlotsForOffer } from '@/src/services/marketplaceService';
import { transactionService } from '@/src/services/transactionService';

export interface EnrichedBooking {
  booking: Booking;
  offer: SkillOffer | undefined;
  slot: TimeSlot | undefined;
  mentor: User | undefined;
  learner: User | undefined;
  role: 'mentor' | 'learner';
  counterpart: User | undefined;
  rating: Rating | undefined;
  hasStarted: boolean;
}

export interface RecommendedOffer {
  offer: SkillOffer;
  mentor: User | undefined;
  availableSlotCount: number;
  matchesLearningGoal: boolean;
}

export interface ActivityFeedItem {
  id: string;
  category: 'session' | 'credit' | 'review';
  title: string;
  detail: string;
  timestamp: string;
}

export function useMemberDashboard() {
  const { state, activeUser, activeWallet } = useApp();
  const { users, skillOffers, timeSlots, bookings, walletTransactions, ratings, notifications } =
    state.data;

  return useMemo(() => {
    const nowMs = Date.now();
    const userById = new Map<string, User>(users.map((u) => [u.id, u]));
    const offerById = new Map<string, SkillOffer>(skillOffers.map((o) => [o.id, o]));
    const slotById = new Map<string, TimeSlot>(timeSlots.map((s) => [s.id, s]));
    const ratingByBookingId = new Map<string, Rating>(ratings.map((r) => [r.bookingId, r]));

    const memberBookings: EnrichedBooking[] = bookings
      .filter((b) => b.learnerId === activeUser.id || b.mentorId === activeUser.id)
      .map((booking) => {
        const role: 'mentor' | 'learner' =
          booking.mentorId === activeUser.id ? 'mentor' : 'learner';
        const mentor = userById.get(booking.mentorId);
        const learner = userById.get(booking.learnerId);
        const slot = slotById.get(booking.timeSlotId);
        const startMs = slot ? new Date(slot.startTime).getTime() : Number.POSITIVE_INFINITY;

        return {
          booking,
          offer: offerById.get(booking.skillOfferId),
          slot,
          mentor,
          learner,
          role,
          counterpart: role === 'mentor' ? learner : mentor,
          rating: ratingByBookingId.get(booking.id),
          hasStarted: !Number.isNaN(startMs) && startMs <= nowMs,
        };
      })
      .sort((a, b) => {
        const aTime = a.slot?.startTime ?? a.booking.createdAt;
        const bTime = b.slot?.startTime ?? b.booking.createdAt;
        return new Date(aTime).getTime() - new Date(bTime).getTime();
      });

    const bookedSessions = memberBookings.filter((b) => b.booking.status === 'booked');
    const activeSessions = bookedSessions.filter((b) => b.hasStarted);
    const upcomingSessions = bookedSessions.filter((b) => !b.hasStarted);
    const completedSessions = memberBookings.filter((b) => b.booking.status === 'completed');
    const cancelledSessions = memberBookings.filter((b) => b.booking.status === 'cancelled');

    const memberOffers = skillOffers.filter((o) => o.mentorId === activeUser.id);
    const ownedOfferIds = new Set<string>(memberOffers.map((o) => o.id));

    const mentorBookings: EnrichedBooking[] = bookings
      .filter((b) => ownedOfferIds.has(b.skillOfferId) && b.mentorId === activeUser.id)
      .map((booking) => {
        const mentor = userById.get(booking.mentorId);
        const learner = userById.get(booking.learnerId);
        const slot = slotById.get(booking.timeSlotId);
        const startMs = slot ? new Date(slot.startTime).getTime() : Number.POSITIVE_INFINITY;

        return {
          booking,
          offer: offerById.get(booking.skillOfferId),
          slot,
          mentor,
          learner,
          role: 'mentor' as const,
          counterpart: learner,
          rating: ratingByBookingId.get(booking.id),
          hasStarted: !Number.isNaN(startMs) && startMs <= nowMs,
        };
      })
      .sort((a, b) => {
        const aTime = a.slot?.startTime ?? a.booking.createdAt;
        const bTime = b.slot?.startTime ?? b.booking.createdAt;
        return new Date(aTime).getTime() - new Date(bTime).getTime();
      });

    const memberSlots = timeSlots.filter((s) => s.mentorId === activeUser.id);

    const memberTransactions: WalletTransaction[] = transactionService.getTransactionsForMember(
      walletTransactions,
      activeUser.id,
    );

    const memberRatingsReceived: Array<{
      rating: Rating;
      reviewer: User | undefined;
      offer: SkillOffer | undefined;
    }> = ratings
      .filter((r) => r.revieweeId === activeUser.id)
      .map((rating) => ({
        rating,
        reviewer: userById.get(rating.reviewerId),
        offer: offerById.get(rating.skillOfferId),
      }))
      .sort(
        (a, b) =>
          new Date(b.rating.createdAt).getTime() - new Date(a.rating.createdAt).getTime(),
      );

    const memberNotifications: Notification[] = notifications
      .filter((n) => n.userId === activeUser.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const learningKeywords = activeUser.skillsLearning.map((s) => s.name.toLowerCase());
    const learningCategories = new Set(activeUser.skillsLearning.map((s) => s.category));

    const recommendedOffers: RecommendedOffer[] = skillOffers
      .filter((o) => o.mentorId !== activeUser.id && o.status === 'active')
      .map((offer) => {
        const lowerTitle = offer.title.toLowerCase();
        const matchesKeyword = learningKeywords.some(
          (kw) =>
            lowerTitle.includes(kw.split(' ')[0] ?? '') ||
            kw.includes(lowerTitle.split(' ')[0] ?? ''),
        );
        const matchesCategory = learningCategories.has(offer.category);
        const availableSlotCount = computeAvailableSlotsForOffer(
          offer.id,
          timeSlots,
          bookings,
        ).length;

        return {
          offer,
          mentor: userById.get(offer.mentorId),
          availableSlotCount,
          matchesLearningGoal: matchesKeyword || matchesCategory,
        };
      })
      .sort((a, b) => {
        if (a.matchesLearningGoal !== b.matchesLearningGoal) {
          return a.matchesLearningGoal ? -1 : 1;
        }
        return b.availableSlotCount - a.availableSlotCount;
      });

    const recentActivity: ActivityFeedItem[] = [
      ...memberBookings.map((item): ActivityFeedItem => ({
        id: `act_bk_${item.booking.id}`,
        category: 'session',
        title:
          item.booking.status === 'booked'
            ? item.hasStarted
              ? `In progress: ${item.offer?.title ?? 'Peer Session'}`
              : `Booked: ${item.offer?.title ?? 'Peer Session'}`
            : item.booking.status === 'completed'
              ? `Completed: ${item.offer?.title ?? 'Peer Session'}`
              : `Cancelled: ${item.offer?.title ?? 'Peer Session'}`,
        detail: `${item.role === 'mentor' ? 'Mentoring' : 'Learning with'} ${item.counterpart?.name ?? 'Peer'} · ${item.slot?.location ?? 'Campus'}`,
        timestamp: item.booking.completedAt ?? item.booking.cancelledAt ?? item.slot?.startTime ?? item.booking.createdAt,
      })),
      ...memberTransactions.map((tx): ActivityFeedItem => ({
        id: `act_tx_${tx.id}`,
        category: 'credit',
        title: tx.description,
        detail: `Wallet balance: ${tx.balanceAfter} cr`,
        timestamp: tx.createdAt,
      })),
      ...memberRatingsReceived.map((r): ActivityFeedItem => ({
        id: `act_rat_${r.rating.id}`,
        category: 'review',
        title: `Received ${r.rating.score}/5 peer review from ${r.reviewer?.name ?? 'Student'}`,
        detail: r.offer?.title ?? 'Skill session',
        timestamp: r.rating.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 6);

    return {
      activeUser,
      activeWallet,
      userById,
      offerById,
      slotById,
      ratingByBookingId,
      memberBookings,
      bookedSessions,
      activeSessions,
      upcomingSessions,
      completedSessions,
      cancelledSessions,
      mentorBookings,
      memberOffers,
      memberSlots,
      memberTransactions,
      memberRatingsReceived,
      memberNotifications,
      recommendedOffers,
      recentActivity,
    };
  }, [
    activeUser,
    activeWallet,
    bookings,
    notifications,
    ratings,
    skillOffers,
    timeSlots,
    users,
    walletTransactions,
  ]);
}
