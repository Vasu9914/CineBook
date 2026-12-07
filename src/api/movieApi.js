import { apiClient, mapListResponse } from './axiosInstances';

const DEFAULT_POSTER = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80';

export const normalizeMovie = (m) => {
  if (!m) return m;
  const posterUrl = m.posterUrl || m.poster || m.imageUrl || DEFAULT_POSTER;
  return {
    ...m,
    posterUrl,
    bannerUrl: m.bannerUrl || posterUrl,
    genre: m.genre || 'General',
    rating: m.rating || 0.0,
  };
};

export const movieApi = {
  getMovies: async (page = 0, size = 20) => {
    const { data } = await apiClient.get(`/api/movies?page=${page}&size=${size}`);
    return mapListResponse(data, normalizeMovie);
  },

  getMovieById: async (id) => {
    const { data } = await apiClient.get(`/api/movies/${id}`);
    return normalizeMovie(data);
  },

  searchMovies: async (keyword, page = 0, size = 20) => {
    const { data } = await apiClient.get(`/api/movies/search?keyword=${encodeURIComponent(keyword)}&page=${page}&size=${size}`);
    return mapListResponse(data, normalizeMovie);
  },

  createMovie: async (movieData) => {
    const { data } = await apiClient.post('/api/movies', movieData);
    return normalizeMovie(data);
  },

  updateMovie: async (id, movieData) => {
    const { data } = await apiClient.put(`/api/movies/${id}`, movieData);
    return normalizeMovie(data);
  },

  deleteMovie: async (id) => (await apiClient.delete(`/api/movies/${id}`)).data,

  updateMovieStatus: async (id, status) => {
    const { data } = await apiClient.patch(`/api/movies/${id}/status`, { status });
    return normalizeMovie(data);
  },
};
