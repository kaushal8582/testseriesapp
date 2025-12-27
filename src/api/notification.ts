import { apiClient } from './client';

export interface DeviceTokenData {
  token: string;
  platform: 'ios' | 'android' | 'web';
  deviceId?: string;
  deviceInfo?: {
    model?: string;
    osVersion?: string;
    appVersion?: string;
  };
}

/**
 * Register device token for push notifications
 */
export const registerDeviceToken = async (data: DeviceTokenData) => {
  try {
    const response = await apiClient.post('/notifications/register-token', data);
    return response.data;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to register device token');
  }
};

/**
 * Remove device token
 */
export const removeDeviceToken = async (token: string) => {
  try {
    const response = await apiClient.delete('/notifications/remove-token', {
      data: { token },
    });
    return response.data;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to remove device token');
  }
};

