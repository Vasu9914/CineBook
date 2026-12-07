import { apiClient, mapListResponse } from './axiosInstances';
import { formatTime } from '../utils/dateUtils';

const DEFAULT_POSTER = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80';

export const normalizeShow = (show) => {
  if (!show) return show;

  const movieObj = show.movie || {};
  const screenObj = show.screen || {};
  const theatreObj = screenObj.theatre || show.theatre || {};
  const rawStartTime = show.startTime || '10:00 AM';
  const priceVal = Number(show.price);

  return {
    ...show,
    id: show.id,
    movieId: show.movieId || movieObj.id,
    movieTitle: show.movieTitle || movieObj.title || 'Movie',
    moviePoster: show.moviePoster || movieObj.posterUrl || movieObj.poster || DEFAULT_POSTER,
    movieLanguage: show.movieLanguage || movieObj.language || 'English',
    movieDuration: show.movieDuration || movieObj.durationMinutes || 145,
    theatreId: show.theatreId || theatreObj.id,
    theatreName: show.theatreName || theatreObj.name || 'Cinema',
    theatreAddress: show.theatreAddress || theatreObj.address || '',
    theatreFacilities: show.theatreFacilities || theatreObj.facilities || ['Dolby Atmos', 'Parking'],
    screenId: show.screenId || screenObj.id,
    screenName: show.screenName || screenObj.name || 'Screen 1',
    price: !Number.isNaN(priceVal) && priceVal > 0 ? priceVal : 250,
    date: show.date || (rawStartTime.includes('T') ? rawStartTime.split('T')[0] : '2026-10-10'),
    startTime: formatTime(rawStartTime),
    rawStartTime,
  };
};

export const showApi = {
  getShows: async ({ movieId, theatreId, date, page = 0, size = 20 } = {}) => {
    const params = new URLSearchParams({ page, size });
    if (movieId) params.set('movieId', movieId);
    if (theatreId) params.set('theatreId', theatreId);
    if (date) params.set('dateFrom', `${date}T00:00:00`);

    const { data } = await apiClient.get(`/api/shows?${params}`);
    return mapListResponse(data, normalizeShow);
  },

  getShowById: async (id) => normalizeShow((await apiClient.get(`/api/shows/${id}`)).data),

  createShow: async (showData) => normalizeShow((await apiClient.post('/api/shows', showData)).data),

  updateShow: async (id, showData) => normalizeShow((await apiClient.put(`/api/shows/${id}`, showData)).data),

  updateShowStatus: async (id, status) =>
    normalizeShow((await apiClient.patch(`/api/shows/${id}/status`, { status })).data),

  cancelShow: async (id) => (await apiClient.put(`/api/shows/${id}/cancel`)).data,
};
