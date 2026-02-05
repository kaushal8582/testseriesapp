import { apiClient } from './client';
import { ApiResponse } from '../types';

export interface Category {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryMastery {
  _id: string;
  userId: string;
  categoryId: string | Category;
  testsCompleted: number;
  averageScore: number;
  totalScore: number;
  totalMarks: number;
  masteryLevel: 'bronze' | 'silver' | 'gold' | 'platinum';
  progress: number;
  lastTestDate?: string;
}

/**
 * Get all categories
 */
export const getCategories = async (params?: {
  isActive?: boolean;
}): Promise<Category[]> => {
  try {
    const response = await apiClient.get<ApiResponse<{ categories: Category[] }>>('/categories', {
      params,
    });
    return response.data.data.categories || [];
  } catch (error: any) {
    console.error('Failed to fetch categories:', error);
    // Return empty array instead of throwing to prevent crashes
    return [];
  }
};

/**
 * Get all category masteries for user
 */
export const getCategoryMasteries = async (): Promise<CategoryMastery[]> => {
  try {
    const response = await apiClient.get<ApiResponse<CategoryMastery[]>>('/category-mastery');
    return response.data.data || [];
  } catch (error: any) {
    console.error('Failed to fetch category masteries:', error);
    return [];
  }
};
