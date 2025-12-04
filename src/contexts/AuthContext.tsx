import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import api, { setAuthToken, clearAuthToken } from '../services/api';
import { User } from '../services/apiTypes';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{success: boolean, user?: User, token?: string}>;
  register: (userData: any) => Promise<boolean>;
  logout: () => Promise<void>;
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
      const storedToken = await AsyncStorage.getItem('auth_token');
      const storedUser = await AsyncStorage.getItem('auth_user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        await setAuthToken(storedToken);
        console.log('✅ Auth restored from storage');
      } else {
        setUser(null);
        setToken(null);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      setUser(null);
      setToken(null);
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('auth_user');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<{success: boolean, user?: User, token?: string}> => {
    if (!email || !password) return { success: false };

    try {
      await clearAuthToken();

      const response = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });

      console.log('🔍 Full API Response:', JSON.stringify(response.data, null, 2));
      console.log('🔍 Response keys:', Object.keys(response.data));

      const userData: User = response.data.data.user;
      const userToken: string | undefined = response.data.data.token;

      if (!userToken) {
        console.error('Login API did not return a token');
        Alert.alert('Login Failed', 'No token received from server');
        return { success: false };
      }

      setUser(userData);
      setToken(userToken);

      await AsyncStorage.setItem('auth_token', userToken);
      await AsyncStorage.setItem('auth_user', JSON.stringify(userData));
      await setAuthToken(userToken);

      console.log('✅ Login successful');
      return { success: true, user: userData, token: userToken };

    } catch (error: any) {
      console.error('Login error:', error);
      
      // Enhanced error logging
      if (error.response) {
        console.error('Error Response Data:', error.response.data);
        console.error('Error Response Status:', error.response.status);
        console.error('Error Response Headers:', error.response.headers);
      } else if (error.request) {
        console.error('Error Request:', error.request);
      } else {
        console.error('Error Message:', error.message);
      }
      
      const message = error.response?.data?.message || error.response?.data?.error || 'Unable to connect or invalid credentials';
      Alert.alert('Login Failed', message);
      return { success: false };
    }
  };

  const register = async (userData: any): Promise<boolean> => {
    try {
      const response = await api.post('/auth/register', {
        first_name: userData.firstName,
        middle_initial: userData.middleInitial || '',
        last_name: userData.lastName,
        email: userData.email,
        password: userData.password,
        password_confirmation: userData.passwordConfirmation,
      });

      const newUser: User = response.data.data.user;
      const userToken: string | undefined = response.data.data.token;

      if (!userToken) {
        console.error('Register API did not return a token');
        Alert.alert('Registration Failed', 'No token received from server');
        return false;
      }

      setUser(newUser);
      setToken(userToken);

      await AsyncStorage.setItem('auth_token', userToken);
      await AsyncStorage.setItem('auth_user', JSON.stringify(newUser));
      await setAuthToken(userToken);

      console.log('✅ Registration successful');
      return true;

    } catch (error: any) {
      console.error('Registration error:', error);
      const message = error.response?.data?.message || 'Unable to connect to server';
      Alert.alert('Registration Failed', message);
      return false;
    }
  };

  const logout = async () => {
    try {
      setUser(null);
      setToken(null);
      await clearAuthToken();
      await AsyncStorage.removeItem('auth_user');
      console.log('✅ Logged out');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isLoading,
      isAuthenticated,
      login,
      register,
      logout,
      checkAuth,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export default AuthContext;
