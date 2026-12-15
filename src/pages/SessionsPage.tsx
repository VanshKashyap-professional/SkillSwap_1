import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Star } from 'lucide-react';
import type { BookingStatus } from '@/src/types';
import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  PageHeader,
  type BadgeVariant,
} from '@/src/components/ui';
import { CancelBookingDialog } from '@/src/components/sessions/CancelBookingDialog';
import { RateSessionDialog } from '@/src/components/sessions/RateSessionDialog';
import { CompleteSessionDialog } from '@/src/components/mentor/CompleteSessionDialog';
import { useApp } from '@/src/context/AppContext';
import { useMemberDashboard, type EnrichedBooking } from '@/src/hooks/useMemberDashboard';
import { canLearnerCancelBooking } from '@/src/services/cancellationService';
import { canMentorCompleteSession } from '@/src/services/completionService';
import { canLearnerRateBooking } from '@/src/services/ratingService';
import { formatCredits, formatTimeRange } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

type SessionFilter = 'all' | BookingStatus;

const STATUS_BADGE: Record<BookingStatus, { label: string; variant: BadgeVariant }> = {
  booked: { label: 'Booked', variant: 'brand' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

export function SessionsPage() {
  const { navigate } = useApp();
  const {
    activeUser,
    memberBookings,
    bookedSessions,
    completedSessions,
    cancelledSessions,
  } = useMemberDashboard();

  const [filter, setFilter] = useState<SessionFilter>('all');
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [rateTargetId, setRateTargetId] = useState<string | null>(null);
  const [completeTargetId, setCompleteTargetId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Close open session dialogs whenever the active demo member changes.
  useEffect(() => {
    setSelectedDetailId(null);
    setCancelTargetId(null);
    setRateTargetId(null);
    setCompleteTargetId(null);
  }, [activeUser.id]);

  const filtered = useMemo(() => {
    if (filter === 'all') return memberBookings;
    return memberBookings.filter((item) => item.booking.status === filter);
  }, [filter, memberBookings]);

  const selectedDetail = useMemo(
    () =>
      selectedDetailId
        ? (memberBookings.find((b) => b.booking.id === selectedDetailId) ?? null)
        : null,
    [memberBookings, selectedDetailId],
  );

  const cancelTarget = useMemo(
    () =>
      cancelTargetId
        ? (memberBookings.find(
            (b) =>
              b.booking.id === cancelTargetId &&
              canLearnerCancelBooking(b.booking, activeUser.id),
          ) ?? null)
        : null,
    [activeUser.id, cancelTargetId, memberBookings],
  );

  const rateTarget = useMemo(
    () =>
      rateTargetId
        ? (memberBookings.find(
            (b) =>
              b.booking.id === rateTargetId &&
              canLearnerRateBooking(b.booking, activeUser.id, Boolean(b.rating)),
          ) ?? null)
        : null,
    [activeUser.id, memberBookings, rateTargetId],
  );

  const completeTarget = useMemo(
    () =>
      completeTargetId
        ? (memberBookings.find(
            (b) =>
              b.booking.id === completeTargetId &&
              canMentorCompleteSession(b.booking, b.slot, activeUser.id, nowMs, b.offer).eligible,
          ) ?? null)
        : null,
    [activeUser.id, completeTargetId, memberBookings, nowMs],
  );

  const filterTabs: Array<{ id: SessionFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: memberBookings.length },
    { id: 'booked', label: 'Booked', count: bookedSessions.length },
    { id: 'completed', label: 'Completed', count: completedSessions.length },
    { id: 'cancelled', label: 'Cancelled', count: cancelledSessions.length },
  ];

  const renderRowAction = (item: EnrichedBooking) => {
    if (canLearnerCancelBooking(item.booking, activeUser.id)) {
      return (
        <Button
          variant="danger"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            setCancelTargetId(item.booking.id);
          }}
        >
          Cancel Session
        </Button>
      );
    }

    if (item.booking.status === 'booked' && item.booking.mentorId === activeUser.id) {
      const check = canMentorCompleteSession(
        item.booking,
        item.slot,
        activeUser.id,
        nowMs,
        item.offer,
      );
      return (
        <Button
          variant={check.eligible ? 'primary' : 'secondary'}
          size="sm"
          disabled={!check.eligible}
          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
          title={check.reason ?? 'Mark session completed and credit mentor earnings'}
          onClick={(e) => {
            e.stopPropagation();
            setCompleteTargetId(item.booking.id);
          }}
        >
          Complete Session
        </Button>
      );
    }

    if (canLearnerRateBooking(item.booking, activeUser.id, Boolean(item.rating))) {
      return (
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />}
          onClick={(e) => {
            e.stopPropagation();
            setRateTargetId(item.booking.id);
          }}
        >
          Rate Session
        </Button>
      );
    }

    if (
      item.booking.status === 'completed' &&
      item.booking.learnerId === activeUser.id &&
      item.rating
    ) {
      return (
        <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
          Rated {item.rating.score}/5
        </span>
      );
    }

    if (item.booking.status === 'cancelled' && typeof item.booking.refundAmount === 'number') {
      return (
        <span className="font-mono text-[11px] text-zinc-500 tabular-nums whitespace-nowrap">
          Refunded {formatCredits(item.booking.refundAmount)}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-xs text-zinc-400 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Closed
      </span>
    );
  };

  const renderDetailFooter = (item: EnrichedBooking | null) => {
    if (!item) {
      return (
        <Button variant="primary" size="sm" onClick={() => setSelectedDetailId(null)}>
          Close
        </Button>
      );
    }

    const canCancel = canLearnerCancelBooking(item.booking, activeUser.id);
    const canRate = canLearnerRateBooking(item.booking, activeUser.id, Boolean(item.rating));
    const mentorCompletion =
      item.booking.status === 'booked' && item.booking.mentorId === activeUser.id
        ? canMentorCompleteSession(item.booking, item.slot, activeUser.id, nowMs, item.offer)
        : null;

    return (
      <>
        {canCancel ? (
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              setSelectedDetailId(null);
              setCancelTargetId(item.booking.id);
            }}
          >
            Cancel Session
          </Button>
        ) : null}

        {canRate ? (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />}
            onClick={() => {
              setSelectedDetailId(null);
              setRateTargetId(item.booking.id);
            }}
          >
            Rate Session
          </Button>
        ) : null}

        {mentorCompletion ? (
          <Button
            variant={mentorCompletion.eligible ? 'accent' : 'secondary'}
            size="sm"
            disabled={!mentorCompletion.eligible}
            title={mentorCompletion.reason ?? 'Confirm completion and earn credits'}
            onClick={() => {
              setSelectedDetailId(null);
              setCompleteTargetId(item.booking.id);
            }}
          >
            Complete Session
          </Button>
        ) : null}

        <Button variant="primary" size="sm" onClick={() => setSelectedDetailId(null)}>
          Close
        </Button>
      </>
    );
  };

  return (
    <div className="space-y-6 ss-animate-page">
      <PageHeader
        title="My Sessions"
        description={`Booked, completed, and cancelled peer sessions for ${activeUser.name} (${activeUser.rollNumber}).`}
        meta={
          <span className="font-mono tabular-nums">
            {bookedSessions.length} booked · {completedSessions.length} completed ·{' '}
            {cancelledSessions.length} cancelled
          </span>
        }
        actions={
          <Button variant="primary" size="sm" onClick={() => navigate('marketplace')}>
            Book New Session
          </Button>
        }
      />

      <div
        role="tablist"
        aria-label="Filter sessions by booking status"
        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-zinc-100/75 p-1 overflow-x-auto max-w-full"
      >
        {filterTabs.map((tab) => {
          const isSelected = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setFilter(tab.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-150 cursor-pointer',
                designTokens.focus.ringClass,
                isSelected
                  ? 'bg-white text-zinc-950 shadow-[var(--ss-shadow-xs)]'
                  : 'text-zinc-600 hover:text-zinc-950',
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'font-mono text-[11px] tabular-nums',
                  isSelected ? 'text-zinc-500' : 'text-zinc-400',
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-4 w-4" />}
          title={
            filter === 'all'
              ? 'No sessions booked yet'
              : `No ${filter} sessions`
          }
          description={
            filter === 'all'
              ? 'Book a peer session from the Marketplace or host an offer on Mentor Desk to see sessions here.'
              : `There are currently no ${filter} sessions for ${activeUser.name}.`
          }
          action={
            filter !== 'all' ? (
              <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
                View all sessions
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => navigate('marketplace')}>
                Explore Marketplace
              </Button>
            )
          }
        />
      ) : (
        <div
          className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75 overflow-hidden"
          aria-label="Sessions list"
        >
          {filtered.map((item) => {
            const statusMeta = STATUS_BADGE[item.booking.status];
            const durationMinutes = item.offer?.durationMinutes ?? 60;
            const roleLabel = item.role === 'mentor' ? 'Mentor' : 'Learner';

            return (
              <div
                key={item.booking.id}
                onClick={() => setSelectedDetailId(item.booking.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedDetailId(item.booking.id);
                  }
                }}
                className={cn(
                  'px-4 sm:px-5 py-4 hover:bg-zinc-50/80 transition-colors duration-150 cursor-pointer',
                  designTokens.focus.insetRingClass,
                )}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Left: Skill, status, booking metadata, participants */}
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
                        <span className="text-zinc-500">Mentor:</span>{' '}
                        <span className="font-medium text-zinc-900">
                          {item.mentor?.name ?? item.offer?.mentorName ?? 'Mentor'}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      <span>
                        <span className="text-zinc-500">Learner:</span>{' '}
                        <span className="font-medium text-zinc-900">
                          {item.learner?.name ?? 'Learner'}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      <span className="text-zinc-500">Your role: {roleLabel}</span>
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
                      <span>{durationMinutes} min</span>
                      {item.slot?.location ? (
                        <>
                          <span aria-hidden="true" className="text-zinc-300">
                            ·
                          </span>
                          <span className="font-sans">{item.slot.location}</span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  {/* Right: Credits & always-visible action */}
                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-100">
                    <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                      {formatCredits(item.booking.creditsReserved)}
                    </span>
                    <div className="shrink-0">{renderRowAction(item)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Session Detail Modal */}
      <Dialog
        open={selectedDetail !== null}
        onClose={() => setSelectedDetailId(null)}
        title={selectedDetail?.offer?.title ?? 'Session Details'}
        description={
          selectedDetail
            ? `Booking ${selectedDetail.booking.id} · ${selectedDetail.role === 'mentor' ? 'Mentoring' : 'Learning'}`
            : undefined
        }
        footer={renderDetailFooter(selectedDetail)}
      >
        {selectedDetail ? (
          <div className="space-y-3 text-xs">
            <dl className="grid grid-cols-2 gap-3 rounded-md border border-zinc-200/80 bg-zinc-50/70 p-3.5">
              <div>
                <dt className="text-zinc-500">Mentor</dt>
                <dd className="mt-0.5 font-medium text-zinc-950">
                  {selectedDetail.mentor?.name ?? selectedDetail.offer?.mentorName}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Learner</dt>
                <dd className="mt-0.5 font-medium text-zinc-950">
                  {selectedDetail.learner?.name}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Schedule</dt>
                <dd className="mt-0.5 font-mono text-zinc-900 tabular-nums">
                  {selectedDetail.slot
                    ? formatTimeRange(selectedDetail.slot.startTime, selectedDetail.slot.endTime)
                    : 'Unscheduled'}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Duration &amp; Credits</dt>
                <dd className="mt-0.5 font-mono text-zinc-900 tabular-nums">
                  {selectedDetail.offer?.durationMinutes ?? 60} min ·{' '}
                  {formatCredits(selectedDetail.booking.creditsReserved)}
                </dd>
              </div>
            </dl>
            <div>
              <p className="font-medium text-zinc-800">Notes</p>
              <p className="mt-1 text-sm text-zinc-600 leading-relaxed">
                {selectedDetail.booking.notes}
              </p>
            </div>
            {selectedDetail.rating ? (
              <div className="rounded-md border border-zinc-200/80 bg-white p-3">
                <p className="font-medium text-zinc-900">
                  Submitted Rating: {selectedDetail.rating.score}/5
                </p>
                {selectedDetail.rating.comment.trim() ? (
                  <p className="mt-0.5 text-zinc-600">{selectedDetail.rating.comment}</p>
                ) : (
                  <p className="mt-0.5 text-zinc-400">No written review provided.</p>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <CancelBookingDialog
        item={cancelTarget}
        onClose={() => setCancelTargetId(null)}
      />

      <RateSessionDialog
        item={rateTarget}
        onClose={() => setRateTargetId(null)}
      />

      <CompleteSessionDialog
        item={completeTarget}
        onClose={() => setCompleteTargetId(null)}
      />
    </div>
  );
}
