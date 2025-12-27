import { apiClient } from './client';
import { SubscriptionPlan, UserSubscription, ApiResponse } from '../types';
import { SubscriptionPlan as PlanType, UserSubscription as SubscriptionType } from '../types/subscription';

/**
 * Get all subscription plans
 */
export const getPlans = async (): Promise<PlanType[]> => {
  try {
    const response = await apiClient.get<ApiResponse<{ plans: PlanType[] }>>('/subscriptions/plans');
    return response.data.data.plans || [];
  } catch (error: any) {
    console.error('Failed to fetch plans:', error);
    return [];
  }
};

/**
 * Get current subscription
 */
export const getCurrentSubscription = async (): Promise<SubscriptionType | null> => {
  try {
    const response = await apiClient.get<ApiResponse<{ subscription: SubscriptionType | null }>>('/subscriptions/current');
    return response.data.data.subscription || null;
  } catch (error: any) {
    console.error('Failed to fetch subscription:', error);
    return null;
  }
};

/**
 * Start trial period
 */
export const startTrial = async (planId: string): Promise<SubscriptionType> => {
  try {
    const response = await apiClient.post<ApiResponse<{ subscription: SubscriptionType }>>('/subscriptions/trial', {
      planId,
    });
    return response.data.data.subscription;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to start trial');
  }
};

/**
 * Cancel subscription
 */
export const cancelSubscription = async (reason?: string): Promise<SubscriptionType> => {
  try {
    const response = await apiClient.put<ApiResponse<{ subscription: SubscriptionType }>>('/subscriptions/cancel', {
      reason,
    });
    return response.data.data.subscription;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to cancel subscription');
  }
};

