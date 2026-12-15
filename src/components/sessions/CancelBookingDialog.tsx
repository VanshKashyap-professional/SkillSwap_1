import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import { Button, Dialog } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import type { EnrichedBooking } from '@/src/hooks/useMemberDashboard';
import { calculateCancellationRefund } from '@/src/services/cancellationService';
import { formatCredits, formatTimeRange } from '@/src/utils/formatters';

export interface CancelBookingDialogProps {
  item: EnrichedBooking | null;
  onClose: () => void;
}

function formatTimeUntilStart(msUntilStart: number): string {
  if (msUntilStart <= 0) {
    return 'Session start time has passed';
  }
  const totalMinutes = Math.floor(msUntilStart / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days}d ${remHours}h until start`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m until start`;
  }
  return `${minutes}m until start`;
}

export function CancelBookingDialog({ item, onClose }: CancelBookingDialogProps) {
  const { activeWallet, cancelSession } = useApp();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const bookingId = item?.booking.id ?? null;

  useEffect(() => {
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [bookingId]);

  const refundPreview = useMemo(() => {
    if (!item || !item.slot) return null;
    return calculateCancellationRefund(item.booking.creditsReserved, item.slot.startTime);
  }, [item]);

  const handleConfirmCancel = () => {
    if (!item || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = cancelSession(item.booking.id);
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={item !== null}
      onClose={() => {
        setErrorMessage(null);
        onClose();
      }}
      title="Cancel Booked Session"
      description="Review your calculated refund amount before confirming cancellation."
      footer={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={isSubmitting}
            onClick={() => {
              setErrorMessage(null);
              onClose();
            }}
          >
            Keep Session
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={isSubmitting || !refundPreview}
            onClick={handleConfirmCancel}
          >
            {isSubmitting
              ? 'Cancelling...'
              : refundPreview && refundPreview.refundAmount > 0
                ? `Confirm Cancellation (+${formatCredits(refundPreview.refundAmount)})`
                : 'Confirm Cancellation (0 cr refund)'}
          </Button>
        </>
      }
    >
      {item && refundPreview ? (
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

          <div className="rounded-lg border border-zinc-200/90 bg-zinc-50/70 divide-y divide-zinc-200/80 text-xs">
            <div className="p-3 flex items-center justify-between gap-3">
              <span className="text-zinc-500">Booking ID</span>
              <span className="font-mono text-zinc-900 tabular-nums">{item.booking.id}</span>
            </div>
            <div className="p-3 flex items-center justify-between gap-3">
              <span className="text-zinc-500">Session</span>
              <span className="font-medium text-zinc-950 text-right">
                {item.offer?.title ?? 'Peer Session'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-3">
              <span className="text-zinc-500">Mentor</span>
              <span className="font-medium text-zinc-900 text-right">
                {item.mentor?.name ?? item.offer?.mentorName ?? 'Mentor'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-3">
              <span className="text-zinc-500">Scheduled Start</span>
              <span className="font-mono text-zinc-900 tabular-nums">
                {item.slot ? formatTimeRange(item.slot.startTime, item.slot.endTime) : 'TBD'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-3">
              <span className="text-zinc-500">Timing Window</span>
              <span className="font-mono text-zinc-700 tabular-nums">
                {formatTimeUntilStart(refundPreview.msUntilStart)}
              </span>
            </div>
          </div>

          {/* Refund Breakdown */}
          <div className="rounded-lg border border-zinc-200/90 bg-white p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-zinc-600">
              <span>Credits paid</span>
              <span className="font-mono tabular-nums">
                {formatCredits(refundPreview.creditsPaid)}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-600">
              <span>Applied policy</span>
              <span className="font-medium text-zinc-900">
                {refundPreview.qualifiesForFullRefund
                  ? '100% refund (≥ 2h before start)'
                  : '50% rounded down (< 2h before start)'}
              </span>
            </div>
            <div className="pt-2 border-t border-zinc-200/80 flex items-center justify-between text-sm font-semibold">
              <span className="text-zinc-950">Refund amount</span>
              <span
                className={
                  refundPreview.refundAmount > 0
                    ? 'font-mono text-emerald-700 tabular-nums'
                    : 'font-mono text-zinc-600 tabular-nums'
                }
              >
                +{formatCredits(refundPreview.refundAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-500">
              <span>Balance after cancellation</span>
              <span className="font-mono font-medium text-zinc-900 tabular-nums">
                {formatCredits(activeWallet.availableCredits + refundPreview.refundAmount)}
              </span>
            </div>
          </div>

          {refundPreview.refundAmount === 0 ? (
            <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertTriangle
                className="h-4 w-4 text-amber-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                Because this session is within 2 hours of start time and cost{' '}
                {formatCredits(refundPreview.creditsPaid)}, the 50% rounded-down refund is 0 cr. No
                refund ledger entry will be added, and the slot will be released.
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
