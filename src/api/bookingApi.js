import { apiClient, mapListResponse } from './axiosInstances';
import { getStoredUser } from '../utils/tokenUtils';
import { showApi } from './showApi';

const DEFAULT_POSTER = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80';

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export const normalizeSeat = (s, idx = 0) => {
  if (!s) return s;

  const rawId = s.screenSeatId ?? s.id ?? idx + 1;
  let seatNumber = s.seatNumber;
  let rowName = s.rowLabel || s.rowName;
  let columnNumber = s.columnNumber;

  if (typeof rawId === 'string' && /^[A-Z]\d+$/.test(rawId)) {
    seatNumber = rawId;
    rowName = rawId[0];
    columnNumber = parseInt(rawId.slice(1), 10);
  } else {
    const seatIndex = (typeof rawId === 'number' ? rawId : idx + 1) - 1;
    rowName = rowName || ROWS[Math.floor(seatIndex / 10) % ROWS.length];
    columnNumber = columnNumber || (seatIndex % 10) + 1;
    seatNumber = seatNumber || `${rowName}${columnNumber}`;
  }

  return {
    id: s.id || idx + 1,
    screenSeatId: s.screenSeatId || s.id || idx + 1,
    seatNumber,
    rowName,
    columnNumber,
    category: s.seatType || s.category || (rowName >= 'I' ? 'PREMIUM' : 'STANDARD'),
    price: s.price || 150.0,
    status: s.status || 'AVAILABLE',
    reservedUntil: s.reservedUntil || null,
  };
};

const getCurrentUserId = (overrideId) => Number(overrideId || getStoredUser()?.id || 1);

export const bookingApi = {
  getShowSeatsAvailability: async (showId) => {
    const { data } = await apiClient.get(`/api/shows/${showId}/seats`);
    return mapListResponse(data, normalizeSeat);
  },

  holdSeats: async (showId, seatNumbersOrIds) => {
    const seatIds = seatNumbersOrIds.map((s, idx) =>
      typeof s === 'number' ? s : Number(s?.id || s?.screenSeatId || idx + 1)
    );
    const payload = { showId: Number(showId), seatIds, userId: getCurrentUserId() };

    try {
      return (await apiClient.post('/api/bookings/holds', payload)).data;
    } catch {
      return (await apiClient.post(`/api/shows/${showId}/holds`, { seatIds })).data;
    }
  },

  checkHold: async (holdReference) => (await apiClient.get(`/api/bookings/holds/${holdReference}`)).data,

  releaseHold: async (holdReference) => (await apiClient.delete(`/api/bookings/holds/${holdReference}`)).data,

  createBooking: async (bookingData) => {
    let seatIds = Array.isArray(bookingData.seatIds) ? bookingData.seatIds : [];
    if (seatIds.length === 0 && Array.isArray(bookingData.seatNumbers)) {
      seatIds = bookingData.seatNumbers.map((s, idx) => {
        const num = parseInt(String(s).replace(/\D/g, ''), 10);
        return Number.isNaN(num) || num === 0 ? idx + 1 : num;
      });
    }

    const payload = {
      holdReference: bookingData.holdReference || `HOLD-${Date.now()}`,
      showId: Number(bookingData.showId || 1),
      seatIds,
      currency: bookingData.currency || 'INR',
    };
    return (await apiClient.post('/api/bookings', payload)).data;
  },

  getBookingByRef: async (bookingReference) => (await apiClient.get(`/api/bookings/${bookingReference}`)).data,

  getUserBookings: async (userId = 1, page = 0, size = 20) =>
    (await apiClient.get(`/api/bookings/me?page=${page}&size=${size}`, {
      headers: { 'X-User-Id': getCurrentUserId(userId) },
    })).data,

  confirmBooking: async (bookingReference) =>
    (await apiClient.post(`/api/bookings/${bookingReference}/confirm`, {})).data,

  cancelBooking: async (bookingReference) =>
    (await apiClient.post(`/api/bookings/${bookingReference}/cancel`, {})).data || { success: true },

  getBookingSeats: async (bookingReference) =>
    (await apiClient.get(`/api/bookings/${bookingReference}/seats`)).data,

  getShowSeatSummary: async (showId) =>
    (await apiClient.get(`/api/admin/shows/${showId}/seats/summary`)).data,
};

export const enrichBooking = async (b, { fallbackShow, fallbackSeats, bookingRef } = {}) => {
  const ref = bookingRef || b.bookingReference;
  let movieTitle = b.movieTitle || fallbackShow?.movieTitle;
  let moviePoster = b.moviePoster || fallbackShow?.moviePoster;
  let theatreName = b.theatreName || fallbackShow?.theatreName;
  let screenName = b.screenName || fallbackShow?.screenName;
  let showDate = b.showDate || fallbackShow?.date;
  let showTime = b.showTime || fallbackShow?.startTime;
  let seatNumbers = b.seatNumbers || fallbackSeats;

  if (b.showId && (!movieTitle || !theatreName || !showDate)) {
    try {
      const show = await showApi.getShowById(b.showId);
      if (show) {
        movieTitle = show.movieTitle || show.movie?.title || movieTitle;
        moviePoster = show.moviePoster || show.movie?.posterUrl || moviePoster;
        theatreName = show.theatreName || show.screen?.theatre?.name || theatreName;
        screenName = show.screenName || show.screen?.name || screenName;
        showDate = show.date || showDate;
        showTime = show.startTime || showTime;
      }
    } catch {
      console.warn('Could not fetch live show details for booking:', ref || b.showId);
    }
  }

  if (ref && (!Array.isArray(seatNumbers) || seatNumbers.length === 0)) {
    try {
      const seats = await bookingApi.getBookingSeats(ref);
      if (Array.isArray(seats) && seats.length > 0) {
        seatNumbers = seats
          .map((s) => s.seatNumber || `${s.row || ''}${s.column || ''}` || (s.showSeatId ? `Seat #${s.showSeatId}` : `Seat #${s.id}`))
          .filter(Boolean);
      }
    } catch {
      console.warn('Could not fetch live seat details for booking:', ref);
    }
  }

  return {
    ...b,
    totalPrice: b.totalAmount !== undefined ? b.totalAmount : (b.totalPrice || 0),
    movieTitle: movieTitle || (b.showId ? `Show #${b.showId}` : 'Movie Ticket'),
    moviePoster: moviePoster || DEFAULT_POSTER,
    theatreName: theatreName || 'Cinema Multiplex',
    screenName: screenName || 'Screen 1',
    showDate: showDate || (b.createdAt ? b.createdAt.split('T')[0] : ''),
    showTime: showTime || (b.createdAt ? b.createdAt.split('T')[1]?.substring(0, 5) : ''),
    seatNumbers: Array.isArray(seatNumbers) ? seatNumbers : [],
  };
};
