import { Clock, Star } from 'lucide-react';
import { Button } from '@/src/components/ui';
import { MemberAvatar } from '@/src/components/shared/MemberAvatar';
import { AvailabilityIndicator } from './AvailabilityIndicator';
import type { MarketplaceOfferItem } from '@/src/services/marketplaceService';
import { formatCredits } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface SkillCardProps {
  item: MarketplaceOfferItem;
  onInspect: (item: MarketplaceOfferItem) => void;
}

export function SkillCard({ item, onInspect }: SkillCardProps) {
  const { offer, mentor, mentorName, availableSlotCount, isFullyBooked, isOwnOffer } = item;

  return (
    <article
      className={cn(
        'group flex flex-col justify-between rounded-lg border bg-white p-5',
        'transition-[border-color,box-shadow,background-color] duration-150',
        isFullyBooked
          ? 'border-zinc-200/80 bg-zinc-50/45'
          : 'border-zinc-200/90 hover:border-zinc-300 hover:shadow-[var(--ss-shadow-sm)]',
      )}
    >
      <div>
        {/* Clean unboxed category & level metadata kicker */}
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="truncate">{offer.category}</span>
            <span aria-hidden="true" className="text-zinc-300 shrink-0">
              ·
            </span>
            <span className="font-medium text-zinc-700 shrink-0">{offer.level}</span>
          </div>

          <div
            className="inline-flex items-center gap-1 shrink-0 font-mono text-xs tabular-nums text-zinc-800"
            aria-label={
              offer.ratingCount > 0
                ? `Average rating ${offer.averageRating.toFixed(1)} out of 5 from ${offer.ratingCount} reviews`
                : 'New skill offer with no ratings yet'
            }
          >
            {offer.ratingCount > 0 ? (
              <>
                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                <span className="font-medium">{offer.averageRating.toFixed(1)}</span>
                <span className="text-[11px] text-zinc-400">({offer.ratingCount})</span>
              </>
            ) : (
              <span className="text-[11px] font-medium text-zinc-500">New</span>
            )}
          </div>
        </div>

        {/* Title & concise description */}
        <h2 className="mt-2.5 text-[15px] font-semibold tracking-[-0.015em] text-zinc-950 leading-snug">
          <button
            type="button"
            onClick={() => onInspect(item)}
            className={cn(
              'text-left rounded hover:text-indigo-700 transition-colors duration-150 cursor-pointer',
              designTokens.focus.ringClass,
            )}
          >
            {offer.title}
          </button>
        </h2>

        <p className="mt-1.5 text-[13px] text-zinc-600 leading-relaxed line-clamp-2">
          {offer.description}
        </p>

        {/* Mentor identity */}
        <div className="mt-4 flex items-center gap-2.5 min-w-0">
          <MemberAvatar name={mentorName} tone={mentor?.avatarTone ?? 'zinc'} size="sm" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-900 truncate">
              {mentorName}
              {isOwnOffer ? (
                <span className="ml-1.5 text-[11px] font-medium text-indigo-700">(You)</span>
              ) : null}
            </p>
            <p className="text-[11px] text-zinc-500 truncate">{offer.format}</p>
          </div>
        </div>
      </div>

      {/* Footer: Credit cost, duration, availability & booking action */}
      <div className="mt-5 pt-3.5 border-t border-zinc-200/75 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-zinc-600">
            <span className="font-mono text-[13px] font-semibold text-zinc-950 tabular-nums">
              {formatCredits(offer.creditCost)}
            </span>
            <span aria-hidden="true" className="text-zinc-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 tabular-nums">
              <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
              {offer.durationMinutes} min
            </span>
          </div>

          <AvailabilityIndicator availableSlots={availableSlotCount} />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onInspect(item)}
            className="px-2 text-zinc-600 hover:text-zinc-950"
          >
            Details
          </Button>

          {isOwnOffer ? (
            <Button
              variant="secondary"
              size="sm"
              disabled
              title="You cannot book your own skill offer"
              aria-label="Booking disabled: this is your own skill offer"
            >
              Your Offer
            </Button>
          ) : isFullyBooked ? (
            <Button
              variant="secondary"
              size="sm"
              disabled
              title="No open time slots remain for this offer"
              aria-label="Booking disabled: fully booked"
            >
              Fully Booked
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={() => onInspect(item)}>
              Book Session
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
