import { apiClient } from './client';
import { Test, ApiResponse, PaginatedResponse } from '../types';

/**
 * Get all tests for an exam
 */
export const getTests = async (
  examId: string,
  params?: { page?: number; limit?: number; tabId?: string }
): Promise<{ tests: Test[]; pagination: any }> => {
  try {
    const response = await apiClient.get<ApiResponse<{ tests: Test[]; pagination: any }>>('/tests', {
      params: { examId, ...params },
    });
    // Backend returns { success: true, data: { tests: [...], pagination: {...} } }
    return response.data.data || { tests: [], pagination: {} };
  } catch (error: any) {
    console.error('Failed to fetch tests:', error);
    // Return empty data instead of throwing to prevent crashes
    return { tests: [], pagination: {} };
  }
};

/**
 * Get test by ID
 */
export const getTestById = async (id: string): Promise<Test> => {
  try {
    const response = await apiClient.get<ApiResponse<{ test: Test }>>(`/tests/${id}`);
    return response.data.data.test;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch test');
  }
};

