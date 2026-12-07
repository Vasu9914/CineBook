import { apiClient } from './axiosInstances';
import { setStoredUser, setToken } from '../utils/tokenUtils';

const parseJwt = (token) => {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

export const authApi = {
  register: async ({ name, fullName, email, password }) => {
    const payload = { name: name || fullName || 'John Doe', email, password };
    const { data } = await apiClient.post('/api/auth/register', payload);
    const token = typeof data === 'string' ? data : (data?.token || data?.jwtToken || data?.accessToken || null);
    const user = { ...data, fullName: data?.name || data?.fullName || payload.name, role: data?.role || 'ADMIN' };
    if (token) {
      setToken(token);
      setStoredUser(user);
      return { token, user };
    }
    try {
      return await authApi.login({ email, password });
    } catch {
      setStoredUser(user);
      return { token: null, user };
    }
  },

  login: async ({ email: inputEmail, password }) => {
    const { data } = await apiClient.post('/api/auth/login', { email: inputEmail, password });
    const token = typeof data === 'string' ? data : (data?.token || data?.jwtToken || data?.accessToken);
    const email = data?.email || inputEmail;
    const decoded = token ? parseJwt(token) : null;
    if (token) setToken(token);

    let user = {
      id: Number(decoded?.userId || decoded?.id || data?.id || 1),
      name: email.split('@')[0],
      fullName: email.split('@')[0],
      email,
      role: 'ADMIN',
    };
    setStoredUser(user);

    try {
      const { data: profile } = await apiClient.get('/api/users/me', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (profile?.id) {
        user = { ...user, ...profile, fullName: profile.name || user.fullName };
        setStoredUser(user);
      }
    } catch (e) {
      console.warn('Profile fetch sync notice:', e.message);
    }

    return { token, user };
  },

  getCurrentUser: async () => {
    const { data } = await apiClient.get('/api/users/me');
    const user = { ...data, fullName: data?.name || data?.fullName || 'User', role: data?.role || 'ADMIN' };
    setStoredUser(user);
    return user;
  },

  updateProfile: async ({ name, fullName }) => {
    const fallbackName = name || fullName;
    const { data } = await apiClient.patch('/api/users/me', { name: fallbackName });
    const updatedUser = { ...data, fullName: data?.name || fallbackName };
    setStoredUser(updatedUser);
    return updatedUser;
  },

  changePassword: async ({ currentPassword, oldPassword, newPassword }) => {
    const { data } = await apiClient.patch('/api/users/me/password', {
      currentPassword: currentPassword || oldPassword,
      newPassword,
    });
    return data || { success: true };
  },
};
