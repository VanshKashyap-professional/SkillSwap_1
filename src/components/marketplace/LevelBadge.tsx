import type { SkillLevel } from '@/src/types';
import { Badge, type BadgeVariant } from '@/src/components/ui';

export interface LevelBadgeProps {
  level: SkillLevel;
  className?: string;
}

const LEVEL_VARIANT: Record<SkillLevel, BadgeVariant> = {
  Beginner: 'neutral',
  Intermediate: 'info',
  Advanced: 'brand',
};

export function LevelBadge({ level, className }: LevelBadgeProps) {
  return (
    <Badge variant={LEVEL_VARIANT[level]} className={className}>
      {level}
    </Badge>
  );
}
