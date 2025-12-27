// User Types
export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'USER' | 'ADMIN';
  profilePicture?: string;
  totalTestsAttempted: number;
  totalTestsCompleted: number;
  averageScore: number;
  examPreference?: {
    examIds?: string[];
    primaryExamId?: string;
  };
  performanceSummary: {
    totalScore: number;
    totalQuestionsAttempted: number;
    totalCorrectAnswers: number;
    totalWrongAnswers: number;
    totalSkipped: number;
  };
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

// Exam Types
export interface Exam {
  _id: string;
  title: string;
  description?: string;
  category: string;
  language: string;
  totalMarks: number;
  duration: number;
  status: 'draft' | 'published';
  totalTests: number;
  createdBy?: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

// Test Types
export interface Test {
  _id: string;
  testName: string;
  examId: string;
  totalQuestions: number;
  totalMarks: number;
  duration: number;
  isFree: boolean;
  order: number;
  description?: string;
  instructions?: string;
  exam?: {
    _id: string;
    title: string;
    category: string;
  };
}

// Question Types
export interface Question {
  _id: string;
  questionText: string;
  questionTextHindi?: string;
  questionType: 'MCQ';
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
    AHindi?: string;
    BHindi?: string;
    CHindi?: string;
    DHindi?: string;
  };
  correctOption?: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
  explanationHindi?: string;
  solution?: string | { english?: string; hindi?: string };
  marks: number;
  negativeMarks: number;
  testId: string;
  order: number;
  section?: string;
}

export interface Section {
  name: string;
  startOrder: number;
  endOrder: number;
  count: number;
}

// Test Attempt Types
export interface TestAttempt {
  _id: string;
  userId: string;
  testId: string;
  examId: string;
  answers: Answer[];
  status: 'in-progress' | 'completed' | 'abandoned';
  startedAt: string;
  submittedAt?: string;
  timeTaken: number;
  score: number;
  totalMarks: number;
  accuracy: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedAnswers: number;
  rank?: number;
  test?: Test;
  exam?: Exam;
}

export interface Answer {
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  isCorrect: boolean;
  marksObtained: number;
  timeSpent: number;
}

export interface TestAttemptDetails {
  attempt: TestAttempt;
  questions: Array<{
    question: Question;
    answer: Answer;
  }>;
}

// Performance Types
export interface PerformanceSummary {
  totalTestsAttempted: number;
  totalTestsCompleted: number;
  averageScore: number;
  totalScore: number;
  totalCorrect: number;
  totalWrong: number;
  totalSkipped: number;
  totalQuestions: number;
  accuracy: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// Navigation Types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Login: undefined;
  Register: undefined;
  EmailVerification: { email: string };
  ForgotPassword: undefined;
  ResetPassword: { email: string };
  Home: undefined;
  ExamList: { category?: string };
  TestList: { examId: string; examTitle: string };
  TestInstruction: { testId: string; test: Test };
  TestPlayer: { attemptId: string; testId: string };
  Result: { attemptId: string };
  Profile: undefined;
  EditProfile: undefined;
  TestAttemptHistory: undefined;
  SubscriptionPlans: undefined;
  Payment: { planId: string; paymentId?: string };
  PaymentHistory: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Categories: undefined;
  Study: undefined;
  Profile: undefined;
};

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

// Constants Types
export type ExamCategory = 'SSC' | 'Banking' | 'Railway' | 'UPSC' | 'CAT' | 'GATE' | 'Other';
export type ExamLanguage = 'Hindi' | 'English' | 'Both';

