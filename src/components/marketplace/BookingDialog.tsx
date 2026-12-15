import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
} from 'lucide-react';
import { Button, Dialog, Input } from '@/src/components/ui';
import { MemberAvatar } from '@/src/components/shared/MemberAvatar';
import { PhaseNotice } from '@/src/components/shared/PhaseNotice';
import { LevelBadge } from './LevelBadge';
import { AvailabilityIndicator } from './AvailabilityIndicator';
import { useApp } from '@/src/context/AppContext';
import type { MarketplaceOfferItem } from '@/src/services/marketplaceService';
import type { BookingExecutionSuccess } from '@/src/services/bookingService';
import {
  countLearnerActiveBookings,
  MAX_ACTIVE_BOOKINGS_PER_LEARNER,
  validateBookingRequest,
} from '@/src/utils/bookingValidation';
import { formatCredits, formatShortDate, formatTimeRange } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface BookingDialogProps {
  item: MarketplaceOfferItem | null;
  onClose: () => void;
}

type DialogStep = 'select' | 'confirm' | 'success';

export function BookingDialog({ item, onClose }: BookingDialogProps) {
  const { state, activeUser, activeWallet, bookSession, navigate } = useApp();

  const [step, setStep] = useState<DialogStep>('select');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingExecutionSuccess | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  // Reset local dialog state when switching to a different offer or closing
  useEffect(() => {
    if (!item) {
      setStep('select');
      setSelectedSlotId('');
      setNotes('');
      setErrorMessage(null);
      setConfirmedBooking(null);
      setIsSubmitting(false);
      submitLockRef.current = false;
      return;
    }

    if (step !== 'success') {
      setStep('select');
      setErrorMessage(null);
      setNotes('');
      const firstOpenSlot = item.availableSlots[0]?.id ?? '';
      setSelectedSlotId((prev) =>
        item.availableSlots.some((s) => s.id === prev) ? prev : firstOpenSlot,
      );
    }
  }, [item?.offer.id]);

  // Keep selectedSlotId valid if slot list changes while dialog is open
  useEffect(() => {
    if (!item || step === 'success') return;
    if (selectedSlotId && !item.availableSlots.some((s) => s.id === selectedSlotId)) {
      setSelectedSlotId(item.availableSlots[0]?.id ?? '');
      if (step === 'confirm') {
        setStep('select');
      }
    }
  }, [item, selectedSlotId, step]);

  const activeBookingsCount = useMemo(
    () => countLearnerActiveBookings(state.data.bookings, activeUser.id),
    [activeUser.id, state.data.bookings],
  );

  const selectedSlot = useMemo(
    () => item?.availableSlots.find((s) => s.id === selectedSlotId) ?? null,
    [item, selectedSlotId],
  );

  // Live pre-validation using the exact business logic layer
  const preValidation = useMemo(() => {
    if (!item || !selectedSlotId) return null;
    return validateBookingRequest(state.data, {
      learnerId: activeUser.id,
      skillOfferId: item.offer.id,
      timeSlotId: selectedSlotId,
    });
  }, [activeUser.id, item, selectedSlotId, state.data]);

  const projectedBalance = item
    ? activeWallet.availableCredits - item.offer.creditCost
    : activeWallet.availableCredits;
  const hasSufficientCredits = projectedBalance >= 0;

  const handleProceedToConfirm = () => {
    if (!item) return;
    if (!selectedSlotId) {
      setErrorMessage('Please select an available time slot before continuing.');
      return;
    }
    const validation = validateBookingRequest(state.data, {
      learnerId: activeUser.id,
      skillOfferId: item.offer.id,
      timeSlotId: selectedSlotId,
    });
    if (!validation.valid) {
      setErrorMessage(validation.message);
      return;
    }
    setErrorMessage(null);
    setStep('confirm');
  };

  const handleConfirmBooking = () => {
    if (!item || !selectedSlotId) return;
    if (submitLockRef.current || isSubmitting) return;

    submitLockRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = bookSession({
        skillOfferId: item.offer.id,
        timeSlotId: selectedSlotId,
        notes,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        setStep('select');
        return;
      }

      setConfirmedBooking(result);
      setStep('success');
    } finally {
      setIsSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const dialogTitle =
    step === 'success'
      ? 'Booking Confirmed'
      : step === 'confirm'
        ? 'Confirm Session Booking'
        : (item?.offer.title ?? 'Book Skill Session');

  const dialogDescription =
    step === 'success'
      ? 'Your slot has been reserved and credits have been deducted from your wallet.'
      : step === 'confirm'
        ? 'Review your selected slot and credit deduction before finalizing.'
        : item
          ? `${item.offer.category} · ${item.offer.format} · Listed ${formatShortDate(item.offer.createdAt)}`
          : undefined;

  const renderFooter = () => {
    if (!item) return null;

    if (step === 'success') {
      return (
        <>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onClose();
              navigate('wallet');
            }}
          >
            View Wallet
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onClose();
              navigate('sessions');
            }}
          >
            View My Sessions
          </Button>
        </>
      );
    }

    if (step === 'confirm') {
      return (
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={isSubmitting}
            onClick={() => {
              setErrorMessage(null);
              setStep('select');
            }}
          >
            Back
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            onClick={handleConfirmBooking}
          >
            {isSubmitting
              ? 'Booking...'
              : `Confirm Booking · ${formatCredits(item.offer.creditCost)}`}
          </Button>
        </>
      );
    }

    return (
      <>
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
        {item.isOwnOffer ? (
          <Button variant="secondary" size="sm" disabled>
            Cannot book own offer
          </Button>
        ) : item.isFullyBooked ? (
          <Button variant="secondary" size="sm" disabled>
            Fully Booked
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            disabled={!selectedSlot || (preValidation !== null && !preValidation.valid)}
            onClick={handleProceedToConfirm}
          >
            Review &amp; Confirm
          </Button>
        )}
      </>
    );
  };

  return (
    <Dialog
      open={item !== null}
      onClose={onClose}
      title={dialogTitle}
      description={dialogDescription}
      footer={renderFooter()}
      maxWidthClass="max-w-xl"
    >
      {item ? (
        step === 'success' && confirmedBooking ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <CheckCircle2
                className="h-5 w-5 text-emerald-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-emerald-950">{item.offer.title}</p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Booked with {item.mentorName} · Reference{' '}
                  <span className="font-mono font-medium">{confirmedBooking.booking.id}</span>
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-200/90 bg-white p-4 text-xs">
              <div>
                <dt className="text-zinc-500">Reserved Slot</dt>
                <dd className="mt-1 font-mono font-medium text-zinc-950 tabular-nums">
                  {formatTimeRange(
                    confirmedBooking.updatedSlot.startTime,
                    confirmedBooking.updatedSlot.endTime,
                  )}
                </dd>
                <dd className="mt-0.5 text-zinc-500">{confirmedBooking.updatedSlot.location}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Wallet Update</dt>
                <dd className="mt-1 font-mono font-semibold text-zinc-950 tabular-nums">
                  −{formatCredits(Math.abs(confirmedBooking.transaction.amount))} deducted
                </dd>
                <dd className="mt-0.5 font-mono text-zinc-600 tabular-nums">
                  Remaining balance: {formatCredits(confirmedBooking.wallet.availableCredits)}
                </dd>
              </div>
            </dl>
          </div>
        ) : step === 'confirm' && selectedSlot ? (
          <div className="space-y-4">
            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            <div className="rounded-lg border border-zinc-200/90 bg-zinc-50/60 divide-y divide-zinc-200/80 text-xs">
              <div className="p-3.5 flex items-center justify-between gap-3">
                <span className="text-zinc-500">Skill</span>
                <span className="font-semibold text-zinc-950 text-right">{item.offer.title}</span>
              </div>
              <div className="p-3.5 flex items-center justify-between gap-3">
                <span className="text-zinc-500">Mentor</span>
                <span className="font-medium text-zinc-900">{item.mentorName}</span>
              </div>
              <div className="p-3.5 flex items-center justify-between gap-3">
                <span className="text-zinc-500">Duration</span>
                <span className="font-mono text-zinc-900 tabular-nums">
                  {item.offer.durationMinutes} minutes
                </span>
              </div>
              <div className="p-3.5 flex items-start justify-between gap-3">
                <span className="text-zinc-500">Selected Slot</span>
                <span className="text-right">
                  <span className="block font-mono font-medium text-zinc-950 tabular-nums">
                    {formatTimeRange(selectedSlot.startTime, selectedSlot.endTime)}
                  </span>
                  <span className="block text-zinc-500 mt-0.5">{selectedSlot.location}</span>
                </span>
              </div>
            </div>

            {/* Credit balance calculation summary */}
            <div className="rounded-lg border border-zinc-200/90 bg-white p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between text-zinc-600">
                <span>Current available balance</span>
                <span className="font-mono tabular-nums">
                  {formatCredits(activeWallet.availableCredits)}
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-600">
                <span>Booking deduction</span>
                <span className="font-mono font-medium text-red-700 tabular-nums">
                  −{formatCredits(item.offer.creditCost)}
                </span>
              </div>
              <div className="pt-2 border-t border-zinc-200/80 flex items-center justify-between text-sm font-semibold text-zinc-950">
                <span>Remaining balance after booking</span>
                <span className="font-mono tabular-nums">
                  {formatCredits(Math.max(0, projectedBalance))}
                </span>
              </div>
            </div>

            {notes.trim() ? (
              <div className="rounded-md border border-zinc-200/80 bg-zinc-50/50 px-3.5 py-2.5 text-xs">
                <span className="text-zinc-500">Your session note: </span>
                <span className="text-zinc-800">{notes.trim()}</span>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Mentor & Level */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <MemberAvatar
                  name={item.mentorName}
                  tone={item.mentor?.avatarTone ?? 'zinc'}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-950 truncate">
                    {item.mentorName}
                    {item.isOwnOffer ? (
                      <span className="ml-1.5 text-xs font-normal text-indigo-700">
                        (Your Offer)
                      </span>
                    ) : null}
                  </p>
                  <p className="font-mono text-xs text-zinc-500 tabular-nums truncate">
                    {item.mentor?.rollNumber ?? 'Campus Mentor'} ·{' '}
                    {item.mentor?.institution ?? 'PW IOI (NOIDA)'}
                  </p>
                </div>
              </div>
              <LevelBadge level={item.offer.level} />
            </div>

            <p className="text-sm text-zinc-600 leading-relaxed">{item.offer.description}</p>

            {/* Key Offer Metrics */}
            <dl className="grid grid-cols-3 gap-3 rounded-md border border-zinc-200/80 bg-zinc-50/75 p-3 text-xs">
              <div>
                <dt className="text-zinc-500">Credit Cost</dt>
                <dd className="mt-0.5 font-mono font-semibold text-zinc-950 tabular-nums">
                  {formatCredits(item.offer.creditCost)}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Duration</dt>
                <dd className="mt-0.5 inline-flex items-center gap-1 font-mono font-medium text-zinc-900 tabular-nums">
                  <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                  {item.offer.durationMinutes} min
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Peer Rating</dt>
                <dd className="mt-0.5 inline-flex items-center gap-1 font-mono font-medium text-zinc-900 tabular-nums">
                  <Star className="h-3 w-3 text-amber-500 fill-amber-500" aria-hidden="true" />
                  {item.offer.averageRating.toFixed(1)} ({item.offer.ratingCount})
                </dd>
              </div>
            </dl>

            {/* Selectable Time Slots */}
            <div className="border-t border-zinc-200/80 pt-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-zinc-900 inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                  Select an Available Slot
                </p>
                <AvailabilityIndicator availableSlots={item.availableSlotCount} />
              </div>

              {item.isFullyBooked ? (
                <p className="text-xs text-zinc-500 rounded-md border border-zinc-200/80 bg-zinc-50 px-3 py-2.5">
                  All slots for this skill offer are currently reserved.
                </p>
              ) : (
                <div role="radiogroup" aria-label="Available time slots" className="space-y-1.5">
                  {item.availableSlots.map((slot) => {
                    const isSelected = slot.id === selectedSlotId;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={item.isOwnOffer}
                        onClick={() => {
                          setSelectedSlotId(slot.id);
                          setErrorMessage(null);
                        }}
                        className={cn(
                          'w-full flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-left transition-colors duration-120',
                          designTokens.focus.ringClass,
                          item.isOwnOffer ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
                          isSelected && !item.isOwnOffer
                            ? 'border-indigo-600 bg-indigo-50/45'
                            : 'border-zinc-200/90 bg-white hover:bg-zinc-50 hover:border-zinc-300',
                        )}
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-medium text-zinc-950 tabular-nums">
                            {formatTimeRange(slot.startTime, slot.endTime)}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-zinc-500">
                            <MapPin className="h-3 w-3 text-zinc-400 shrink-0" aria-hidden="true" />
                            <span className="truncate">{slot.location}</span>
                          </p>
                        </div>
                        <span
                          className={cn(
                            'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                            isSelected && !item.isOwnOffer
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-zinc-300 bg-white',
                          )}
                          aria-hidden="true"
                        >
                          {isSelected && !item.isOwnOffer ? (
                            <Check className="h-2.5 w-2.5" />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Optional Note + Remaining Wallet Preview (only when eligible) */}
            {!item.isOwnOffer && !item.isFullyBooked ? (
              <>
                <Input
                  label="Session note (optional)"
                  placeholder="Share a topic, question, or goal for your mentor..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={200}
                />

                <div className="rounded-md border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-zinc-600">
                    <span>
                      Active learner bookings ({activeBookingsCount}/
                      {MAX_ACTIVE_BOOKINGS_PER_LEARNER})
                    </span>
                    <span className="font-mono tabular-nums text-zinc-800">
                      Current balance: {formatCredits(activeWallet.availableCredits)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-medium">
                    <span className="text-zinc-800">Remaining wallet balance after booking</span>
                    <span
                      className={cn(
                        'font-mono tabular-nums',
                        hasSufficientCredits ? 'text-zinc-950' : 'text-red-700',
                      )}
                    >
                      {hasSufficientCredits
                        ? formatCredits(projectedBalance)
                        : 'Insufficient credits'}
                    </span>
                  </div>
                </div>
              </>
            ) : null}

            {/* Self-booking or Validation Feedback */}
            {item.isOwnOffer ? (
              <PhaseNotice
                title="Self-booking is not allowed"
                description="This offer belongs to your currently active account. Switch demo members to test booking this session as a learner."
              />
            ) : errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            ) : preValidation && !preValidation.valid ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
              >
                <AlertCircle
                  className="h-4 w-4 text-amber-700 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{preValidation.message}</span>
              </div>
            ) : null}
          </div>
        )
      ) : null}
    </Dialog>
  );
}
