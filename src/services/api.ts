import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EnvironmentManager from '../config/environment';
import ErrorHandler from '../utils/ErrorHandler';
import { Platform } from 'react-native';

// Get dynamic environment configuration
const envConfig = EnvironmentManager.getConfig();
const API_BASE_URL = envConfig.apiUrl;

// Debug: Log the actual API URL being used
console.log('🔗 API Base URL:', API_BASE_URL);
console.log('🔗 Environment Config:', envConfig);

// Alternative URLs to try if the main one fails (only for development)
const FALLBACK_URLS = envConfig.environment === 'development' ? [
  'http://localhost:8000/api/v1',       // PRIMARY for web development (better CORS)
  'http://127.0.0.1:8000/api/v1',       // Localhost IP alternative
  'http://192.168.254.108:8000/api/v1', // Previous IP
  'http://10.0.2.2:8000/api/v1',        // Android emulator default
  'http://192.168.1.100:8000/api/v1',
  'http://192.168.0.100:8000/api/v1',
  'http://192.168.254.107:8000/api/v1', // Alternative machine IP
] : [];

// Ensure the base URL has the correct API prefix
const getCorrectBaseUrl = () => {
  // Fallback URL if environment variable is not set (use localhost for better CORS)
  const fallbackApiUrl = 'http://localhost:8000/api/v1';
  
  if (!API_BASE_URL) {
    console.warn('⚠️ API_BASE_URL is undefined, using fallback API URL');
    return fallbackApiUrl;
  }
  
  // Use the environment variable as-is (trust the .env configuration)
  console.log('✅ Using API URL from environment:', API_BASE_URL);
  return API_BASE_URL;
};

const api = axios.create({
  baseURL: getCorrectBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: envConfig.apiTimeout,
});

// Request interceptor to add auth token and debug URLs
api.interceptors.request.use(
  async (config) => {
    try {
      // Development bypass - skip auth for development if no token
      if (envConfig.environment === 'development') {
        const token = await AsyncStorage.getItem('auth_token');
        if (!token) {
          // In development, allow requests without auth token for testing
          console.log('🔓 Development mode: Allowing request without auth token');
          return config;
        }
      }
      
      // Get token from AsyncStorage
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        // Validate token format (basic check for non-empty string)
        if (typeof token === 'string' && token.trim().length > 0) {
          config.headers.Authorization = `Bearer ${token}`;
        } else {
          // Invalid token format, clear it
          console.warn('Invalid token format detected, clearing token');
          await clearAuthToken();
        }
      }
    } catch (error) {
      ErrorHandler.logError(error, 'Token Retrieval');
    }
    
    // CRITICAL: Log the full URL being used
    const fullUrl = `${config.baseURL}${config.url}`;
    console.log('🌐 FULL API REQUEST URL:', fullUrl);
    console.log('🔧 Request Config:', {
      method: config.method?.toUpperCase(),
      baseURL: config.baseURL,
      url: config.url,
      fullUrl: fullUrl,
      hasAuth: !!config.headers.Authorization,
      data: config.data
    });
    
    // CRITICAL: Check if it's hitting web routes instead of API routes
    if (fullUrl.includes('/custom-orders/') && !fullUrl.includes('/api/v1/')) {
      console.error('🚨 CRITICAL ERROR: Mobile app is hitting WEB ROUTES instead of API routes!', {
        fullUrl: fullUrl,
        problem: 'This will cause 403 Forbidden errors',
        solution: 'The URL must include /api/v1/ prefix'
      });
    }
    
    return config;
  },
  (error) => {
    ErrorHandler.logError(error, 'API Request');
    return Promise.reject(error);
  }
);

// Consolidated response interceptor: logging, auth, and fallback handling
api.interceptors.response.use(
  (response) => {
    if (envConfig.enableLogging) {
      console.log('API Response:', response.status, response.config.url);
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config || {};
    const status = error.response?.status;
    
    // Prevent infinite loops
    if (originalRequest._handled) {
      return Promise.reject(error);
    }
    originalRequest._handled = true;
    
    ErrorHandler.logError(error, 'API Response');
    
    // Authentication failures
    if (status === 401) {
      await clearAuthToken();
      return Promise.reject(error);
    }
    
    // Network/permission issues -> try development fallbacks
    const isNetworkIssue =
      status === 0 ||
      error.code === 'NETWORK_ERROR' ||
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNABORTED' ||
      (typeof error.message === 'string' && (error.message.includes('Network Error') || error.message.includes('timeout')));

    if ((status === 403 || isNetworkIssue) && !originalRequest._triedFallbacks && FALLBACK_URLS.length > 0) {
      originalRequest._triedFallbacks = true;
      console.log('🔄 Main API failed, trying fallback URLs...');
      
      for (const fallbackUrl of FALLBACK_URLS) {
        try {
          console.log('Trying fallback URL:', fallbackUrl);
          const fallbackApi = axios.create({
            baseURL: fallbackUrl,
            headers: originalRequest.headers,
            timeout: 10000,
          });
          
          const response = await fallbackApi.request(originalRequest);
          console.log('✅ Fallback successful with:', fallbackUrl);
          // Update the base URL for future requests
          api.defaults.baseURL = fallbackUrl;
          return response;
        } catch (fallbackError) {
          ErrorHandler.logError(fallbackError, `Fallback URL: ${fallbackUrl}`);
          continue;
        }
      }
    }
    
    return Promise.reject(error);
  }
);

// Helper function to set token globally
export const setAuthToken = async (token: string) => {
  try {
    // Store in AsyncStorage
    await AsyncStorage.setItem('auth_token', token);
    // Set in axios defaults
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    console.log('Auth token set and stored');
  } catch (error) {
    ErrorHandler.logError(error, 'Token Storage');
  }
};

// Helper function to clear token
export const clearAuthToken = async () => {
  try {
    // Remove from AsyncStorage
    await AsyncStorage.removeItem('auth_token');
    // Remove from axios defaults
    delete api.defaults.headers.common['Authorization'];
    console.log('Auth token cleared and removed');
  } catch (error) {
    ErrorHandler.logError(error, 'Token Clearing');
  }
};

// Response interceptor to handle errors and try fallback URLs
// Removed duplicate interceptor above by consolidating into one

// Initialize API connection with automatic URL detection (disabled for cleaner console)
export const initializeApi = async (): Promise<void> => {
  // Skip automatic URL detection to reduce console noise when backend is not running
  // Users can manually set EXPO_PUBLIC_API_URL if needed
  if (envConfig.environment === 'development' && envConfig.enableLogging) {
    console.log('🔧 API initialization skipped - use EXPO_PUBLIC_API_URL to set custom endpoint');
  }
};

export default api;
