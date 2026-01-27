import axios, { AxiosInstance, AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { API_BASE_URL } from '../constants';
import { getAuthToken, clearAuthData } from '../utils/storage';

/**
 * Create axios instance with default config
 */
const createAxiosInstance = (): AxiosInstance => {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor - Add auth token
  instance.interceptors.request.use(
    async (config) => {
      const token = await getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error: AxiosError) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor - Handle errors with consistent format
  instance.interceptors.response.use(
    (response: AxiosResponse) => {
      return response;
    },
    async (error: AxiosError) => {
      if (error.response) {
        // Handle 401 Unauthorized
        if (error.response.status === 401) {
          await clearAuthData();
          // You can dispatch a logout action here if using Redux
        }

        // Extract error information from response
        const responseData = error.response.data as any;
        const errorMessage = responseData?.error || responseData?.message || 'An error occurred';
        const errorCode = responseData?.errorCode || null;
        const statusCode = error.response.status;

        // Create enhanced error object
        const enhancedError = new Error(errorMessage) as any;
        enhancedError.errorCode = errorCode;
        enhancedError.statusCode = statusCode;
        enhancedError.response = error.response;

        return Promise.reject(enhancedError);
      }

      if (error.request) {
        // Network error - no response received
        const isNetworkError = !error.response && error.request;
        if (isNetworkError) {
          const networkError = new Error(
            'Unable to connect to the server. Please check your internet connection and try again.'
          ) as any;
          networkError.errorCode = 'NETWORK_ERROR';
          networkError.statusCode = 0;
          networkError.isNetworkError = true;
          return Promise.reject(networkError);
        }
        
        const timeoutError = new Error('Request timed out. Please try again.') as any;
        timeoutError.errorCode = 'TIMEOUT';
        timeoutError.statusCode = 0;
        return Promise.reject(timeoutError);
      }

      // Unknown error
      const unknownError = new Error('An unexpected error occurred. Please try again.') as any;
      unknownError.errorCode = 'UNKNOWN_ERROR';
      unknownError.statusCode = 500;
      return Promise.reject(unknownError);
    }
  );

  return instance;
};

export const apiClient = createAxiosInstance();

