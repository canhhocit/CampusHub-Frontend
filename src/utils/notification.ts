import type { NotificationResponse } from '../types/notification';

export function getNotificationPath(notification: NotificationResponse): string | null {
  switch (notification.referenceType) {
    case 'ORDER':
      return notification.referenceId != null ? `/orders/${notification.referenceId}` : null;
    case 'PRODUCT':
      return notification.referenceId != null ? `/marketplace/${notification.referenceId}` : null;
    case 'WALLET':
      return '/wallet';
    case 'IDENTITY':
      return '/verify-identity';
    default:
      return null;
  }
}
