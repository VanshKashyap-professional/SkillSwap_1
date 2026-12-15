import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import { Button, Dialog } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import type { EnrichedBooking } from '@/src/hooks/useMemberDashboard';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface RateSessionDialogProps {
  item: EnrichedBooking | null;
  onClose: () => void;
}

const SCORE_LABELS: Record<number, string> = {
  1: 'Needs improvement',
  2: 'Fair',
  3: 'Good',
  4: 'Very helpful',
  5: 'Outstanding',
};

export function RateSessionDialog({ item, onClose }: RateSessionDialogProps) {
  const { submitRating } = useApp();
  const [score, setScore] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const radioRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const bookingId = item?.booking.id ?? null;

  useEffect(() => {
    setScore(5);
    setComment('');
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [bookingId]);

  const handleRadioKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentValue: number) => {
    let nextValue: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      nextValue = currentValue === 5 ? 1 : currentValue + 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      nextValue = currentValue === 1 ? 5 : currentValue - 1;
    }
    if (nextValue !== null) {
      event.preventDefault();
      setScore(nextValue);
      radioRefs.current[nextValue - 1]?.focus({ preventScroll: true });
    }
  };

  const handleSubmit = () => {
    if (!item || isSubmitting) return;
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      setErrorMessage('Please select a whole-number rating from 1 to 5.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = submitRating({
        bookingId: item.booking.id,
        score,
        comment,
      });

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
      onClose={onClose}
      title="Rate Completed Session"
      description={
        item
          ? `Share feedback for ${item.mentor?.name ?? 'your mentor'} on ${item.offer?.title ?? 'this session'}.`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" size="sm" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" disabled={isSubmitting} onClick={handleSubmit}>
            {isSubmitting ? 'Submitting...' : 'Submit Rating'}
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

          <div>
            <p id="ss-rating-label" className="text-xs font-medium text-zinc-700 mb-2">
              Rating (1 to 5){' '}
              <span className="font-normal text-zinc-500">
                · {score}/5 ({SCORE_LABELS[score]})
              </span>
            </p>
            <div
              role="radiogroup"
              aria-labelledby="ss-rating-label"
              className="grid grid-cols-5 gap-2"
            >
              {[1, 2, 3, 4, 5].map((value) => {
                const isSelected = value === score;
                return (
                  <button
                    key={value}
                    ref={(el) => {
                      radioRefs.current[value - 1] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`${value} out of 5 stars — ${SCORE_LABELS[value]}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setScore(value)}
                    onKeyDown={(e) => handleRadioKeyDown(e, value)}
                    className={cn(
                      'flex flex-col items-center justify-center gap-1 rounded-md border py-2.5 text-xs font-mono font-semibold transition-colors cursor-pointer',
                      designTokens.focus.ringClass,
                      isSelected
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300',
                    )}
                  >
                    <Star
                      className={cn(
                        'h-4 w-4',
                        value <= score
                          ? isSelected
                            ? 'text-amber-300 fill-amber-300'
                            : 'text-amber-500 fill-amber-500'
                          : 'text-zinc-300',
                      )}
                      aria-hidden="true"
                    />
                    <span>{value}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="ss-rating-comment"
              className="block text-xs font-medium text-zinc-700 mb-1.5"
            >
              Written Review (optional)
            </label>
            <textarea
              id="ss-rating-comment"
              rows={3}
              maxLength={280}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What went well or what was most useful in this session?"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
            />
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
