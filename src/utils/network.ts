import { Platform } from 'react-native';

/**
 * Get the appropriate API base URL based on the platform
 */
export const getApiBaseUrl = (): string => {
  if (__DEV__) {
    // Android Emulator uses 10.0.2.2 to access host machine's localhost
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:3000/api';
    }
    // iOS Simulator can use localhost
    if (Platform.OS === 'ios') {
      return 'http://localhost:3000/api';
    }
    // Default for other platforms
    return 'http://localhost:3000/api';
  }
  // Production URL - update this with your production API URL
  return 'https://your-production-api.com/api';
};

/**
 * Get your computer's local IP address for physical device testing
 * Run this command in terminal to find your IP:
 * - macOS/Linux: ifconfig | grep "inet " | grep -v 127.0.0.1
 * - Windows: ipconfig
 * 
 * Then update the API_BASE_URL in constants/index.ts to:
 * http://YOUR_IP_ADDRESS:3000/api
 * Example: http://192.168.1.100:3000/api
 */

