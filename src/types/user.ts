export interface UserSkillSummary {
  id: string;
  name: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface User {
  id: string;
  name: string;
  rollNumber: string;
  institution: string;
  program: string;
  year: string;
  email: string;
  bio: string;
  avatarTone: 'zinc' | 'indigo' | 'emerald' | 'amber' | 'sky';
  skillsTeaching: UserSkillSummary[];
  skillsLearning: UserSkillSummary[];
  isProjectOwner: boolean;
  joinedAt: string;
}

export interface ProjectOwnerIdentity {
  name: string;
  rollNumber: string;
  institution: string;
}
