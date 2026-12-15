export interface Wallet {
  id: string;
  userId: string;
  availableCredits: number;
  reservedCredits: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  updatedAt: string;
}
