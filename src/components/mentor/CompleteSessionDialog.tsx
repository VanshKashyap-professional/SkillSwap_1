import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button, Dialog } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import type { EnrichedBooking } from '@/src/hooks/useMemberDashboard';
import { formatCredits, formatTimeRange } from '@/src/utils/formatters';

export interface CompleteSessionDialogProps {
  item: EnrichedBooking | null;
  onClose: () => void;
}

export function CompleteSessionDialog({ item, onClose }: CompleteSessionDialogProps) {
  const { activeWallet, completeSession } = useApp();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const bookingId = item?.booking.id ?? null;

  useEffect(() => {
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [bookingId]);

  const handleConfirmComplete = () => {
    if (!item || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = completeSession(item.booking.id);
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const earningCredits = item?.booking.creditsReserved ?? 0;

  return (
    <Dialog
      open={item !== null}
      onClose={() => {
        setErrorMessage(null);
        onClose();
      }}
      title="Confirm Session Completion"
      description="Confirm that this mentoring session has taken place to settle credits to your wallet."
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
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isSubmitting || !item}
            leftIcon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={handleConfirmComplete}
          >
            {isSubmitting
              ? 'Completing...'
              : `Confirm Completion (+${formatCredits(earningCredits)})`}
          </Button>
        </>
      }
    >
      {item ? (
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
              <span className="text-zinc-500">Skill Offer</span>
              <span className="font-medium text-zinc-950 text-right">
                {item.offer?.title ?? 'Peer Session'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-3">
              <span className="text-zinc-500">Learner</span>
              <span className="font-medium text-zinc-900 text-right">
                {item.learner?.name ?? 'Peer Learner'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-3">
              <span className="text-zinc-500">Session Time</span>
              <span className="font-mono text-zinc-900 tabular-nums">
                {item.slot ? formatTimeRange(item.slot.startTime, item.slot.endTime) : 'TBD'}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200/90 bg-white p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-zinc-600">
              <span>Original booking cost</span>
              <span className="font-mono tabular-nums">{formatCredits(earningCredits)}</span>
            </div>
            <div className="pt-2 border-t border-zinc-200/80 flex items-center justify-between text-sm font-semibold">
              <span className="text-zinc-950">Mentor earning to credit</span>
              <span className="font-mono text-emerald-700 tabular-nums">
                +{formatCredits(earningCredits)}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-500">
              <span>Wallet balance after completion</span>
              <span className="font-mono font-medium text-zinc-900 tabular-nums">
                {formatCredits(activeWallet.availableCredits + earningCredits)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
