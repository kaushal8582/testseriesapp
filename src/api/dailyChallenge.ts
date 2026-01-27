import { apiClient } from './client';
import { ApiResponse } from '../types';

export interface DailyChallenge {
  _id: string;
  date: string;
  challengeType: 'daily_test' | 'accuracy' | 'speed' | 'category_focus' | 'streak';
  title: string;
  description: string;
  target: number;
  targetCategory?: string;
  targetTest?: {
    _id: string;
    testName: string;
  };
  reward: {
    xp: number;
    coins: number;
  };
  progress?: number;
  progressPercentage?: number;
  isCompleted?: boolean;
  rewardClaimed?: boolean;
  examIds?: Array<{
    _id: string;
    title: string;
  }>;
  participantsCount: number;
  completionsCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Get today's daily challenges
 */
export const getTodayChallenges = async (): Promise<DailyChallenge[]> => {
  try {
    const response = await apiClient.get<ApiResponse<DailyChallenge[]>>('/daily-challenges');
    return response.data.data || [];
  } catch (error: any) {
    console.error('Failed to fetch daily challenges:', error);
    return [];
  }
};

/**
 * Claim challenge reward
 */
export const claimChallengeReward = async (challengeId: string): Promise<any> => {
  try {
    const response = await apiClient.post<ApiResponse<any>>(
      `/daily-challenges/${challengeId}/claim`
    );
    return response.data.data;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to claim reward');
  }
};
