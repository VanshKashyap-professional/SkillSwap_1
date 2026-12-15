import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  RotateCcw,
  Wallet as WalletIcon,
} from 'lucide-react';
import type { WalletTransactionType } from '@/src/types';
import { Badge, Button, EmptyState, PageHeader, type BadgeVariant } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { useMemberDashboard } from '@/src/hooks/useMemberDashboard';
import { STARTER_CREDITS } from '@/src/data/projectOwner';
import { formatCredits, formatDateTime, formatSignedCredits } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';

const TX_META: Record<
  WalletTransactionType,
  { label: string; variant: BadgeVariant; icon: typeof ArrowUpRight }
> = {
  booking_deduction: {
    label: 'Booking Deduction',
    variant: 'danger',
    icon: ArrowUpRight,
  },
  cancellation_refund: {
    label: 'Cancellation Refund',
    variant: 'info',
    icon: RotateCcw,
  },
  mentor_earning: {
    label: 'Mentor Earning',
    variant: 'success',
    icon: ArrowDownLeft,
  },
};

export function WalletPage() {
  const { navigate } = useApp();
  const { activeUser, activeWallet, memberTransactions } = useMemberDashboard();

  return (
    <div className="space-y-6 ss-animate-page">
      <PageHeader
        title="Credit Wallet"
        description={`Time-credit balance and immutable transaction ledger for ${activeUser.name} (${activeUser.rollNumber}).`}
        meta={
          <span className="font-mono tabular-nums">
            Wallet {activeWallet.id} · Starter allocation {formatCredits(STARTER_CREDITS)}
          </span>
        }
        actions={
          <Button
            variant="primary"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigate('marketplace')}
          >
            Book a Session
          </Button>
        }
      />

      {/* Primary Balance & Summary Strip */}
      <section aria-label="Wallet balance summary">
        <div className="grid grid-cols-1 sm:grid-cols-3 rounded-lg border border-zinc-200/90 bg-white divide-y sm:divide-y-0 sm:divide-x divide-zinc-200/80 overflow-hidden">
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-zinc-500">Current Available Balance</p>
            <p className="mt-2 font-mono text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums leading-tight">
              {formatCredits(activeWallet.availableCredits)}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">
              Starts at {formatCredits(STARTER_CREDITS)} · Never negative
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-zinc-500">Total Credits Earned</p>
            <p className="mt-2 font-mono text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-emerald-700 tabular-nums leading-tight">
              +{formatCredits(activeWallet.lifetimeEarned)}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">From completed mentoring sessions</p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-zinc-500">Total Credits Spent</p>
            <p className="mt-2 font-mono text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-zinc-950 tabular-nums leading-tight">
              {activeWallet.lifetimeSpent > 0 ? '−' : ''}
              {formatCredits(activeWallet.lifetimeSpent)}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">Deducted for booked peer sessions</p>
          </div>
        </div>
      </section>

      {/* Transaction History Ledger */}
      <section aria-labelledby="wallet-ledger-heading">
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <div>
            <h2 id="wallet-ledger-heading" className="text-base font-semibold text-zinc-950">
              Transaction History
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Every booking deduction, cancellation refund, and mentor earning is recorded here.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap shrink-0">
            {memberTransactions.length}{' '}
            {memberTransactions.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {memberTransactions.length === 0 ? (
          <EmptyState
            icon={<WalletIcon className="h-4 w-4" />}
            title="No transactions yet"
            description={`${activeUser.name.split(' ')[0]} currently has the full ${formatCredits(activeWallet.availableCredits)} starter balance. Book a peer session from the Marketplace to record your first transaction.`}
            action={
              <Button variant="secondary" size="sm" onClick={() => navigate('marketplace')}>
                Explore Marketplace
              </Button>
            }
          />
        ) : (
          <>
            {/* Mobile stacked ledger rows (< 768px) — zero horizontal overflow */}
            <div className="md:hidden rounded-lg border border-zinc-200/90 bg-white divide-y divide-zinc-200/75 overflow-hidden">
              {memberTransactions.map((tx) => {
                const meta = TX_META[tx.type];
                const Icon = meta.icon;
                const isPositive = tx.amount > 0;

                return (
                  <div key={tx.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <Badge variant={meta.variant} className="gap-1">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </Badge>
                      <span
                        className={cn(
                          'font-mono text-xs font-semibold tabular-nums whitespace-nowrap',
                          isPositive ? 'text-emerald-700' : 'text-red-700',
                        )}
                      >
                        {formatSignedCredits(tx.amount)}
                      </span>
                    </div>
                    <p className="text-[13px] font-medium text-zinc-900 leading-snug">
                      {tx.description}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-500 tabular-nums pt-0.5">
                      <span>
                        {tx.relatedBookingId} · {formatDateTime(tx.createdAt)}
                      </span>
                      <span className="text-zinc-700">
                        Bal: {formatCredits(tx.balanceAfter)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop & tablet high-density ledger table (>= 768px) */}
            <div className="hidden md:block rounded-lg border border-zinc-200/90 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200/80 bg-zinc-50/75 text-xs font-medium text-zinc-500">
                      <th className="py-2.5 px-4 font-medium">Type</th>
                      <th className="py-2.5 px-4 font-medium">Description</th>
                      <th className="py-2.5 px-4 font-medium">Booking Ref</th>
                      <th className="py-2.5 px-4 font-medium">Date</th>
                      <th className="py-2.5 px-4 text-right font-medium">Amount</th>
                      <th className="py-2.5 px-4 text-right font-medium">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/70 text-sm">
                    {memberTransactions.map((tx) => {
                      const meta = TX_META[tx.type];
                      const Icon = meta.icon;
                      const isPositive = tx.amount > 0;

                      return (
                        <tr key={tx.id} className="hover:bg-zinc-50/70 transition-colors duration-150">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge variant={meta.variant} className="gap-1">
                              <Icon className="h-3 w-3" aria-hidden="true" />
                              <span>{meta.label}</span>
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-[13px] font-medium text-zinc-900 min-w-[220px]">
                            {tx.description}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                            {tx.relatedBookingId}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                            {formatDateTime(tx.createdAt)}
                          </td>
                          <td
                            className={cn(
                              'py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap',
                              isPositive ? 'text-emerald-700' : 'text-red-700',
                            )}
                          >
                            {formatSignedCredits(tx.amount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-zinc-700 tabular-nums whitespace-nowrap">
                            {formatCredits(tx.balanceAfter)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
