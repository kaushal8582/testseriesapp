import { apiClient } from './client';
import { Exam, ApiResponse, PaginatedResponse } from '../types';

/**
 * Get all exams
 */
export const getExams = async (params?: {
  category?: string;
  language?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ exams: Exam[]; pagination: any }> => {
  try {
    const response = await apiClient.get<ApiResponse<{ exams: Exam[]; pagination: any }>>('/exams', {
      params,
    });
    // Backend returns { success: true, data: { exams: [...], pagination: {...} } }
    return response.data.data || { exams: [], pagination: {} };
  } catch (error: any) {
    console.error('Failed to fetch exams:', error);
    // Return empty data instead of throwing to prevent crashes
    return { exams: [], pagination: {} };
  }
};

/**
 * Get exam by ID
 */
export const getExamById = async (id: string): Promise<Exam> => {
  try {
    const response = await apiClient.get<ApiResponse<{ exam: Exam }>>(`/exams/${id}`);
    return response.data.data.exam;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch exam');
  }
};

/**
 * Get tests for an exam
 */
export const getExamTests = async (examId: string): Promise<any[]> => {
  try {
    const response = await apiClient.get<ApiResponse<{ tests: any[] }>>(`/exams/${examId}/tests`);
    return response.data.data.tests;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch tests');
  }
};

