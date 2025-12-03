import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { authApi, User } from '../services/apiTypes';
import { setAuthToken, clearAuthToken } from '../services/api';
import EnvironmentManager from '../config/environment';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (userData: any) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!token;

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const envConfig = EnvironmentManager.getConfig();
      const storedToken = await AsyncStorage.getItem('auth_token');
      const storedUser = await AsyncStorage.getItem('auth_user');
      
      if (storedToken && storedUser) {
        // Validate token format before using it
        if (typeof storedToken === 'string' && storedToken.trim().length > 0) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          await setAuthToken(storedToken);
          
          // Optionally validate token with API (can be skipped for better UX)
          // This prevents unnecessary API calls that might fail
          if (envConfig.enableLogging) {
            console.log('✅ Authentication restored from storage');
          }
        } else {
          // Invalid token format, clear storage
          console.warn('Invalid token format in storage, clearing auth data');
          await AsyncStorage.removeItem('auth_token');
          await AsyncStorage.removeItem('auth_user');
          setUser(null);
          setToken(null);
        }
      } else {
        // No stored auth data, user is not authenticated
        setUser(null);
        setToken(null);
      }
    } catch (error) {
      console.error('Error checking authentication:', error);
      // Clear any corrupted data
      setUser(null);
      setToken(null);
      try {
        await AsyncStorage.removeItem('auth_token');
        await AsyncStorage.removeItem('auth_user');
      } catch (clearError) {
        console.error('Error clearing corrupted auth data:', clearError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await authApi.login(email, password);
      
      if (response.data.success) {
        const { user: userData, token: userToken } = response.data.data;
        
        setUser(userData);
        setToken(userToken);
        
        // Store in AsyncStorage
        await AsyncStorage.setItem('auth_token', userToken);
        await AsyncStorage.setItem('auth_user', JSON.stringify(userData));
        
        // Set in axios defaults
        await setAuthToken(userToken);
        
        return true;
      } else {
        Alert.alert('Login Failed', response.data.message || 'Invalid credentials');
        return false;
      }
    } catch (error: any) {
      console.error('Login error:', error);
      Alert.alert('Login Failed', 'Unable to connect to server. Please check your connection.');
      return false;
    }
  };

  const register = async (userData: any): Promise<boolean> => {
    try {
      const response = await authApi.register(
        userData.firstName,
        userData.lastName,
        userData.middleInitial,
        userData.email,
        userData.password,
        userData.passwordConfirmation
      );
      
      if (response.data.success) {
        const { user: newUser, token: userToken } = response.data.data;
        
        setUser(newUser);
        setToken(userToken);
        
        // Store in AsyncStorage
        await AsyncStorage.setItem('auth_token', userToken);
        await AsyncStorage.setItem('auth_user', JSON.stringify(newUser));
        
        // Set in axios defaults
        await setAuthToken(userToken);
        
        return true;
      } else {
        Alert.alert('Registration Failed', response.data.message || 'Registration failed');
        return false;
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      Alert.alert('Registration Failed', 'Unable to connect to server. Please check your connection.');
      return false;
    }
  };

  const logout = async () => {
    try {
      // Call logout API if available
      if (token) {
        await authApi.logout();
      }
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear local state regardless of API call success
      setUser(null);
      setToken(null);
      
      // Clear AsyncStorage
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('auth_user');
      
      // Clear axios defaults
      await clearAuthToken();
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    checkAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
