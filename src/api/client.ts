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

  // Response interceptor - Handle errors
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

        // Handle other errors
        const errorMessage =
          (error.response.data as any)?.error ||
          (error.response.data as any)?.message ||
          'An error occurred';

        return Promise.reject(new Error(errorMessage));
      }

      if (error.request) {
        // More detailed error message
        const isNetworkError = !error.response && error.request;
        if (isNetworkError) {
          return Promise.reject(
            new Error(
              'Network error. Please check:\n' +
              '1. Backend server is running on port 3000\n' +
              '2. API URL is correct in constants/index.ts\n' +
              '3. For Android emulator, use: http://10.0.2.2:3000/api\n' +
              '4. For physical device, use your computer IP: http://YOUR_IP:3000/api'
            )
          );
        }
        return Promise.reject(new Error('Network error. Please check your connection.'));
      }

      return Promise.reject(error);
    }
  );

  return instance;
};

export const apiClient = createAxiosInstance();

