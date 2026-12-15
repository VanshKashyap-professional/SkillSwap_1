import type { WalletTransaction, WalletTransactionType } from '@/src/types';

export interface CreateTransactionInput {
  walletId: string;
  userId: string;
  type: WalletTransactionType;
  amount: number;
  balanceAfter: number;
  relatedBookingId: string;
  description: string;
  createdAt?: string;
}

export interface TransactionRecordResult {
  ok: true;
  transaction: WalletTransaction;
  nextTransactions: WalletTransaction[];
}

export interface TransactionRecordFailure {
  ok: false;
  error: string;
}

export type TransactionServiceResult = TransactionRecordResult | TransactionRecordFailure;

let txSequenceCounter = 0;

function generateTransactionId(): string {
  txSequenceCounter += 1;
  const rand = Math.random().toString(36).slice(2, 7);
  return `tx_${Date.now()}_${txSequenceCounter}_${rand}`;
}

export const transactionService = {
  /**
   * Checks whether a transaction of the same type for the same member and booking
   * has already been recorded to prevent duplicate ledger processing.
   */
  hasDuplicateTransaction(
    existingTransactions: ReadonlyArray<WalletTransaction>,
    userId: string,
    type: WalletTransactionType,
    relatedBookingId: string,
  ): boolean {
    return existingTransactions.some(
      (tx) =>
        tx.userId === userId &&
        tx.type === type &&
        tx.relatedBookingId === relatedBookingId,
    );
  },

  recordTransaction(
    existingTransactions: ReadonlyArray<WalletTransaction>,
    input: CreateTransactionInput,
  ): TransactionServiceResult {
    if (!input.walletId.trim() || !input.userId.trim() || !input.relatedBookingId.trim()) {
      return { ok: false, error: 'Transaction requires valid wallet, member, and booking IDs.' };
    }

    if (!Number.isInteger(input.amount) || input.amount === 0) {
      return { ok: false, error: 'Transaction credit amount must be a non-zero whole number.' };
    }

    if (!Number.isInteger(input.balanceAfter) || input.balanceAfter < 0) {
      return { ok: false, error: 'Resulting wallet balance must be a non-negative whole number.' };
    }

    if (
      this.hasDuplicateTransaction(
        existingTransactions,
        input.userId,
        input.type,
        input.relatedBookingId,
      )
    ) {
      return {
        ok: false,
        error: 'Duplicate transaction detected for this booking and transaction type.',
      };
    }

    const transaction: WalletTransaction = {
      id: generateTransactionId(),
      walletId: input.walletId,
      userId: input.userId,
      type: input.type,
      amount: input.amount,
      balanceAfter: input.balanceAfter,
      relatedBookingId: input.relatedBookingId,
      description: input.description.trim(),
      status: 'settled',
      createdAt: input.createdAt ?? new Date().toISOString(),
    };

    return {
      ok: true,
      transaction,
      nextTransactions: [transaction, ...existingTransactions],
    };
  },

  getTransactionsForMember(
    transactions: ReadonlyArray<WalletTransaction>,
    userId: string,
  ): WalletTransaction[] {
    return transactions
      .filter((tx) => tx.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
};
