import { apiClient } from './client';
import { ApiResponse } from '../types';
import { ReferralStats } from '../types/subscription';

/**
 * Get referral code
 */
export const getReferralCode = async (): Promise<string> => {
  try {
    const response = await apiClient.get<ApiResponse<{ referralCode: string }>>('/referrals/code');
    return response.data.data.referralCode;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch referral code');
  }
};

/**
 * Get referral statistics
 */
export const getReferralStats = async (): Promise<ReferralStats> => {
  try {
    const response = await apiClient.get<ApiResponse<ReferralStats>>('/referrals/stats');
    return response.data.data;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch referral stats');
  }
};

