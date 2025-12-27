import { apiClient } from './client';
import { ApiResponse } from '../types';
import { PromoCode } from '../types/subscription';

/**
 * Validate promo code
 */
export const validatePromoCode = async (code: string, planId: string, amount: number): Promise<{ discount: number; finalAmount: number; promoCode: PromoCode }> => {
  try {
    const response = await apiClient.post<ApiResponse<{ discount: number; finalAmount: number; promoCode: PromoCode }>>('/promo-codes/validate', {
      code,
      planId,
      amount,
    });
    return response.data.data;
  } catch (error: any) {
    throw new Error(error.message || 'Invalid promo code');
  }
};

