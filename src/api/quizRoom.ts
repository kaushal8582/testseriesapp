import { apiClient } from './client';
import { ApiResponse } from '../types';

export interface QuizRoom {
  _id: string;
  roomCode: string;
  hostId: string | {
    _id: string;
    name: string;
    email: string;
  };
  roomType: 'platform_test' | 'custom';
  testId?: string | {
    _id: string;
    testName: string;
  };
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  duration: number;
  totalMarks: number;
  marksPerQuestion: number;
  negativeMarking: number;
  status: 'scheduled' | 'active' | 'ended';
  participants: Array<{
    userId: string | {
      _id: string;
      name: string;
      email: string;
    };
    joinedAt: string;
  }>;
  settings: {
    maxParticipants: number;
    allowLateJoin: boolean;
  };
  stats: {
    totalJoined: number;
    totalCompleted: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface QuizRoomParticipant {
  userId: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  joinedAt: string;
}

export interface CreatePlatformTestRoomData {
  roomType: 'platform_test';
  testId: string;
  startTime: string;
}

export interface CreateCustomRoomData {
  roomType: 'custom';
  title: string;
  description?: string;
  startTime: string;
  duration: number;
  questions: Array<{
    questionText: string;
    questionTextHindi?: string;
    options: {
      A: string;
      B: string;
      C: string;
      D: string;
    };
    optionsHindi?: {
      A: string;
      B: string;
      C: string;
      D: string;
    };
    correctOption: 'A' | 'B' | 'C' | 'D';
    explanation?: string;
    explanationHindi?: string;
  }>;
  marksPerQuestion: number;
  negativeMarking?: number;
}

export interface QuizRoomAttempt {
  _id: string;
  roomId: string;
  userId: string;
  answers: Array<{
    questionId: string;
    selectedOption: 'A' | 'B' | 'C' | 'D' | null;
    isCorrect: boolean;
    marksObtained: number;
    timeSpent: number;
  }>;
  status: 'in-progress' | 'completed';
  startedAt: string;
  submittedAt?: string;
  timeTaken: number;
  score: number;
  totalMarks: number;
  accuracy: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedAnswers: number;
}

export interface LeaderboardEntry {
  rank?: number;
  user?: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  userId?: string | {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  score: number;
  totalMarks: number;
  accuracy: number;
  timeTaken: number;
  submittedAt: string;
  correctAnswers?: number;
  wrongAnswers?: number;
  skippedAnswers?: number;
}

/**
 * Create a quiz room
 */
export const createRoom = async (
  data: CreatePlatformTestRoomData | CreateCustomRoomData
): Promise<QuizRoom> => {
  try {
    const response = await apiClient.post<ApiResponse<{ room: QuizRoom }>>(
      '/quiz-rooms',
      data
    );
    return response.data.data.room;
  } catch (error: any) {
    const errorMessage = error.response?.data?.error || error.message || 'Failed to create quiz room. Please try again.';
    const errorWithCode = new Error(errorMessage) as any;
    errorWithCode.errorCode = error.response?.data?.errorCode || null;
    errorWithCode.statusCode = error.response?.status || 500;
    throw errorWithCode;
  }
};

/**
 * Join a quiz room
 */
export const joinRoom = async (roomCode: string): Promise<{
  quizRoom: QuizRoom;
  isNewJoin: boolean;
  participant: QuizRoomParticipant;
}> => {
  try {
    const response = await apiClient.post<ApiResponse<{
      quizRoom: QuizRoom;
      isNewJoin: boolean;
      participant: QuizRoomParticipant;
    }>>('/quiz-rooms/join', { roomCode });
    return response.data.data;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to join quiz room');
  }
};

/**
 * Get room details
 */
export const getRoomDetails = async (roomCode: string): Promise<QuizRoom> => {
  try {
    const response = await apiClient.get<ApiResponse<{ room: QuizRoom }>>(
      `/quiz-rooms/${roomCode}`
    );
    return response.data.data.room;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get room details');
  }
};

/**
 * Get active rooms (for discovery)
 */
export const getActiveRooms = async (limit?: number): Promise<QuizRoom[]> => {
  try {
    const response = await apiClient.get<ApiResponse<{ rooms: QuizRoom[] }>>(
      '/quiz-rooms/active/list',
      { params: { limit } }
    );
    return response.data.data.rooms || [];
  } catch (error: any) {
    console.error('Failed to fetch active rooms:', error);
    return [];
  }
};

/**
 * Get user's rooms (created or joined) with pagination
 */
export const getUserRooms = async (
  type?: 'all' | 'created' | 'joined',
  page: number = 1,
  limit: number = 20
): Promise<{
  rooms: QuizRoom[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}> => {
  try {
    const response = await apiClient.get<ApiResponse<{ rooms: QuizRoom[]; pagination: any }>>(
      '/quiz-rooms/user/rooms',
      { params: { type, page, limit } }
    );
    return {
      rooms: response.data.data.rooms || [],
      pagination: response.data.data.pagination || {
        page: 1,
        limit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  } catch (error: any) {
    console.error('Failed to fetch user rooms:', error);
    return {
      rooms: [],
      pagination: {
        page: 1,
        limit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  }
};

/**
 * Start a quiz room (host only)
 */
export const startRoom = async (roomCode: string): Promise<QuizRoom> => {
  try {
    const response = await apiClient.post<ApiResponse<{ room: QuizRoom }>>(
      `/quiz-rooms/${roomCode}/start`
    );
    return response.data.data.room;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to start room');
  }
};

/**
 * Start quiz room attempt
 */
export const startAttempt = async (roomCode: string): Promise<QuizRoomAttempt> => {
  try {
    const response = await apiClient.post<ApiResponse<{ attempt: QuizRoomAttempt }>>(
      `/quiz-rooms/${roomCode}/start-attempt`
    );
    return response.data.data.attempt;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to start attempt');
  }
};

/**
 * Submit answer in quiz room
 */
export const submitAnswer = async (
  roomCode: string,
  data: {
    questionId: string;
    selectedOption: 'A' | 'B' | 'C' | 'D';
    timeSpent: number;
  }
): Promise<QuizRoomAttempt> => {
  try {
    const response = await apiClient.post<ApiResponse<{ attempt: QuizRoomAttempt }>>(
      `/quiz-rooms/${roomCode}/answer`,
      data
    );
    return response.data.data.attempt;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to submit answer');
  }
};

/**
 * Submit quiz room attempt
 */
export const submitAttempt = async (roomCode: string): Promise<QuizRoomAttempt> => {
  try {
    const response = await apiClient.post<ApiResponse<{ attempt: QuizRoomAttempt }>>(
      `/quiz-rooms/${roomCode}/submit`
    );
    return response.data.data.attempt;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to submit attempt');
  }
};

/**
 * Get user's attempt in a room
 */
export const getUserAttempt = async (roomCode: string): Promise<QuizRoomAttempt | null> => {
  try {
    const response = await apiClient.get<ApiResponse<{ attempt: QuizRoomAttempt }>>(
      `/quiz-rooms/${roomCode}/attempt`
    );
    return response.data.data.attempt || null;
  } catch (error: any) {
    // "Attempt not found" is expected when user hasn't started the quiz yet
    // Don't log it as an error, just return null
    if (error.message && error.message.includes('Attempt not found')) {
      return null;
    }
    // Only log unexpected errors
    console.error('Failed to fetch user attempt:', error);
    return null;
  }
};

/**
 * Get room leaderboard with pagination
 */
export const getRoomLeaderboard = async (
  roomId: string,
  page: number = 1,
  limit: number = 50
): Promise<{
  leaderboard: LeaderboardEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}> => {
  try {
    const response = await apiClient.get<ApiResponse<{ leaderboard: LeaderboardEntry[]; pagination: any }>>(
      `/quiz-rooms/${roomId}/leaderboard`,
      { params: { page, limit } }
    );
    return {
      leaderboard: response.data.data.leaderboard || [],
      pagination: response.data.data.pagination || {
        page: 1,
        limit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  } catch (error: any) {
    console.error('Failed to fetch room leaderboard:', error);
    return {
      leaderboard: [],
      pagination: {
        page: 1,
        limit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  }
};

/**
 * Get room questions
 */
export const getRoomQuestions = async (roomId: string): Promise<any[]> => {
  try {
    const response = await apiClient.get<ApiResponse<{ questions: any[] }>>(
      `/quiz-rooms/${roomId}/questions`
    );
    return response.data.data.questions || [];
  } catch (error: any) {
    console.error('Failed to fetch room questions:', error);
    return [];
  }
};
