import { apiClient } from './client';
import { ApiResponse } from '../types';

export interface LeaderboardEntry {
  rank: number;
  userId?: string; // For global/weekly leaderboard
  user?: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  name?: string; // For global/weekly leaderboard
  email?: string; // For global/weekly leaderboard
  level?: number;
  totalXP?: number;
  weeklyXP?: number;
  coins?: number;
  weeklyCoins?: number;
  totalTests?: number;
  testsCompleted?: number;
  streak?: number;
  avatar?: string;
  // For test-specific leaderboard
  score?: number;
  totalMarks?: number;
  accuracy?: number;
  timeTaken?: number;
  submittedAt?: string;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  userRank?: {
    rank: number;
    score: number;
    totalMarks: number;
    accuracy: number;
  };
  userRankData?: {
    rank: number;
    totalParticipants: number;
    percentile: number;
    score: number;
    totalMarks: number;
    accuracy: number;
    timeTaken?: number;
  };
  challenge?: {
    _id: string;
    title: string;
    date: string;
    targetTest?: string;
  };
}

/**
 * Get global leaderboard
 */
export const getGlobalLeaderboard = async (params?: {
  limit?: number;
  offset?: number;
}): Promise<LeaderboardResponse> => {
  try {
    const response = await apiClient.get<ApiResponse<LeaderboardResponse>>(
      '/leaderboard/global',
      { params }
    );
    return response.data.data || { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  } catch (error: any) {
    console.error('Failed to fetch global leaderboard:', error);
    return { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  }
};

/**
 * Get weekly leaderboard
 */
export const getWeeklyLeaderboard = async (params?: {
  limit?: number;
  offset?: number;
}): Promise<LeaderboardResponse> => {
  try {
    const response = await apiClient.get<ApiResponse<LeaderboardResponse>>(
      '/leaderboard/weekly',
      { params }
    );
    return response.data.data || { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  } catch (error: any) {
    console.error('Failed to fetch weekly leaderboard:', error);
    return { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  }
};

/**
 * Get category leaderboard
 */
export const getCategoryLeaderboard = async (
  categoryId: string,
  params?: {
    limit?: number;
    offset?: number;
  }
): Promise<LeaderboardResponse> => {
  try {
    const response = await apiClient.get<ApiResponse<LeaderboardResponse>>(
      `/leaderboard/category/${categoryId}`,
      { params }
    );
    return response.data.data || { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  } catch (error: any) {
    console.error('Failed to fetch category leaderboard:', error);
    return { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  }
};

/**
 * Get user's rank
 */
export const getMyRank = async (type: 'global' | 'weekly' = 'global'): Promise<{
  rank: number;
  score: number;
  totalMarks: number;
  accuracy: number;
  userXP?: number;
  userLevel?: number;
  totalUsers?: number;
  percentile?: number;
} | null> => {
  try {
    const response = await apiClient.get<ApiResponse<{
      rank: number;
      score: number;
      totalMarks: number;
      accuracy: number;
      userXP?: number;
      userLevel?: number;
      totalUsers?: number;
      percentile?: number;
    }>>('/leaderboard/my-rank', { params: { type } });
    return response.data.data || null;
  } catch (error: any) {
    console.error('Failed to fetch user rank:', error);
    return null;
  }
};

/**
 * Get daily challenge leaderboard
 */
export const getDailyChallengeLeaderboard = async (params?: {
  challengeId?: string;
  limit?: number;
  offset?: number;
}): Promise<LeaderboardResponse> => {
  try {
    const response = await apiClient.get<ApiResponse<LeaderboardResponse>>(
      '/leaderboard/daily-challenge',
      { params }
    );
    return response.data.data || { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  } catch (error: any) {
    console.error('Failed to fetch daily challenge leaderboard:', error);
    return { leaderboard: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  }
};
