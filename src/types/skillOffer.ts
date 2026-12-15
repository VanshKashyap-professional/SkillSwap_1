export type SkillCategory =
  | 'Web Development'
  | 'Programming'
  | 'UI/UX & Design'
  | 'Data & Analytics'
  | 'Media & Creative'
  | 'Communication';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SkillDurationMinutes = 30 | 60;

export type SkillOfferStatus = 'active' | 'paused' | 'draft';

export interface SkillOffer {
  id: string;
  mentorId: string;
  mentorName: string;
  title: string;
  category: SkillCategory;
  level: SkillLevel;
  description: string;
  outcomes: string[];
  creditCost: number;
  durationMinutes: SkillDurationMinutes;
  averageRating: number;
  ratingCount: number;
  format: '1-on-1 Live' | 'Pair Session' | 'Code Review';
  status: SkillOfferStatus;
  createdAt: string;
}
