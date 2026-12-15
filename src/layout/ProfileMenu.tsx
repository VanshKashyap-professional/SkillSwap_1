import { useRef, useState } from 'react';
import { ChevronDown, RotateCcw, ShieldCheck, User as UserIcon } from 'lucide-react';
import { Button, Dialog, Dropdown, DropdownItem, DropdownSeparator } from '@/src/components/ui';
import { MemberAvatar } from '@/src/components/shared/MemberAvatar';
import { useApp } from '@/src/context/AppContext';
import { PROJECT_OWNER } from '@/src/data/projectOwner';
import { formatCredits, formatShortDate } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export function ProfileMenu() {
  const { activeUser, activeWallet, resetDemoWorkspace } = useApp();
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Dropdown
        align="right"
        widthClass="w-64"
        menuLabel="Member profile menu"
        trigger={({ isOpen, toggle }) => (
          <button
            ref={triggerRef}
            type="button"
            onClick={toggle}
            aria-expanded={isOpen}
            aria-haspopup="menu"
            className={cn(
              'inline-flex items-center gap-2 rounded-md border border-zinc-200/90 bg-white pl-1.5 pr-2.5 h-9',
              'hover:bg-zinc-50 hover:border-zinc-300 transition-[background-color,border-color] duration-150 cursor-pointer',
              designTokens.focus.ringClass,
            )}
          >
            <MemberAvatar name={activeUser.name} tone={activeUser.avatarTone} size="sm" />
            <span className="hidden sm:inline text-xs font-medium text-zinc-900 max-w-[120px] truncate">
              {activeUser.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
          </button>
        )}
      >
        {({ close }) => (
          <div>
            <div className="px-3 py-2.5">
              <p className="text-xs font-semibold text-zinc-950 truncate">{activeUser.name}</p>
              <p className="font-mono text-[11px] text-zinc-500 tabular-nums mt-0.5">
                {activeUser.rollNumber} · {activeUser.institution}
              </p>
              <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                Available balance:{' '}
                <span className="font-mono font-medium text-zinc-900">
                  {formatCredits(activeWallet.availableCredits)}
                </span>
              </p>
            </div>
            <DropdownSeparator />
            <DropdownItem
              onClick={() => {
                triggerRef.current?.focus({ preventScroll: true });
                close();
                setProfileDialogOpen(true);
              }}
            >
              <UserIcon className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>Member profile</span>
            </DropdownItem>
            <DropdownItem
              danger
              onClick={() => {
                triggerRef.current?.focus({ preventScroll: true });
                close();
                setResetDialogOpen(true);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
              <span>Reset local demo data</span>
            </DropdownItem>
            <DropdownSeparator />
            <div className="px-3 py-2 bg-zinc-50/70 rounded-b-lg">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-700">
                <ShieldCheck className="h-3.5 w-3.5 text-zinc-500 shrink-0" aria-hidden="true" />
                <span>Project Owner</span>
              </div>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {PROJECT_OWNER.name} · <span className="font-mono">{PROJECT_OWNER.rollNumber}</span>
              </p>
            </div>
          </div>
        )}
      </Dropdown>

      <Dialog
        open={profileDialogOpen}
        onClose={() => setProfileDialogOpen(false)}
        title="Member Profile"
        description="Student identity and SkillSwap exchange profile."
        footer={
          <Button variant="primary" size="sm" onClick={() => setProfileDialogOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <MemberAvatar name={activeUser.name} tone={activeUser.avatarTone} size="lg" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-950">{activeUser.name}</p>
              <p className="text-xs text-zinc-500">
                {activeUser.program} · {activeUser.year}
              </p>
            </div>
          </div>
          <p className="text-sm text-zinc-600 leading-relaxed">{activeUser.bio}</p>
          <dl className="grid grid-cols-2 gap-3 border-t border-zinc-200/80 pt-4 text-xs">
            <div>
              <dt className="text-zinc-500">Roll Number</dt>
              <dd className="mt-0.5 font-mono font-medium text-zinc-900 tabular-nums">
                {activeUser.rollNumber}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Institution</dt>
              <dd className="mt-0.5 font-medium text-zinc-900">{activeUser.institution}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Email</dt>
              <dd className="mt-0.5 font-medium text-zinc-900 truncate">{activeUser.email}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Joined</dt>
              <dd className="mt-0.5 font-mono text-zinc-900 tabular-nums">
                {formatShortDate(activeUser.joinedAt)}
              </dd>
            </div>
          </dl>
        </div>
      </Dialog>

      <Dialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        title="Reset local demo data?"
        description="This restores the seeded demo members, 10-credit starter balances, offers, bookings, and notifications to their initial state."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setResetDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                resetDemoWorkspace();
                setResetDialogOpen(false);
              }}
            >
              Reset workspace
            </Button>
          </>
        }
      >
        <p className="text-sm text-zinc-600 leading-relaxed">
          All local changes including bookings, wallet transactions, offers, and ratings stored in
          LocalStorage will be cleared and replaced with the default seeded dataset.
        </p>
      </Dialog>
    </>
  );
}
