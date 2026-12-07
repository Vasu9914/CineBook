import { apiClient } from './axiosInstances';

export const theatreApi = {
  getTheatres: async (city = '', page = 0, size = 20) => {
    const params = new URLSearchParams({ page, size });
    if (city) params.set('city', city);
    return (await apiClient.get(`/api/theatres?${params}`)).data;
  },

  getTheatreById: async (id) => (await apiClient.get(`/api/theatres/${id}`)).data,

  createTheatre: async (theatreData) => (await apiClient.post('/api/theatres', theatreData)).data,

  updateTheatre: async (id, theatreData) => (await apiClient.put(`/api/theatres/${id}`, theatreData)).data,

  updateTheatreStatus: async (id, status) => (await apiClient.patch(`/api/theatres/${id}/status`, { status })).data,

  addScreenToTheatre: async (theatreId, screenData) =>
    (await apiClient.post(`/api/theatres/${theatreId}/screens`, screenData)).data,

  getTheatreScreens: async (theatreId, page = 0, size = 20) =>
    (await apiClient.get(`/api/theatres/${theatreId}/screens?page=${page}&size=${size}`)).data,
};
