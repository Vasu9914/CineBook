import { apiClient } from './axiosInstances';

export const notificationApi = {
  getUserNotifications: async (userId = 1, page = 0, size = 20) =>
    (await apiClient.get(`/api/notifications/me?userId=${userId}&page=${page}&size=${size}`)).data,

  markAsRead: async (notificationId) =>
    (await apiClient.patch(`/api/notifications/${notificationId}/read`)).data,

  markAllAsRead: async (userId = 1) =>
    (await apiClient.patch(`/api/notifications/read-all?userId=${userId}`)).data,
};
