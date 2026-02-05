import { apiClient } from './client';
import { TestAttempt, TestAttemptDetails, ApiResponse } from '../types';

/**
 * Start a test attempt
 * @param testId - Test ID
 * @param dailyChallengeId - Optional daily challenge ID if this is a daily challenge attempt
 */
export const startTest = async (
  testId: string,
  dailyChallengeId?: string
): Promise<TestAttempt> => {
  try {
    const response = await apiClient.post<ApiResponse<{ testAttempt: TestAttempt }>>(
      `/test-attempts/start/${testId}`,
      dailyChallengeId ? { dailyChallengeId } : {}
    );
    return response.data.data.testAttempt;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to start test');
  }
};

/**
 * Submit answer for a question
 */
export const submitAnswer = async (
  attemptId: string,
  questionId: string,
  selectedOption: 'A' | 'B' | 'C' | 'D',
  timeSpent?: number
): Promise<TestAttempt> => {
  try {
    const response = await apiClient.post<ApiResponse<{ testAttempt: TestAttempt }>>(
      `/test-attempts/${attemptId}/answer`,
      {
        questionId,
        selectedOption,
        timeSpent: timeSpent || 0,
      }
    );
    return response.data.data.testAttempt;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to submit answer');
  }
};

/**
 * Submit test (finalize)
 */
export const submitTest = async (attemptId: string): Promise<TestAttempt> => {
  try {
    const response = await apiClient.post<ApiResponse<{ testAttempt: TestAttempt }>>(
      `/test-attempts/${attemptId}/submit`
    );
    return response.data.data.testAttempt;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to submit test');
  }
};

/**
 * Get test attempt by ID
 */
export const getTestAttempt = async (attemptId: string): Promise<TestAttempt> => {
  try {
    const response = await apiClient.get<ApiResponse<{ testAttempt: TestAttempt }>>(
      `/test-attempts/${attemptId}`
    );
    return response.data.data.testAttempt;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch test attempt');
  }
};

/**
 * Get test attempt details with questions
 */
export const getTestAttemptDetails = async (attemptId: string): Promise<TestAttemptDetails> => {
  try {
    console.log('API: Fetching test attempt details for:', attemptId);
    const response = await apiClient.get<ApiResponse<TestAttemptDetails>>(
      `/test-attempts/${attemptId}/details`
    );
    console.log('API: Response received:', JSON.stringify(response.data, null, 2));
    
    // Handle different response structures
    if (response.data?.data) {
      console.log('API: Returning response.data.data');
      return response.data.data;
    } else if (response.data) {
      console.log('API: Returning response.data directly');
      return response.data as TestAttemptDetails;
    } else {
      console.error('API: Invalid response structure:', response);
      throw new Error('Invalid response structure from server');
    }
  } catch (error: any) {
    console.error('API: Error fetching test attempt details:', error);
    console.error('API: Error message:', error.message);
    console.error('API: Error response:', error.response?.data);
    throw new Error(error.message || 'Failed to fetch test attempt details');
  }
};

/**
 * Check if user has completed a test
 * @param testId - Test ID
 * @param attemptType - Type of attempt: 'normal', 'quiz', or 'all' (default: 'normal')
 */
export const checkTestCompletion = async (
  testId: string,
  attemptType: 'normal' | 'quiz' | 'all' = 'normal'
): Promise<{
  isCompleted: boolean;
  attempt: {
    _id: string;
    score: number;
    totalMarks: number;
    accuracy: number;
    submittedAt: string;
    rank?: number;
    quizRoomId?: string;
    attemptType?: 'normal' | 'quiz';
  } | null;
}> => {
  try {
    const response = await apiClient.get<ApiResponse<{
      isCompleted: boolean;
      attempt: any;
    }>>(`/test-attempts/check/${testId}`, {
      params: { attemptType }
    });
    return response.data.data || { isCompleted: false, attempt: null };
  } catch (error: any) {
    console.error('Failed to check test completion:', error);
    // Return default values instead of throwing
    return { isCompleted: false, attempt: null };
  }
};

/**
 * Get user's test attempts
 */
export const getUserTestAttempts = async (params?: {
  page?: number;
  limit?: number;
  status?: string;
}): Promise<{ attempts: TestAttempt[]; pagination: any }> => {
  try {
    const response = await apiClient.get<ApiResponse<{
      attempts: TestAttempt[];
      pagination: any;
    }>>('/users/test-attempts', { params });
    return response.data.data || { attempts: [], pagination: {} };
  } catch (error: any) {
    console.error('Failed to fetch user test attempts:', error);
    return { attempts: [], pagination: {} };
  }
};
