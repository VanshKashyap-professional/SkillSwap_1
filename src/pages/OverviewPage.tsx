import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, Clock, Compass, MapPin } from 'lucide-react';
import { Badge, Button, Dialog, EmptyState, LoadingState, PageHeader } from '@/src/components/ui';
import { MemberAvatar } from '@/src/components/shared/MemberAvatar';
import { CancelBookingDialog } from '@/src/components/sessions/CancelBookingDialog';
import { useApp } from '@/src/context/AppContext';
import { useMemberDashboard, type RecommendedOffer } from '@/src/hooks/useMemberDashboard';
import { canLearnerCancelBooking } from '@/src/services/cancellationService';
import { PROJECT_OWNER } from '@/src/data/projectOwner';
import { formatCredits, formatRelativeTime, formatTimeRange } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export function OverviewPage() {
  const { isHydrating, navigate } = useApp();
  const {
    activeUser,
    activeWallet,
    memberBookings,
    activeSessions,
    upcomingSessions,
    recommendedOffers,
    recentActivity,
  } = useMemberDashboard();

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<RecommendedOffer | null>(null);

  useEffect(() => {
    setSelectedSessionId(null);
    setCancelTargetId(null);
    setSelectedOffer(null);
  }, [activeUser.id]);

  const selectedSession = useMemo(
    () =>
      selectedSessionId
        ? (memberBookings.find((b) => b.booking.id === selectedSessionId) ?? null)
        : null,
    [memberBookings, selectedSessionId],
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

  if (isHydrating) {
    return (
      <div className="space-y-6">
        <LoadingState rows={4} label="Loading member overview" />
      </div>
    );
  }

  const combinedSessions = [...activeSessions, ...upcomingSessions];
  const topRecommendations = recommendedOffers.slice(0, 4);

  return (
    <div className="space-y-8 ss-animate-page">
      <PageHeader
        meta={
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono text-zinc-700 font-medium tabular-nums">
              Roll No. {activeUser.rollNumber}
            </span>
            <span aria-hidden="true" className="text-zinc-300">
              ·
            </span>
            <span>{activeUser.institution}</span>
            <span aria-hidden="true" className="text-zinc-300">
              ·
            </span>
            <span>{activeUser.program}</span>
          </div>
        }
        title={`Welcome back, ${activeUser.name}`}
        description={activeUser.bio}
        actions={
          <Button
            variant="primary"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigate('marketplace')}
          >
            Browse Marketplace
          </Button>
        }
      />

      {!activeUser.isProjectOwner ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200/80 bg-white px-4 py-2.5 text-xs text-zinc-600">
          <span>
            Viewing fictional demo member workspace for{' '}
            <strong className="font-medium text-zinc-950">{activeUser.name}</strong>.
          </span>
          <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
            Project Owner: {PROJECT_OWNER.name} · {PROJECT_OWNER.rollNumber} ·{' '}
            {PROJECT_OWNER.institution}
          </span>
        </div>
      ) : null}

      {/* Single-elevation 4-column summary strip with crisp 1/2/4-column dividers */}
      <section aria-label="Account summary metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-zinc-200/90 bg-white overflow-hidden">
          <div className="p-5 border-b sm:border-r lg:border-b-0 border-zinc-200/80">
            <p className="text-xs font-medium text-zinc-500">Available Credit Balance</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums">
              {formatCredits(activeWallet.availableCredits)}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
              Earned {formatCredits(activeWallet.lifetimeEarned)} · Spent{' '}
              {formatCredits(activeWallet.lifetimeSpent)}
            </p>
          </div>

          <div className="p-5 border-b lg:border-b-0 lg:border-r border-zinc-200/80">
            <p className="text-xs font-medium text-zinc-500">Active Sessions</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums">
              {activeSessions.length}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">
              {activeSessions.length > 0 ? 'In progress today' : 'No live sessions right now'}
            </p>
          </div>

          <div className="p-5 border-b sm:border-b-0 sm:border-r border-zinc-200/80">
            <p className="text-xs font-medium text-zinc-500">Upcoming Sessions</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums">
              {upcomingSessions.length}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">Scheduled peer exchanges</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-zinc-500">Skills Profile</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums">
              {activeUser.skillsTeaching.length} / {activeUser.skillsLearning.length}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">
              {activeUser.skillsTeaching.length} teaching · {activeUser.skillsLearning.length}{' '}
              learning
            </p>
          </div>
        </div>
      </section>

      {/* Main 2-column balanced workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Active/Upcoming Sessions + Recommended Skills */}
        <div className="lg:col-span-7 space-y-8 min-w-0">
          <section aria-labelledby="overview-sessions-heading">
            <div className="flex items-baseline justify-between gap-4 mb-3">
              <div>
                <h2
                  id="overview-sessions-heading"
                  className="text-base font-semibold text-zinc-950"
                >
                  Active &amp; Upcoming Sessions
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Confirmed peer sessions across teaching and learning tracks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('sessions')}
                className={cn(
                  'group inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-indigo-700 hover:text-indigo-800 hover:bg-indigo-50/60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                  designTokens.focus.ringClass,
                )}
              >
                <span>View all</span>
                <ArrowRight
                  className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>

            {combinedSessions.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-4 w-4" />}
                title="No scheduled sessions"
                description="Active and upcoming peer sessions will appear here once booked."
                action={
                  <Button variant="secondary" size="sm" onClick={() => navigate('marketplace')}>
                    Explore Marketplace
                  </Button>
                }
              />
            ) : (
              <div className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75 overflow-hidden">
                {combinedSessions.map((item) => (
                  <button
                    key={item.booking.id}
                    type="button"
                    onClick={() => setSelectedSessionId(item.booking.id)}
                    className={cn(
                      'w-full px-4 sm:px-5 py-3.5 text-left hover:bg-zinc-50/90 transition-colors duration-150 cursor-pointer',
                      designTokens.focus.insetRingClass,
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-zinc-950 truncate">
                            {item.offer?.title ?? 'Peer Skill Session'}
                          </span>
                          <Badge variant={item.hasStarted ? 'success' : 'brand'}>
                            {item.hasStarted ? 'In Progress' : 'Booked'}
                          </Badge>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
                          <span>
                            {item.role === 'mentor' ? 'Teaching' : 'Learning from'}{' '}
                            <span className="text-zinc-800 font-medium">
                              {item.counterpart?.name ?? 'Peer'}
                            </span>
                          </span>
                          <span aria-hidden="true" className="text-zinc-300">
                            ·
                          </span>
                          <span className="font-mono text-[11px] tabular-nums">
                            {item.slot
                              ? formatTimeRange(item.slot.startTime, item.slot.endTime)
                              : 'TBD'}
                          </span>
                        </div>
                        {item.slot?.location ? (
                          <p className="mt-1 text-xs text-zinc-500">{item.slot.location}</p>
                        ) : null}
                      </div>

                      <span className="font-mono text-xs font-semibold text-zinc-800 tabular-nums whitespace-nowrap shrink-0">
                        {formatCredits(item.booking.creditsReserved)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="overview-recommended-heading">
            <div className="flex items-baseline justify-between gap-4 mb-3">
              <div>
                <h2
                  id="overview-recommended-heading"
                  className="text-base font-semibold text-zinc-950"
                >
                  Recommended Skills
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Peer-taught sessions aligned with {activeUser.name.split(' ')[0]}&apos;s learning
                  goals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('marketplace')}
                className={cn(
                  'group inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-indigo-700 hover:text-indigo-800 hover:bg-indigo-50/60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                  designTokens.focus.ringClass,
                )}
              >
                <span>Open catalog</span>
                <ArrowRight
                  className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>

            {topRecommendations.length === 0 ? (
              <EmptyState
                icon={<Compass className="h-4 w-4" />}
                title="No recommendations yet"
                description="Peer skill offers matching your learning goals will surface here."
              />
            ) : (
              <div className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75 overflow-hidden">
                {topRecommendations.map((rec) => (
                  <div
                    key={rec.offer.id}
                    className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/75 transition-colors duration-150"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-zinc-950 truncate">
                          {rec.offer.title}
                        </h3>
                        {rec.matchesLearningGoal ? (
                          <Badge variant="brand">Goal Match</Badge>
                        ) : null}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
                        <span>{rec.mentor?.name ?? 'Peer Mentor'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.offer.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.offer.level}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] tabular-nums">
                          {rec.offer.durationMinutes} min
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-mono text-xs font-medium text-zinc-900 tabular-nums">
                        {formatCredits(rec.offer.creditCost)}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedOffer(rec)}
                      >
                        Inspect
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Skills Taught & Learned + Recent Activity */}
        <div className="lg:col-span-5 space-y-8 min-w-0">
          <section aria-labelledby="overview-skills-heading">
            <div className="mb-3">
              <h2 id="overview-skills-heading" className="text-base font-semibold text-zinc-950">
                Skills Exchange Profile
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Subjects offered as a mentor and tracks currently in study.
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/80">
              <div className="p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold text-zinc-900">Skills Being Taught</h3>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {activeUser.skillsTeaching.length} listed
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {activeUser.skillsTeaching.map((skill) => (
                    <li
                      key={skill.id}
                      className="flex items-baseline justify-between gap-3 text-sm"
                    >
                      <span className="font-medium text-zinc-900 truncate">{skill.name}</span>
                      <span className="text-xs text-zinc-500 whitespace-nowrap shrink-0">
                        {skill.level}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold text-zinc-900">Skills Being Learned</h3>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {activeUser.skillsLearning.length} active
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {activeUser.skillsLearning.map((skill) => (
                    <li
                      key={skill.id}
                      className="flex items-baseline justify-between gap-3 text-sm"
                    >
                      <span className="font-medium text-zinc-900 truncate">{skill.name}</span>
                      <span className="text-xs text-zinc-500 whitespace-nowrap shrink-0">
                        {skill.category}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section aria-labelledby="overview-activity-heading">
            <div className="mb-3">
              <h2
                id="overview-activity-heading"
                className="text-base font-semibold text-zinc-950"
              >
                Recent Activity
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Latest sessions, wallet updates, and peer feedback.
              </p>
            </div>

            {recentActivity.length === 0 ? (
              <EmptyState
                title="No activity recorded"
                description="Session schedules and wallet entries for this member will appear here."
              />
            ) : (
              <div className="rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75">
                {recentActivity.map((item) => (
                  <div key={item.id} className="px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-xs font-medium text-zinc-900 leading-snug">{item.title}</p>
                      <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">{item.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Session Detail Dialog */}
      <Dialog
        open={selectedSession !== null}
        onClose={() => setSelectedSessionId(null)}
        title={selectedSession?.offer?.title ?? 'Session Details'}
        description={
          selectedSession
            ? `${selectedSession.role === 'mentor' ? 'Mentoring' : 'Learning'} session with ${selectedSession.counterpart?.name ?? 'Peer'}`
            : undefined
        }
        footer={
          <>
            {selectedSession && canLearnerCancelBooking(selectedSession.booking, activeUser.id) ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  const id = selectedSession.booking.id;
                  setSelectedSessionId(null);
                  setCancelTargetId(id);
                }}
              >
                Cancel Session
              </Button>
            ) : null}
            <Button variant="primary" size="sm" onClick={() => setSelectedSessionId(null)}>
              Close
            </Button>
          </>
        }
      >
        {selectedSession ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <MemberAvatar
                  name={selectedSession.counterpart?.name ?? 'Peer'}
                  tone={selectedSession.counterpart?.avatarTone ?? 'zinc'}
                />
                <div>
                  <p className="text-sm font-medium text-zinc-950">
                    {selectedSession.counterpart?.name}
                  </p>
                  <p className="font-mono text-xs text-zinc-500 tabular-nums">
                    {selectedSession.counterpart?.rollNumber} ·{' '}
                    {selectedSession.counterpart?.institution}
                  </p>
                </div>
              </div>
              <Badge variant={selectedSession.hasStarted ? 'success' : 'brand'}>
                {selectedSession.hasStarted ? 'In Progress' : 'Booked'}
              </Badge>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-zinc-200/80 pt-4 text-xs">
              <div className="flex items-start gap-2">
                <Clock className="h-3.5 w-3.5 text-zinc-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="text-zinc-500">Schedule</dt>
                  <dd className="mt-0.5 font-mono text-zinc-900 tabular-nums">
                    {selectedSession.slot
                      ? formatTimeRange(
                          selectedSession.slot.startTime,
                          selectedSession.slot.endTime,
                        )
                      : 'Unscheduled'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-zinc-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="text-zinc-500">Location</dt>
                  <dd className="mt-0.5 text-zinc-900">
                    {selectedSession.slot?.location ?? 'Campus'}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="border-t border-zinc-200/80 pt-3">
              <p className="text-xs font-medium text-zinc-700">Session Notes</p>
              <p className="mt-1 text-sm text-zinc-600 leading-relaxed">
                {selectedSession.booking.notes}
              </p>
            </div>
          </div>
        ) : null}
      </Dialog>

      {/* Recommended Offer Detail Dialog */}
      <Dialog
        open={selectedOffer !== null}
        onClose={() => setSelectedOffer(null)}
        title={selectedOffer?.offer.title ?? 'Skill Offer'}
        description={
          selectedOffer
            ? `Taught by ${selectedOffer.mentor?.name ?? 'Peer'} · ${selectedOffer.offer.category}`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setSelectedOffer(null)}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setSelectedOffer(null);
                navigate('marketplace');
              }}
            >
              Book in Marketplace
            </Button>
          </>
        }
      >
        {selectedOffer ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-600 leading-relaxed">
              {selectedOffer.offer.description}
            </p>
            <div className="grid grid-cols-3 gap-3 rounded-md border border-zinc-200/80 bg-zinc-50/70 p-3 text-xs">
              <div>
                <p className="text-zinc-500">Credit Rate</p>
                <p className="mt-0.5 font-mono font-semibold text-zinc-950 tabular-nums">
                  {formatCredits(selectedOffer.offer.creditCost)}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Duration</p>
                <p className="mt-0.5 font-mono font-medium text-zinc-900 tabular-nums">
                  {selectedOffer.offer.durationMinutes} min
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Format</p>
                <p className="mt-0.5 font-medium text-zinc-900">{selectedOffer.offer.format}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-800 mb-1.5">Expected Outcomes</p>
              <ul className="space-y-1.5 text-sm text-zinc-600 list-disc pl-4">
                {selectedOffer.offer.outcomes.map((outcome) => (
                  <li key={outcome}>{outcome}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </Dialog>
      <CancelBookingDialog item={cancelTarget} onClose={() => setCancelTargetId(null)} />
    </div>
  );
}
