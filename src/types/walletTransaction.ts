export type WalletTransactionType =
  | 'booking_deduction'
  | 'cancellation_refund'
  | 'mentor_earning';

export type WalletTransactionStatus = 'settled' | 'pending';

export interface WalletTransaction {
  id: string;
  walletId: string;
  userId: string;
  type: WalletTransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  relatedBookingId: string;
  status: WalletTransactionStatus;
  createdAt: string;
}
