import { apiClient } from './client';
import { ApiResponse } from '../types';
import { Payment, RazorpayOrder, CreatePaymentOrderData } from '../types/subscription';

/**
 * Create payment order
 */
export const createPaymentOrder = async (data: CreatePaymentOrderData): Promise<{ payment: Payment; razorpayOrder: RazorpayOrder }> => {
  try {
    const response = await apiClient.post<ApiResponse<{ payment: Payment; razorpayOrder: RazorpayOrder }>>('/payments/create-order', data);
    return response.data.data;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to create payment order');
  }
};

/**
 * Track payment click
 */
export const trackPaymentClick = async (paymentId: string): Promise<void> => {
  try {
    await apiClient.post('/payments/track-click', { paymentId });
  } catch (error: any) {
    console.error('Failed to track payment click:', error);
    // Don't throw - tracking failure shouldn't block payment
  }
};

/**
 * Get payment history
 */
export const getPaymentHistory = async (): Promise<Payment[]> => {
  try {
    const response = await apiClient.get<ApiResponse<{ payments: Payment[] }>>('/payments/history');
    return response.data.data.payments || [];
  } catch (error: any) {
    console.error('Failed to fetch payment history:', error);
    return [];
  }
};

/**
 * Get payment by ID
 */
export const getPaymentById = async (paymentId: string): Promise<Payment> => {
  try {
    const response = await apiClient.get<ApiResponse<{ payment: Payment }>>(`/payments/${paymentId}`);
    return response.data.data.payment;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch payment');
  }
};

/**
 * Verify payment with Razorpay
 */
export const verifyPayment = async (paymentId: string, razorpayPaymentId: string, razorpayOrderId: string, razorpaySignature: string): Promise<Payment> => {
  try {
    const response = await apiClient.post<ApiResponse<{ payment: Payment }>>('/payments/verify', {
      paymentId,
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
    });
    return response.data.data.payment;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to verify payment');
  }
};

/**
 * Check payment status
 */
export const checkPaymentStatus = async (paymentId: string): Promise<Payment> => {
  try {
    const response = await apiClient.get<ApiResponse<{ payment: Payment }>>(`/payments/${paymentId}/status`);
    return response.data.data.payment;
  } catch (error: any) {
    // If endpoint doesn't exist, use getPaymentById
    return getPaymentById(paymentId);
  }
};
