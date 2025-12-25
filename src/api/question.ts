import { apiClient } from './client';
import { Question, ApiResponse, PaginatedResponse } from '../types';

/**
 * Get questions for a test
 */
export const getQuestions = async (
  testId: string,
  params?: { page?: number; limit?: number; includeAnswers?: boolean; language?: 'english' | 'hindi' }
): Promise<{ questions: Question[]; sections: any[]; pagination: any }> => {
  try {
    const response = await apiClient.get<ApiResponse<{ questions: Question[]; sections: any[]; pagination: any }>>('/questions', {
      params: { testId, ...params },
    });
    // Backend returns { success: true, data: { questions: [...], sections: [...], pagination: {...} } }
    return response.data.data || { questions: [], sections: [], pagination: {} };
  } catch (error: any) {
    console.error('Failed to fetch questions:', error);
    return { questions: [], sections: [], pagination: {} };
  }
};

