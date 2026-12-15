import type { User } from './user';
import type { SkillOffer } from './skillOffer';
import type { TimeSlot } from './timeSlot';
import type { Booking } from './booking';
import type { Wallet } from './wallet';
import type { WalletTransaction } from './walletTransaction';
import type { Rating } from './rating';
import type { Notification } from './notification';
import type { NavigationRouteId } from './navigation';

export interface SkillSwapDataStore {
  users: User[];
  skillOffers: SkillOffer[];
  timeSlots: TimeSlot[];
  bookings: Booking[];
  wallets: Wallet[];
  walletTransactions: WalletTransaction[];
  ratings: Rating[];
  notifications: Notification[];
}

export interface PersistedAppState {
  schemaVersion: number;
  seededAt: string;
  lastUpdatedAt: string;
  activeUserId: string;
  activeRoute: NavigationRouteId;
  data: SkillSwapDataStore;
}
