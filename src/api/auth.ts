import { apiClient } from './client';
import { AuthResponse, LoginFormData, RegisterFormData, User } from '../types';
import { ApiResponse } from '../types';

/**
 * Register a new user
 */
export const register = async (data: RegisterFormData): Promise<AuthResponse> => {
  try {
    const response = await apiClient.post<ApiResponse<AuthResponse['data']>>('/auth/register', data);
    return {
      success: response.data.success,
      message: response.data.message || 'Registration successful',
      data: response.data.data,
    };
  } catch (error: any) {
    throw new Error(error.message || 'Registration failed');
  }
};

/**
 * Login user
 */
export const login = async (data: LoginFormData): Promise<AuthResponse> => {
  try {
    const response = await apiClient.post<ApiResponse<AuthResponse['data']>>('/auth/login', data);
    return {
      success: response.data.success,
      message: response.data.message || 'Login successful',
      data: response.data.data,
    };
  } catch (error: any) {
    throw new Error(error.message || 'Login failed');
  }
};

/**
 * Get current user
 */
export const getCurrentUser = async (): Promise<User> => {
  try {
    const response = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me');
    return response.data.data.user;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get user');
  }
};

