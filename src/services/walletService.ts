import type { Wallet, WalletTransaction } from '@/src/types';
import { STARTER_CREDITS } from '@/src/data/projectOwner';
import { transactionService } from './transactionService';

export interface WalletMutationInput {
  userId: string;
  amount: number;
  relatedBookingId: string;
  description: string;
  timestampIso?: string;
}

export interface WalletMutationSuccess {
  ok: true;
  wallet: Wallet;
  transaction: WalletTransaction;
  nextWallets: Wallet[];
  nextTransactions: WalletTransaction[];
}

export interface WalletMutationFailure {
  ok: false;
  error: string;
}

export type WalletMutationResult = WalletMutationSuccess | WalletMutationFailure;

export const walletService = {
  getWalletForMember(wallets: ReadonlyArray<Wallet>, userId: string): Wallet | undefined {
    return wallets.find((w) => w.userId === userId);
  },

  /**
   * Verifies that a member's wallet balance reconciles cleanly with STARTER_CREDITS + ledger delta.
   */
  reconcileMemberBalance(
    wallet: Wallet,
    transactions: ReadonlyArray<WalletTransaction>,
  ): { isConsistent: boolean; expectedBalance: number } {
    const memberTxs = transactions.filter((tx) => tx.userId === wallet.userId);
    const ledgerDelta = memberTxs.reduce((sum, tx) => sum + tx.amount, 0);
    const expectedBalance = STARTER_CREDITS + ledgerDelta;
    return {
      isConsistent: wallet.availableCredits === expectedBalance && wallet.availableCredits >= 0,
      expectedBalance,
    };
  },

  /**
   * Atomically deducts credits for a booking and appends a matching booking_deduction ledger entry.
   * Never allows negative balances or duplicate deductions.
   */
  deductCreditsForBooking(
    wallets: ReadonlyArray<Wallet>,
    transactions: ReadonlyArray<WalletTransaction>,
    input: WalletMutationInput,
  ): WalletMutationResult {
    const { userId, amount, relatedBookingId, description } = input;
    const nowIso = input.timestampIso ?? new Date().toISOString();

    if (!Number.isInteger(amount) || amount <= 0) {
      return { ok: false, error: 'Deduction amount must be a positive whole number.' };
    }

    const wallet = wallets.find((w) => w.userId === userId);
    if (!wallet) {
      return { ok: false, error: 'Wallet not found for the specified member.' };
    }

    const nextAvailable = wallet.availableCredits - amount;
    if (nextAvailable < 0) {
      return {
        ok: false,
        error: `Insufficient credits. Available balance (${wallet.availableCredits} cr) cannot go negative.`,
      };
    }

    const txResult = transactionService.recordTransaction(transactions, {
      walletId: wallet.id,
      userId,
      type: 'booking_deduction',
      amount: -amount,
      balanceAfter: nextAvailable,
      relatedBookingId,
      description,
      createdAt: nowIso,
    });

    if (!txResult.ok) {
      return { ok: false, error: txResult.error };
    }

    const updatedWallet: Wallet = {
      ...wallet,
      availableCredits: nextAvailable,
      lifetimeSpent: wallet.lifetimeSpent + amount,
      updatedAt: nowIso,
    };

    const nextWallets = wallets.map((w) => (w.id === wallet.id ? updatedWallet : w));

    return {
      ok: true,
      wallet: updatedWallet,
      transaction: txResult.transaction,
      nextWallets,
      nextTransactions: txResult.nextTransactions,
    };
  },

  /**
   * Credits a learner's wallet with a cancellation refund and records a cancellation_refund ledger entry.
   * Must only be called when refund amount > 0.
   */
  creditCancellationRefund(
    wallets: ReadonlyArray<Wallet>,
    transactions: ReadonlyArray<WalletTransaction>,
    input: WalletMutationInput,
  ): WalletMutationResult {
    const { userId, amount, relatedBookingId, description } = input;
    const nowIso = input.timestampIso ?? new Date().toISOString();

    if (!Number.isInteger(amount) || amount <= 0) {
      return {
        ok: false,
        error: 'Refund amount must be a positive whole number to create a ledger entry.',
      };
    }

    const wallet = wallets.find((w) => w.userId === userId);
    if (!wallet) {
      return { ok: false, error: 'Learner wallet not found.' };
    }

    const nextAvailable = wallet.availableCredits + amount;

    const txResult = transactionService.recordTransaction(transactions, {
      walletId: wallet.id,
      userId,
      type: 'cancellation_refund',
      amount,
      balanceAfter: nextAvailable,
      relatedBookingId,
      description,
      createdAt: nowIso,
    });

    if (!txResult.ok) {
      return { ok: false, error: txResult.error };
    }

    const updatedWallet: Wallet = {
      ...wallet,
      availableCredits: nextAvailable,
      lifetimeSpent: Math.max(0, wallet.lifetimeSpent - amount),
      updatedAt: nowIso,
    };

    const nextWallets = wallets.map((w) => (w.id === wallet.id ? updatedWallet : w));

    return {
      ok: true,
      wallet: updatedWallet,
      transaction: txResult.transaction,
      nextWallets,
      nextTransactions: txResult.nextTransactions,
    };
  },

  /**
   * Credits a mentor's wallet upon session completion and creates exactly one mentor_earning ledger entry.
   */
  creditMentorEarning(
    wallets: ReadonlyArray<Wallet>,
    transactions: ReadonlyArray<WalletTransaction>,
    input: WalletMutationInput,
  ): WalletMutationResult {
    const { userId, amount, relatedBookingId, description } = input;
    const nowIso = input.timestampIso ?? new Date().toISOString();

    if (!Number.isInteger(amount) || amount <= 0) {
      return { ok: false, error: 'Mentor earning amount must be a positive whole number.' };
    }

    const wallet = wallets.find((w) => w.userId === userId);
    if (!wallet) {
      return { ok: false, error: 'Mentor wallet not found.' };
    }

    const nextAvailable = wallet.availableCredits + amount;

    const txResult = transactionService.recordTransaction(transactions, {
      walletId: wallet.id,
      userId,
      type: 'mentor_earning',
      amount,
      balanceAfter: nextAvailable,
      relatedBookingId,
      description,
      createdAt: nowIso,
    });

    if (!txResult.ok) {
      return { ok: false, error: txResult.error };
    }

    const updatedWallet: Wallet = {
      ...wallet,
      availableCredits: nextAvailable,
      lifetimeEarned: wallet.lifetimeEarned + amount,
      updatedAt: nowIso,
    };

    const nextWallets = wallets.map((w) => (w.id === wallet.id ? updatedWallet : w));

    return {
      ok: true,
      wallet: updatedWallet,
      transaction: txResult.transaction,
      nextWallets,
      nextTransactions: txResult.nextTransactions,
    };
  },
};
