import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { storeAuthToken, getAuthToken, clearAuthData, storeUserData, getUserData } from '../utils/storage';
import * as authApi from '../api/auth';
import { registerTokenWithBackend, setupNotificationListeners } from '../utils/pushNotifications';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Check for existing auth on mount
  useEffect(() => {
    checkAuth();
    
    // Setup notification listeners (non-blocking)
    try {
      const cleanup = setupNotificationListeners();
      return cleanup;
    } catch (error) {
      console.warn('Failed to setup notification listeners:', error);
      return () => {}; // Return empty cleanup function
    }
  }, []);

  const checkAuth = async () => {
    try {
      const storedToken = await getAuthToken();
      const storedUser = await getUserData();

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(storedUser);
        // Optionally verify token with backend
        try {
          const currentUser = await authApi.getCurrentUser();
          setUser(currentUser);
          await storeUserData(currentUser);
          // Register device token for push notifications
          registerTokenWithBackend().catch((err) => {
            console.error('Failed to register device token:', err);
          });
        } catch (error) {
          // Token invalid, clear storage
          await clearAuthData();
          setToken(null);
          setUser(null);
        }
      }
    } catch (error) {
      console.error('Auth check error:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password });
      await storeAuthToken(response.data.token);
      await storeUserData(response.data.user);
      setToken(response.data.token);
      setUser(response.data.user);
      // Register device token for push notifications
      registerTokenWithBackend().catch((err) => {
        console.error('Failed to register device token:', err);
      });
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  };

  const register = async (name: string, email: string, password: string, phone?: string) => {
    try {
      const response = await authApi.register({ name, email, password, phone });
      await storeAuthToken(response.data.token);
      await storeUserData(response.data.user);
      setToken(response.data.token);
      setUser(response.data.user);
      // Register device token for push notifications
      registerTokenWithBackend().catch((err) => {
        console.error('Failed to register device token:', err);
      });
    } catch (error: any) {
      throw new Error(error.message || 'Registration failed');
    }
  };

  const logout = async () => {
    try {
      await clearAuthData();
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    storeUserData(updatedUser);
  };

  const value: AuthContextType = {
    user,
    token,
    loading,
    isAuthenticated: !!token && !!user,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

