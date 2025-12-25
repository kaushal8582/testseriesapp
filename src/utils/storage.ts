import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants';

/**
 * Store data in AsyncStorage
 */
export const storeData = async (key: string, value: any): Promise<void> => {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, jsonValue);
  } catch (error) {
    console.error('Error storing data:', error);
    throw error;
  }
};

/**
 * Retrieve data from AsyncStorage
 */
export const getData = async <T>(key: string): Promise<T | null> => {
  try {
    const jsonValue = await AsyncStorage.getItem(key);
    return jsonValue != null ? JSON.parse(jsonValue) : null;
  } catch (error) {
    console.error('Error retrieving data:', error);
    return null;
  }
};

/**
 * Remove data from AsyncStorage
 */
export const removeData = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error('Error removing data:', error);
    throw error;
  }
};

/**
 * Clear all data from AsyncStorage
 */
export const clearAll = async (): Promise<void> => {
  try {
    await AsyncStorage.clear();
  } catch (error) {
    console.error('Error clearing storage:', error);
    throw error;
  }
};

/**
 * Store auth token
 */
export const storeAuthToken = async (token: string): Promise<void> => {
  await storeData(STORAGE_KEYS.AUTH_TOKEN, token);
};

/**
 * Get auth token
 */
export const getAuthToken = async (): Promise<string | null> => {
  return await getData<string>(STORAGE_KEYS.AUTH_TOKEN);
};

/**
 * Store user data
 */
export const storeUserData = async (user: any): Promise<void> => {
  await storeData(STORAGE_KEYS.USER_DATA, user);
};

/**
 * Get user data
 */
export const getUserData = async (): Promise<any | null> => {
  return await getData(STORAGE_KEYS.USER_DATA);
};

/**
 * Clear auth data
 */
export const clearAuthData = async (): Promise<void> => {
  await removeData(STORAGE_KEYS.AUTH_TOKEN);
  await removeData(STORAGE_KEYS.USER_DATA);
};

