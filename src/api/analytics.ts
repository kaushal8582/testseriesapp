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

export interface UserRankData {
  rank: number;
  score: number;
  totalMarks: number;
  accuracy: number;
  timeTaken: number;
  percentile: number;
  totalParticipants: number;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  userRank?: UserRankData | null; // User's rank data if available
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
    let leaderboardData: LeaderboardResponse;
    if (response.data?.data) {
      leaderboardData = response.data.data;
    } else if (response.data?.leaderboard) {
      leaderboardData = response.data;
    } else {
      leaderboardData = response.data;
    }

    // Ensure leaderboard entries have user object (handle both formats)
    if (leaderboardData.leaderboard) {
      leaderboardData.leaderboard = leaderboardData.leaderboard.map((entry: any) => {
        // If entry has flat structure, transform to nested
        if (entry.name && !entry.user) {
          return {
            ...entry,
            user: {
              _id: entry.userId || entry.user?._id || '',
              name: entry.name,
              email: entry.email || '',
            },
          };
        }
        // If entry already has user object, ensure it's properly structured
        if (entry.user && typeof entry.user === 'object') {
          return entry;
        }
        // Fallback: create user object from available data
        return {
          ...entry,
          user: {
            _id: entry.userId || entry.user?._id || '',
            name: entry.user?.name || entry.name || 'Unknown User',
            email: entry.user?.email || entry.email || '',
          },
        };
      });
    }

    return leaderboardData;
  } catch (error: any) {
    console.error('Failed to fetch leaderboard:', error);
    console.error('Error details:', error.response?.data || error.message);
    // Return empty leaderboard instead of throwing
    return {
      leaderboard: [],
      pagination: {
        page: 1,
        limit: 50,
        total: 0,
        pages: 0,
      },
      userRank: null,
    };
  }
};

