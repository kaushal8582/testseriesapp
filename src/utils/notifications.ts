// Notifications module - temporarily disabled to fix app loading
// Will be re-enabled after native modules are properly configured

import { Platform } from 'react-native';

/**
 * Request notification permissions
 * Currently disabled - returns false
 */
export const requestNotificationPermissions = async (): Promise<boolean> => {
  // Temporarily disabled
  return false;
};

/**
 * Schedule a local notification
 * Currently disabled
 */
export const scheduleNotification = async (
  title: string,
  body: string,
  seconds: number = 0
): Promise<string | null> => {
  // Temporarily disabled
  return null;
};

/**
 * Cancel a scheduled notification
 * Currently disabled
 */
export const cancelNotification = async (identifier: string): Promise<void> => {
  // Temporarily disabled
};

/**
 * Cancel all notifications
 * Currently disabled
 */
export const cancelAllNotifications = async (): Promise<void> => {
  // Temporarily disabled
};

/**
 * Show immediate notification
 * Currently disabled
 */
export const showNotification = async (title: string, body: string): Promise<void> => {
  // Temporarily disabled
};
