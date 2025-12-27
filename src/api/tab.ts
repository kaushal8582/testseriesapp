import { apiClient } from './client';

export interface Tab {
  _id: string;
  name: string;
  examId: string;
  order: number;
  isDefault: boolean;
  isActive: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export const getTabs = async (examId: string): Promise<Tab[]> => {
  try {
    const response = await apiClient.get<{ success: boolean; data: { tabs: Tab[] } }>('/tabs', {
      params: { examId },
    });
    return response.data.data.tabs || [];
  } catch (error: any) {
    console.error('Failed to fetch tabs:', error);
    return [];
  }
};

