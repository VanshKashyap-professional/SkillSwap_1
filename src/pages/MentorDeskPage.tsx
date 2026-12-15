import { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Calendar, CheckCircle2, Plus, Star } from 'lucide-react';
import type { BookingStatus, SkillOfferStatus } from '@/src/types';
import { Badge, Button, EmptyState, PageHeader, type BadgeVariant } from '@/src/components/ui';
import { LevelBadge } from '@/src/components/marketplace';
import { CompleteSessionDialog } from '@/src/components/mentor/CompleteSessionDialog';
import { CreateOfferDialog } from '@/src/components/mentor/CreateOfferDialog';
import { useApp } from '@/src/context/AppContext';
import { useMemberDashboard } from '@/src/hooks/useMemberDashboard';
import { canMentorCompleteSession } from '@/src/services/completionService';
import { computeAvailableSlotsForOffer } from '@/src/services/marketplaceService';
import { formatCredits, formatShortDate, formatTimeRange } from '@/src/utils/formatters';

const OFFER_STATUS_BADGE: Record<SkillOfferStatus, { label: string; variant: BadgeVariant }> = {
  active: { label: 'Active', variant: 'success' },
  paused: { label: 'Paused', variant: 'warning' },
  draft: { label: 'Draft', variant: 'neutral' },
};

