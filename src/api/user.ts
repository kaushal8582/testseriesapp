import { apiClient } from './client';
import { User, PerformanceSummary, TestAttempt, ApiResponse, PaginatedResponse } from '../types';

/**
 * Get user profile
 */
export const getUserProfile = async (): Promise<User> => {
  try {
    const response = await apiClient.get<ApiResponse<{ user: User }>>('/users/profile');
    return response.data.data.user;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch profile');
  }
};

/**
 * Update user profile (with image upload support)
 */
export const updateProfileWithImage = async (formData: FormData): Promise<User> => {
  try {
    const response = await apiClient.put<ApiResponse<{ user: User }>>('/users/profile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data.user;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to update profile');
  }
};

/**
 * Update user profile
 */
export const updateProfile = async (data: {
  name?: string;
  phone?: string;
  profilePicture?: string;
  examPreference?: {
    examIds?: string[];
    primaryExamId?: string;
  };
}): Promise<User> => {
  try {
    const response = await apiClient.put<ApiResponse<{ user: User }>>('/users/profile', data);
    return response.data.data.user;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to update profile');
  }
};

/**
 * Get user test attempts
 */
export const getUserTestAttempts = async (params?: {
  page?: number;
  limit?: number;
  status?: string;
  attemptType?: 'normal' | 'quiz' | 'all';
}): Promise<{ attempts: TestAttempt[]; pagination: any }> => {
  try {
    const response = await apiClient.get<ApiResponse<{ attempts: TestAttempt[]; pagination: any }>>(
      '/users/test-attempts',
      { params }
    );
    // Backend returns { success: true, data: { attempts: [...], pagination: {...} } }
    return response.data.data || { attempts: [], pagination: {} };
  } catch (error: any) {
    console.error('Failed to fetch test attempts:', error);
    // Return empty data instead of throwing
    return { attempts: [], pagination: {} };
  }
};

/**
 * Get user performance summary
 */
export const getUserPerformance = async (): Promise<PerformanceSummary | null> => {
  try {
    const response = await apiClient.get<ApiResponse<{ performance: PerformanceSummary }>>(
      '/users/performance'
    );
    return response.data.data.performance || null;
  } catch (error: any) {
    console.error('Failed to fetch performance:', error);
    // Return null instead of throwing to prevent crashes
    return null;
  }
};

/**
 * Get user study streak and daily goal progress
 */
export const getUserStudyStreak = async (): Promise<{
  currentStreak: number;
  longestStreak: number;
  dailyGoal: number;
  completedToday: number;
  lastActivityDate: string | null;
}> => {
  try {
    const response = await apiClient.get<ApiResponse<{ streak: any }>>('/users/study-streak');
    return response.data.data.streak || {
      currentStreak: 0,
      longestStreak: 0,
      dailyGoal: 5,
      completedToday: 0,
      lastActivityDate: null,
    };
  } catch (error: any) {
    // Return default values on error instead of throwing
    console.error('Failed to fetch study streak:', error);
    return {
      currentStreak: 0,
      longestStreak: 0,
      dailyGoal: 5,
      completedToday: 0,
      lastActivityDate: null,
    };
  }
};

/**
 * Get transaction history for XP and Coins
 */
export const getTransactionHistory = async (params?: {
  type?: 'all' | 'xp' | 'coins';
  page?: number;
  limit?: number;
}): Promise<{
  transactions: Array<{
    type: 'xp' | 'coins';
    amount: number;
    source: string;
    sourceId: string;
    sourceName: string;
    examName: string;
    isDailyChallenge: boolean;
    dailyChallengeName: string | null;
    bonuses: {
      base?: number;
      score?: number;
      accuracy?: number;
      streak?: number;
      speed?: number;
      perfect?: number;
      firstAttempt?: number;
      level?: number;
    };
    timestamp: string;
    testScore?: number;
    testAccuracy?: number;
  }>;
  totals: {
    totalXP: number;
    totalCoinsEarned: number;
    currentCoins: number;
    calculatedXP: number;
    calculatedCoins: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}> => {
  try {
    const response = await apiClient.get<ApiResponse<{
      transactions: any[];
      totals: any;
      pagination: any;
    }>>('/users/transaction-history', { params });
    return response.data.data;
  } catch (error: any) {
    console.error('Failed to fetch transaction history:', error);
    throw new Error(error.message || 'Failed to fetch transaction history');
  }
};
