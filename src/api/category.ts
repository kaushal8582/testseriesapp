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