const BOOKING_STATUS_BADGE: Record<BookingStatus, { label: string; variant: BadgeVariant }> = {
  booked: { label: 'Booked', variant: 'brand' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

export function MentorDeskPage() {
  const { state } = useApp();
  const {
    activeUser,
    activeWallet,
    memberOffers,
    mentorBookings,
    memberRatingsReceived,
  } = useMemberDashboard();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [completeTargetId, setCompleteTargetId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Refresh time eligibility every 30s so Complete Session enables automatically at session start.
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Reset open dialogs when switching active demo members.
  useEffect(() => {
    setCompleteTargetId(null);
    setCreateDialogOpen(false);
  }, [activeUser.id]);

  const completeTarget = useMemo(
    () =>
      completeTargetId
        ? (mentorBookings.find(
            (b) =>
              b.booking.id === completeTargetId &&
              canMentorCompleteSession(b.booking, b.slot, activeUser.id, nowMs, b.offer).eligible,
          ) ?? null)
        : null,
    [activeUser.id, completeTargetId, mentorBookings, nowMs],
  );

  const upcomingBookedCount = mentorBookings.filter((b) => b.booking.status === 'booked').length;
  const completedCount = mentorBookings.filter((b) => b.booking.status === 'completed').length;

  return (
    <div className="space-y-8 ss-animate-page">
      <PageHeader
        title="Mentor Desk"
        description={`Manage hosted skill offers, complete eligible sessions, and track mentoring credits earned by ${activeUser.name}.`}
        meta={
          <span className="font-mono tabular-nums">
            {memberOffers.length} offers · {mentorBookings.length} bookings received · +
            {formatCredits(activeWallet.lifetimeEarned)} earned
          </span>
        }
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => setCreateDialogOpen(true)}
          >
            New Skill Offer
          </Button>
        }
      />

      {/* 4-column Mentor Desk summary strip with crisp 1/2/4-column dividers */}
      <section aria-label="Mentor summary metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-zinc-200/90 bg-white overflow-hidden">
          <div className="p-5 border-b sm:border-r lg:border-b-0 border-zinc-200/80">
            <p className="text-xs font-medium text-zinc-500">Total Bookings Received</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums">
              {mentorBookings.length}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">Across {memberOffers.length} skill offers</p>
          </div>

          <div className="p-5 border-b lg:border-b-0 lg:border-r border-zinc-200/80">
            <p className="text-xs font-medium text-zinc-500">Upcoming Booked Sessions</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums">
              {upcomingBookedCount}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">Awaiting delivery or completion</p>
          </div>

          <div className="p-5 border-b sm:border-b-0 sm:border-r border-zinc-200/80">
            <p className="text-xs font-medium text-zinc-500">Completed Sessions</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums">
              {completedCount}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">Settled mentoring sessions</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-zinc-500">Total Credits Earned</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-emerald-700 tabular-nums">
              +{formatCredits(activeWallet.lifetimeEarned)}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">Credited upon session completion</p>
          </div>
        </div>
      </section>

      {/* Mentor Bookings List sorted ascending by session start time — zero horizontal clipping */}
      <section aria-labelledby="mentor-bookings-heading" className="space-y-3">
        <div>
          <h2 id="mentor-bookings-heading" className="text-base font-semibold text-zinc-950">
            Received Bookings
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Sorted chronologically by session start time. Complete a session once its start time is
            reached to earn credits.
          </p>
        </div>

        {mentorBookings.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-4 w-4" />}
            title="No learner bookings received yet"
            description="When peers book one of your skill offers, their sessions will appear here for completion."
          />
        ) : (
          <div
            className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75 overflow-hidden"
            aria-label="Received mentor bookings"
          >
            {mentorBookings.map((item) => {
              const statusMeta = BOOKING_STATUS_BADGE[item.booking.status];
              const eligibility = canMentorCompleteSession(
                item.booking,
                item.slot,
                activeUser.id,
                nowMs,
                item.offer,
              );

              return (
                <div
                  key={item.booking.id}
                  className="px-4 sm:px-5 py-4 hover:bg-zinc-50/75 transition-colors duration-150"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Left: Skill Offer, status, Booking ID, Learner, Time */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-950">
                          {item.offer?.title ?? 'Peer Session'}
                        </span>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                          {item.booking.id}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-zinc-600">
                        <span>
                          <span className="text-zinc-500">Learner:</span>{' '}
                          <span className="font-medium text-zinc-900">
                            {item.learner?.name ?? 'Peer Learner'}
                          </span>
                        </span>
                        {item.slot?.location ? (
                          <>
                            <span aria-hidden="true" className="text-zinc-300">
                              ·
                            </span>
                            <span className="text-zinc-500">{item.slot.location}</span>
                          </>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[11px] text-zinc-500 tabular-nums">
                        <span>
                          {item.slot
                            ? formatTimeRange(item.slot.startTime, item.slot.endTime)
                            : 'Unscheduled'}
                        </span>
                        <span aria-hidden="true" className="text-zinc-300">
                          ·
                        </span>
                        <span>{item.offer?.durationMinutes ?? 60} min</span>
                      </div>
                    </div>

                    {/* Right: Credits & always-visible Complete Session action */}
                    <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-100">
                      <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                        {formatCredits(item.booking.creditsReserved)}
                      </span>

                      <div className="shrink-0 flex flex-col items-end">
                        {item.booking.status === 'booked' ? (
                          <>
                            <Button
                              variant={eligibility.eligible ? 'primary' : 'secondary'}
                              size="sm"
                              disabled={!eligibility.eligible}
                              leftIcon={
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              }
                              title={
                                eligibility.reason ??
                                `Mark completed and earn +${formatCredits(item.booking.creditsReserved)}`
                              }
                              onClick={() => setCompleteTargetId(item.booking.id)}
                            >
                              Complete Session
                            </Button>
                            {!eligibility.eligible ? (
                              <span className="mt-1 text-[11px] text-zinc-400">
                                Available at start time
                              </span>
                            ) : null}
                          </>
                        ) : item.booking.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Completed
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-400 whitespace-nowrap">Cancelled</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Hosted Skill Offers & Received Peer Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section aria-labelledby="mentor-offers-heading" className="lg:col-span-7 space-y-3 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 id="mentor-offers-heading" className="text-base font-semibold text-zinc-950">
                My Skill Offers
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Published offers live in the Marketplace for {activeUser.name.split(' ')[0]}.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setCreateDialogOpen(true)}
            >
              Add Offer
            </Button>
          </div>

          {memberOffers.length === 0 ? (
            <EmptyState
              icon={<BookOpenCheck className="h-4 w-4" />}
              title="No hosted skill offers"
              description="Create your first skill offer to start mentoring peers and earning time credits."
              action={
                <Button variant="primary" size="sm" onClick={() => setCreateDialogOpen(true)}>
                  Create Skill Offer
                </Button>
              }
            />
          ) : (
            <div className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75 overflow-hidden">
              {memberOffers.map((offer) => {
                const statusMeta = OFFER_STATUS_BADGE[offer.status];
                const totalSlotCount = state.data.timeSlots.filter(
                  (s) => s.skillOfferId === offer.id,
                ).length;
                const openSlotCount = computeAvailableSlotsForOffer(
                  offer.id,
                  state.data.timeSlots,
                  state.data.bookings,
                ).length;

                return (
                  <div
                    key={offer.id}
                    className="p-4 sm:px-5 space-y-1.5 hover:bg-zinc-50/50 transition-colors duration-150"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <h3 className="text-sm font-semibold text-zinc-950">{offer.title}</h3>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <LevelBadge level={offer.level} />
                      </div>
                      <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums shrink-0">
                        {formatCredits(offer.creditCost)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed">{offer.description}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 pt-0.5">
                      <span>{offer.category}</span>
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      <span className="font-mono text-[11px] tabular-nums">
                        {offer.durationMinutes} min
                      </span>
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      <span
                        className={
                          openSlotCount === 0
                            ? 'font-mono text-[11px] font-medium text-red-700 tabular-nums'
                            : 'font-mono text-[11px] text-emerald-700 tabular-nums'
                        }
                      >
                        {openSlotCount} of {totalSlotCount} open
                      </span>
                      {offer.ratingCount > 0 ? (
                        <>
                          <span aria-hidden="true" className="text-zinc-300">
                            ·
                          </span>
                          <span className="font-mono text-[11px] text-zinc-700 tabular-nums">
                            {offer.averageRating.toFixed(1)}/5 ({offer.ratingCount})
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="mentor-reviews-heading" className="lg:col-span-5 space-y-3 min-w-0">
          <div>
            <h2 id="mentor-reviews-heading" className="text-base font-semibold text-zinc-950">
              Peer Reviews Received
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Ratings submitted by learners after completed sessions.
            </p>
          </div>

          {memberRatingsReceived.length === 0 ? (
            <EmptyState
              icon={<Star className="h-4 w-4" />}
              title="No peer reviews yet"
              description="Reviews from learners will appear here once sessions are completed and rated."
            />
          ) : (
            <div className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75">
              {memberRatingsReceived.map(({ rating, reviewer, offer }) => (
                <div key={rating.id} className="p-4 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-zinc-950">
                      {reviewer?.name ?? 'Peer Learner'}
                    </p>
                    <span className="font-mono text-xs font-medium text-zinc-800 tabular-nums">
                      {rating.score}.0 / 5.0
                    </span>
                  </div>
                  {rating.comment.trim() ? (
                    <p className="text-xs text-zinc-600 leading-relaxed">{rating.comment}</p>
                  ) : (
                    <p className="text-xs text-zinc-400">No written review provided.</p>
                  )}
                  <p className="text-[11px] text-zinc-400">
                    {offer?.title ?? 'Skill Session'} · {formatShortDate(rating.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <CreateOfferDialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} />
      <CompleteSessionDialog item={completeTarget} onClose={() => setCompleteTargetId(null)} />
    </div>
  );
}
