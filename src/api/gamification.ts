import { apiClient } from './client';
import { ApiResponse } from '../types';

export interface Achievement {
  _id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  requirement: {
    type: string;
    value: number;
  };
  reward: {
    xp: number;
    coins: number;
  };
  isActive: boolean;
}

export interface UserAchievement {
  achievementId: string | Achievement;
  unlockedAt: string;
  progress: number;
  isUnlocked: boolean;
}

export interface GamificationStats {
  level: number;
  xp: number;
  totalXP: number;
  coins: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  currentStreak: number;
  longestStreak: number;
}

/**
 * Get user gamification stats
 */
export const getGamificationStats = async (): Promise<GamificationStats> => {
  try {
    const response = await apiClient.get<ApiResponse<GamificationStats>>('/gamification/stats');
    return response.data.data;
  } catch (error: any) {
    console.error('Failed to fetch gamification stats:', error);
    throw new Error(error.message || 'Failed to fetch gamification stats');
  }
};

/**
 * Get user achievements
 */
export const getAchievements = async (): Promise<{
  achievements: Achievement[];
  userAchievements: UserAchievement[];
}> => {
  try {
    const response = await apiClient.get<ApiResponse<{
      achievements: Achievement[];
      userAchievements: UserAchievement[];
    }>>('/gamification/achievements');
    return response.data.data || { achievements: [], userAchievements: [] };
  } catch (error: any) {
    console.error('Failed to fetch achievements:', error);
    return { achievements: [], userAchievements: [] };
  }
};
