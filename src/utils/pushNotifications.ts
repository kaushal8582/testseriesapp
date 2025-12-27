// Push Notifications - Completely disabled to prevent native module crashes
// This file provides stub implementations that return safely without any imports
// Enable notifications only after native modules are properly configured

/**
 * Request notification permissions
 * Currently disabled - returns false
 */
export const requestNotificationPermissions = async (): Promise<boolean> => {
  return false;
};

/**
 * Get Expo Push Token
 * Currently disabled - returns null
 */
export const getExpoPushToken = async (): Promise<string | null> => {
  return null;
};

/**
 * Register device token with backend
 * Currently disabled - returns false
 * Note: This function is called but does nothing to prevent crashes
 */
export const registerTokenWithBackend = async (): Promise<boolean> => {
  // Silently fail - no error, just return false
  return false;
};

/**
 * Setup notification listeners
 * Currently disabled - returns empty cleanup function
 */
export const setupNotificationListeners = () => {
  // Return empty cleanup function that does nothing
  return () => {
    // No-op cleanup
  };
};
