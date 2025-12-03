import { useEffect } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

export const useAuthErrorHandler = () => {
  const { logout, isAuthenticated } = useAuth();

  const handleAuthError = (error: any) => {
    if (error?.response?.status === 401) {
      Alert.alert(
        'Session Expired',
        'Your session has expired. Please log in again.',
        [
          {
            text: 'OK',
            onPress: logout,
          },
        ]
      );
    }
  };

  return { handleAuthError };
};

export default useAuthErrorHandler;
