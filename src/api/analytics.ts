import { apiClient } from './client';

export interface LeaderboardEntry {
  rank: number;
  user: {
    _id: string;
    name: string;
    email: string;
  };
  score: number;
  totalMarks: number;
  accuracy: number;
  timeTaken: number;
  submittedAt: string;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

/**
 * Get test leaderboard
 */
export const getTestLeaderboard = async (
  testId: string,
  params?: { page?: number; limit?: number }
): Promise<LeaderboardResponse> => {
  try {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
    const response = await apiClient.get(`/analytics/test/${testId}/leaderboard${queryString}`);
    
    // Handle different response structures
    if (response.data?.data) {
      return response.data.data;
    } else if (response.data?.leaderboard) {
      return response.data;
    } else {
      return response.data;
    }
  } catch (error: any) {
    console.error('Failed to fetch leaderboard:', error);
    // Return empty leaderboard instead of throwing
    return {
      leaderboard: [],
      pagination: {
        page: 1,
        limit: 50,
        total: 0,
        pages: 0,
      },
    };
  }
};

