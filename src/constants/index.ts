import { Platform } from 'react-native';

// API Configuration
// IMPORTANT: Update this based on your setup:
// - Android Emulator: 'http://10.0.2.2:3000/api'
// - iOS Simulator: 'http://localhost:3000/api'
// - Physical Device: Use your computer's IP address (found below)

// Your computer's IP address: 192.168.31.34
// For physical device testing, use: 'http://192.168.31.34:3000/api'

const getApiBaseUrl = (): string => {
  // if (__DEV__) {
  //   // Auto-detect platform
  //   if (Platform.OS === 'android') {
  //     // Android emulator - use 10.0.2.2 to access host machine
  //     // For physical Android device, change to: 'http://192.168.31.34:3000/api'
  //     return 'http://10.0.2.2:3000/api';
  //   }
  //   // iOS simulator - use localhost
  //   // For physical iOS device, change to: 'http://192.168.31.34:3000/api'
  //   return 'http://localhost:3000/api';
  // }
  // Production URL - update this
  return 'https://backendoftestseries.onrender.com/api';
};

export const API_BASE_URL = getApiBaseUrl();

// Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: '@auth_token',
  USER_DATA: '@user_data',
  TEST_ATTEMPT: '@test_attempt',
};

// Exam Categories - Now loaded dynamically from API
// This is kept as fallback only
export const EXAM_CATEGORIES = [
  { label: 'SSC', value: 'SSC' },
  { label: 'Banking', value: 'Banking' },
  { label: 'Railway', value: 'Railway' },
  { label: 'UPSC', value: 'UPSC' },
  { label: 'CAT', value: 'CAT' },
  { label: 'GATE', value: 'GATE' },
  { label: 'Other', value: 'Other' },
];

// Exam Languages
export const EXAM_LANGUAGES = [
  { label: 'Hindi', value: 'Hindi' },
  { label: 'English', value: 'English' },
  { label: 'Both', value: 'Both' },
];

// Colors - Study Zen Theme
export const COLORS = {
  // Primary colors - Calming study blues
  primary: '#6366F1', // Indigo - focus and concentration
  primaryLight: '#818CF8',
  primaryDark: '#4F46E5',
  secondary: '#10B981', // Emerald - growth and success
  accent: '#F59E0B', // Amber - energy and motivation
  
  // Background colors - Soft and easy on eyes
  background: '#F8FAFC', // Very light gray-blue
  backgroundSecondary: '#F1F5F9',
  white: '#FFFFFF',
  black: '#0F172A',
  
  // Text colors - High contrast for readability
  text: '#1E293B', // Slate gray
  textSecondary: '#64748B',
  textLight: '#94A3B8',
  
  // UI colors
  border: '#E2E8F0',
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',
  locked: '#94A3B8',
  free: '#10B981',
  
  // Study theme colors
  study: '#6366F1',
  focus: '#8B5CF6',
  calm: '#06B6D4',
  energy: '#F59E0B',
  successLight: '#D1FAE5',
  errorLight: '#FEE2E2',
  
  // Gradient colors
  gradientStart: '#6366F1',
  gradientEnd: '#8B5CF6',
};

// Font Sizes
export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

// Spacing
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// Dummy Data (Fallback)
export const DUMMY_EXAMS: any[] = [
  {
    _id: '1',
    title: 'SSC CGL 2024',
    description: 'Staff Selection Commission Combined Graduate Level',
    category: 'SSC',
    language: 'English',
    totalMarks: 200,
    duration: 120,
    status: 'published',
    totalTests: 5,
  },
  {
    _id: '2',
    title: 'Banking PO 2024',
    description: 'Banking Probationary Officer',
    category: 'Banking',
    language: 'English',
    totalMarks: 200,
    duration: 120,
    status: 'published',
    totalTests: 3,
  },
];

export const DUMMY_TESTS: any[] = [
  {
    _id: '1',
    testName: 'SSC CGL Mock Test 1',
    examId: '1',
    totalQuestions: 100,
    totalMarks: 200,
    duration: 120,
    isFree: true,
    order: 1,
  },
  {
    _id: '2',
    testName: 'SSC CGL Mock Test 2',
    examId: '1',
    totalQuestions: 100,
    totalMarks: 200,
    duration: 120,
    isFree: false,
    order: 2,
  },
];

