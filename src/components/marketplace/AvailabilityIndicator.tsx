import { Badge } from '@/src/components/ui';
import { cn } from '@/src/utils/cn';

export interface AvailabilityIndicatorProps {
  availableSlots: number;
  className?: string;
}

export function AvailabilityIndicator({
  availableSlots,
  className,
}: AvailabilityIndicatorProps) {
  const safeCount = Math.max(0, Math.floor(availableSlots));

  if (safeCount === 0) {
    return (
      <Badge variant="danger" className={className}>
        Fully Booked
      </Badge>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center font-mono text-[11px] font-medium tabular-nums whitespace-nowrap',
        safeCount === 1 ? 'text-amber-700' : 'text-emerald-700',
        className,
      )}
    >
      {safeCount} {safeCount === 1 ? 'slot' : 'slots'} open
    </span>
  );
}
