import axios, { InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ErrorHandler from '../utils/ErrorHandler';

import EnvironmentManager from '../config/environment';

const API_BASE_URL = EnvironmentManager.getConfig().apiUrl;
const API_TIMEOUT = 10000;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: API_TIMEOUT,
});

// ==========================
// REQUEST INTERCEPTOR
// ==========================
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem('auth_token');

      // Skip attaching token for login and register
      const isAuthRoute =
        config.url?.includes('/auth/login') ||
        config.url?.includes('/auth/register');

      if (token && token.trim().length > 0 && !isAuthRoute) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      const fullUrl = `${config.baseURL}${config.url}`;
      console.log('🌐 FULL API REQUEST URL:', fullUrl);
      console.log('🔧 Request Config:', {
        method: config.method?.toUpperCase(),
        url: config.url,
        hasAuth: !!config.headers?.Authorization,
        data: config.data,
      });

      return config;
    } catch (error) {
      ErrorHandler.logError(error, 'API Request Interceptor');
      return config;
    }
  },
  (error) => {
    ErrorHandler.logError(error, 'API Request Interceptor');
    return Promise.reject(error);
  }
);

// ==========================
// RESPONSE INTERCEPTOR
// ==========================
api.interceptors.response.use(
  (response) => {
    console.log('✅ API Response:', response.status, response.config.url);
    return response;
  },
  async (error) => {
    const originalRequest = error.config || {};
    const status = error.response?.status;

    ErrorHandler.logError(error, 'API Response Interceptor');

    if (status === 401 && !originalRequest._retry) {
      console.warn('⚠️ 401 Unauthorized - clearing auth token');
      await clearAuthToken();
      originalRequest._retry = true;
    }

    return Promise.reject(error);
  }
);

// ==========================
// AUTH TOKEN HELPERS
// ==========================
export const setAuthToken = async (token: string) => {
  if (!token) return;
  try {
    await AsyncStorage.setItem('auth_token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    console.log('✅ Auth token set and stored');
  } catch (error) {
    ErrorHandler.logError(error, 'Token Storage');
  }
};

export const clearAuthToken = async () => {
  try {
    await AsyncStorage.removeItem('auth_token');
    delete api.defaults.headers.common['Authorization'];
    console.log('✅ Auth token cleared and removed');
  } catch (error) {
    ErrorHandler.logError(error, 'Token Clearing');
  }
};

// ==========================
// SIMPLE TEST FUNCTION
// ==========================
export const testApiConnection = async () => {
  try {
    const res = await api.get('/products');
    console.log('🚀 API Test Success:', res.data);
  } catch (err) {
    console.error('❌ API Test Failed:', err);
  }
};

export default api;
