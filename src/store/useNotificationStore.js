import { create } from 'zustand';
import { notificationApi } from '../api/notificationApi';
import { unwrapList } from '../api/axiosInstances';

const normalizeNotification = (n) => {
  let title = n.title;
  let message = n.message;
  let type = n.type || 'INFO';

  if (!title) {
    const ref = n.bookingReference ? `(${n.bookingReference})` : '';
    if (n.eventId?.includes('payment-success') || n.status === 'DELIVERED' || n.status === 'SENT') {
      title = 'Payment Confirmed & Tickets Sent';
      message = message || `Your booking ${ref} has been confirmed. Confirmation sent via ${n.channel || 'EMAIL'} to ${n.recipient || 'your registered email'}.`;
      type = 'SUCCESS';
    } else if (n.eventId?.includes('booking-cancel')) {
      title = 'Booking Cancelled';
      message = message || `Your booking reservation ${ref} has been cancelled.`;
      type = 'WARNING';
    } else {
      title = 'Booking Notification';
      message = message || `Notification for booking ref: ${n.bookingReference || n.id}`;
    }
  }

  return {
    ...n,
    read: n.status === 'READ' || n.read === true,
    title,
    message,
    type,
    timestamp: n.createdAt || n.sentAt || n.timestamp || new Date().toISOString(),
  };
};

const countUnread = (list) => list.filter((n) => !n.read).length;

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async (userId = 1) => {
    set({ isLoading: true });
    try {
      const data = await notificationApi.getUserNotifications(userId);
      const list = unwrapList(data).map(normalizeNotification);
      set({ notifications: list, unreadCount: countUnread(list), isLoading: false });
    } catch (err) {
      console.warn('Error fetching notifications:', err.message);
      set({ isLoading: false });
    }
  },

  markAsRead: async (notificationId) => {
    try {
      await notificationApi.markAsRead(notificationId);
      const updated = get().notifications.map((n) =>
        String(n.id) === String(notificationId) ? { ...n, read: true } : n
      );
      set({ notifications: updated, unreadCount: countUnread(updated) });
    } catch (err) {
      console.warn('Error marking notification as read:', err.message);
    }
  },

  markAllAsRead: async (userId = 99) => {
    try {
      await notificationApi.markAllAsRead(userId);
      set({ notifications: get().notifications.map((n) => ({ ...n, read: true })), unreadCount: 0 });
    } catch (err) {
      console.warn('Error marking all notifications as read:', err.message);
    }
  },
}));
