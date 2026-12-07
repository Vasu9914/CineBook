import { create } from 'zustand';
import { getStoredUser, getToken, removeToken } from '../utils/tokenUtils';
import { authApi } from '../api/authApi';

const runAuthAction = async (set, action, fallbackMessage) => {
  set({ isLoading: true, error: null });
  try {
    return await action();
  } catch (err) {
    const message = err.response?.data?.message || err.message || fallbackMessage;
    set({ error: message, isLoading: false });
    throw new Error(message);
  }
};

export const useAuthStore = create((set) => ({
  user: getStoredUser(),
  token: getToken(),
  isAuthenticated: Boolean(getToken() || getStoredUser()),
  isLoading: false,
  error: null,

  login: (credentials) =>
    runAuthAction(
      set,
      async () => {
        const data = await authApi.login(credentials);
        set({ token: data.token, user: data.user, isAuthenticated: true, isLoading: false });
        return data;
      },
      'Login failed'
    ),

  register: (userData) =>
    runAuthAction(
      set,
      async () => {
        const data = await authApi.register(userData);
        set({ token: data.token, user: data.user, isAuthenticated: true, isLoading: false });
        return data;
      },
      'Registration failed'
    ),

  logout: () => {
    removeToken();
    set({ user: null, token: null, isAuthenticated: false });
  },

  updateProfile: (data) =>
    runAuthAction(
      set,
      async () => {
        const updatedUser = await authApi.updateProfile(data);
        set({ user: updatedUser, isLoading: false });
        return updatedUser;
      },
      'Profile update failed'
    ),

  checkAuth: async () => {
    if (!getToken()) {
      set({ isAuthenticated: false, user: null });
      return;
    }
    try {
      const user = await authApi.getCurrentUser();
      set({ user, isAuthenticated: true });
    } catch (err) {
      console.warn('Check auth failed:', err.message);
    }
  },
}));
