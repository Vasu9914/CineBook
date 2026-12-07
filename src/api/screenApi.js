import { apiClient } from './axiosInstances';

export const screenApi = {
  getScreenById: async (id) => (await apiClient.get(`/api/screens/${id}`)).data,

  getScreenSeats: async (screenId) => (await apiClient.get(`/api/screens/${screenId}/seats`)).data,

  addSeatsToScreen: async (screenId, seatConfig) =>
    (await apiClient.post(`/api/screens/${screenId}/seats`, seatConfig)).data,
};
