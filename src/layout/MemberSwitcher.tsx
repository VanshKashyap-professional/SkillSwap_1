import { Check, ChevronsUpDown } from 'lucide-react';
import { Dropdown, DropdownItem, DropdownSeparator } from '@/src/components/ui';
import { MemberAvatar } from '@/src/components/shared/MemberAvatar';
import { useApp } from '@/src/context/AppContext';
import { formatCredits } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface MemberSwitcherProps {
  align?: 'left' | 'right';
  compact?: boolean;
}

export function MemberSwitcher({ align = 'left', compact = false }: MemberSwitcherProps) {
  const { activeUser, activeWallet, users, state, switchMember } = useApp();

  const walletByUserId = new Map(state.data.wallets.map((w) => [w.userId, w]));

  return (
    <Dropdown
      align={align}
      widthClass="w-72"
      menuLabel="Switch active demo member"
      className={compact ? '' : 'w-full'}
      trigger={({ isOpen, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className={cn(
            'flex items-center justify-between gap-2 rounded-md border border-zinc-200/90 bg-white px-2.5 py-2 text-left',
            'hover:bg-zinc-50 hover:border-zinc-300 transition-[background-color,border-color] duration-150 cursor-pointer',
            designTokens.focus.ringClass,
            compact ? 'h-9 py-0' : 'w-full',
          )}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <MemberAvatar name={activeUser.name} tone={activeUser.avatarTone} size="sm" />
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-zinc-950 leading-tight">
                {activeUser.name}
              </span>
              {!compact ? (
                <span className="block truncate font-mono text-[11px] text-zinc-500 tabular-nums leading-tight mt-0.5">
                  {activeUser.rollNumber} · {formatCredits(activeWallet.availableCredits)}
                </span>
              ) : null}
            </span>
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
        </button>
      )}
    >
      {({ close }) => (
        <div>
          <div className="px-3 py-2">
            <p className="text-xs font-medium text-zinc-900">Switch Demo Member</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Preview individual credit wallets and peer sessions
            </p>
          </div>
          <DropdownSeparator />
          <div className="max-h-72 overflow-y-auto py-0.5">
            {users.map((member) => {
              const isSelected = member.id === activeUser.id;
              const wallet = walletByUserId.get(member.id);
              const credits = wallet?.availableCredits ?? 10;

              return (
                <DropdownItem
                  key={member.id}
                  active={isSelected}
                  onClick={() => {
                    switchMember(member.id);
                    close();
                  }}
                  className="py-2"
                >
                  <MemberAvatar name={member.name} tone={member.avatarTone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-zinc-950">
                        {member.name}
                      </span>
                      {member.isProjectOwner ? (
                        <span className="text-[10px] font-medium text-indigo-700 shrink-0">
                          Owner
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate font-mono text-[11px] text-zinc-500 tabular-nums">
                      {member.rollNumber} · {formatCredits(credits)}
                    </p>
                  </div>
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
                  ) : null}
                </DropdownItem>
              );
            })}
          </div>
        </div>
      )}
    </Dropdown>
  );
}
