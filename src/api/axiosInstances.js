import axios from 'axios';
import { getStoredUser, getToken } from '../utils/tokenUtils';

export const API_GATEWAY_URL = 'http://localhost:8080';

export const apiClient = axios.create({
  baseURL: API_GATEWAY_URL,
  timeout: 5000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;

    const user = getStoredUser();
    if (user?.id) config.headers['X-User-Id'] = user.id;

    console.log(`🚀 [HTTP] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`, config.data || '');
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.warn(`⚠️ [HTTP Error] ${error.message} (${error.config?.url})`);
    return Promise.reject(error);
  }
);

export const unwrapList = (raw) => (Array.isArray(raw) ? raw : raw?.content || []);

export const mapListResponse = (raw, mapper) => {
  if (Array.isArray(raw)) return raw.map(mapper);
  if (raw && Array.isArray(raw.content)) return { ...raw, content: raw.content.map(mapper) };
  return raw;
};
