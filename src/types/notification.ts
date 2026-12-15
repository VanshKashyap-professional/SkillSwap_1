export type NotificationKind = 'session' | 'credit' | 'mentor' | 'system';

export interface Notification {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
