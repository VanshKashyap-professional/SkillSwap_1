import { Bell, CheckCheck } from 'lucide-react';
import { Dropdown, DropdownSeparator } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { useMemberDashboard } from '@/src/hooks/useMemberDashboard';
import { formatRelativeTime } from '@/src/utils/formatters';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export function NotificationMenu() {
  const { unreadNotificationCount, markNotificationRead, markAllNotificationsRead } = useApp();
  const { memberNotifications } = useMemberDashboard();

  return (
    <Dropdown
      align="right"
      positionClass="right-[-4.5rem] sm:right-0"
      widthClass="w-[min(22rem,calc(100vw-2.25rem))] sm:w-96"
      menuLabel="Notifications"
      trigger={({ isOpen, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          aria-label={
            unreadNotificationCount > 0
              ? `Notifications (${unreadNotificationCount} unread)`
              : 'Notifications'
          }
          className={cn(
            'relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent text-zinc-600',
            'hover:bg-zinc-100 hover:text-zinc-950 transition-colors duration-150 cursor-pointer',
            designTokens.focus.ringClass,
          )}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadNotificationCount > 0 ? (
            <span
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-indigo-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums"
              aria-hidden="true"
            >
              {unreadNotificationCount}
            </span>
          ) : null}
        </button>
      )}
    >
      {({ close }) => (
        <div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <div>
              <p className="text-xs font-semibold text-zinc-950">Notifications</p>
              <p className="text-[11px] text-zinc-500 tabular-nums">
                {unreadNotificationCount} unread
              </p>
            </div>
            {unreadNotificationCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  markAllNotificationsRead();
                  close();
                }}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            ) : null}
          </div>
          <DropdownSeparator />
          {memberNotifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-medium text-zinc-700">No notifications</p>
              <p className="mt-1 text-[11px] text-zinc-500">
                Session confirmations and credit notices will appear here.
              </p>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
              {memberNotifications.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.isRead) {
                        markNotificationRead(item.id);
                      }
                    }}
                    className={cn(
                      'w-full px-3.5 py-2.5 text-left transition-colors duration-120 hover:bg-zinc-50 cursor-pointer',
                      !item.isRead ? 'bg-indigo-50/35' : 'bg-white',
                    )}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={cn(
                          'text-xs leading-snug',
                          !item.isRead ? 'font-semibold text-zinc-950' : 'font-medium text-zinc-700',
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-zinc-400 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-600 leading-relaxed">{item.message}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <span className="capitalize">{item.kind}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.isRead ? 'Read' : 'Unread — click to mark read'}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Dropdown>
  );
}
