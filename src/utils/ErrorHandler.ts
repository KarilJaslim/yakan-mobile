import { Alert, Platform } from 'react-native';
import EnvironmentManager from '../config/environment';

// Use React Native's built-in ErrorUtils

export interface UserFriendlyError {
  title: string;
  message: string;
  action?: string;
  actionCallback?: () => void;
}

export class ErrorHandler {
  private static networkErrorLogged = false;
  private static errorMessages: Record<string, UserFriendlyError> = {
    // Network errors
    'NETWORK_ERROR': {
      title: 'Connection Problem',
      message: 'Please check your internet connection and try again.',
      action: 'Retry',
    },
    'TIMEOUT': {
      title: 'Request Timeout',
      message: 'The request took too long. Please check your connection and try again.',
      action: 'Retry',
    },
    'SERVER_ERROR': {
      title: 'Server Error',
      message: 'Our servers are experiencing issues. Please try again in a few minutes.',
      action: 'Retry',
    },
    
    // Authentication errors
    'UNAUTHORIZED': {
      title: 'Authentication Required',
      message: 'Please log in to continue.',
      action: 'Login',
    },
    'FORBIDDEN': {
      title: 'Access Denied',
      message: 'You don\'t have permission to perform this action.',
    },
    'TOKEN_EXPIRED': {
      title: 'Session Expired',
      message: 'Your session has expired. Please log in again.',
      action: 'Login',
    },
    
    // API errors
    'NOT_FOUND': {
      title: 'Not Found',
      message: 'The requested resource was not found.',
    },
    'VALIDATION_ERROR': {
      title: 'Invalid Information',
      message: 'Please check your input and try again.',
    },
    
    // App-specific errors
    'CART_ERROR': {
      title: 'Cart Error',
      message: 'There was an issue updating your cart. Please try again.',
      action: 'Retry',
    },
    'PAYMENT_ERROR': {
      title: 'Payment Failed',
      message: 'We couldn\'t process your payment. Please check your details and try again.',
      action: 'Retry',
    },
    'ORDER_ERROR': {
      title: 'Order Error',
      message: 'There was an issue placing your order. Please try again.',
      action: 'Retry',
    },
    
    // Default fallback
    'UNKNOWN': {
      title: 'Something Went Wrong',
      message: 'An unexpected error occurred. Please try again.',
      action: 'Retry',
    },
  };

  static getErrorType(error: any): string {
    if (!error) return 'UNKNOWN';

    // Network errors
    if (error.code === 'NETWORK_ERROR' || error.message?.includes('network')) {
      return 'NETWORK_ERROR';
    }
    
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return 'TIMEOUT';
    }

    // HTTP status errors
    const status = error.response?.status;
    if (status) {
      switch (status) {
        case 401:
          return 'UNAUTHORIZED';
        case 403:
          return 'FORBIDDEN';
        case 404:
          return 'NOT_FOUND';
        case 422:
          return 'VALIDATION_ERROR';
        case 500:
        case 502:
        case 503:
        case 504:
          return 'SERVER_ERROR';
        default:
          return 'UNKNOWN';
      }
    }

    // API error codes
    const errorCode = error.response?.data?.error_code || error.code;
    if (errorCode && this.errorMessages[errorCode]) {
      return errorCode;
    }

    // Check for specific error patterns
    const message = error.message?.toLowerCase() || '';
    if (message.includes('token') && message.includes('expired')) {
      return 'TOKEN_EXPIRED';
    }
    if (message.includes('cart')) {
      return 'CART_ERROR';
    }
    if (message.includes('payment')) {
      return 'PAYMENT_ERROR';
    }
    if (message.includes('order')) {
      return 'ORDER_ERROR';
    }

    return 'UNKNOWN';
  }

  static getErrorMessage(error: any): UserFriendlyError {
    const errorType = this.getErrorType(error);
    return this.errorMessages[errorType] || this.errorMessages['UNKNOWN'];
  }

  static showError(error: any, customCallback?: () => void): void {
    const envConfig = EnvironmentManager.getConfig();
    const errorMessage = this.getErrorMessage(error);

    // In development, show detailed error information
    if (envConfig.isDebug) {
      console.error('Error Details:', error);
    }

    // Show user-friendly alert
    Alert.alert(
      errorMessage.title,
      errorMessage.message,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        errorMessage.action
          ? {
              text: errorMessage.action,
              onPress: () => {
                if (errorMessage.actionCallback) {
                  errorMessage.actionCallback();
                } else if (customCallback) {
                  customCallback();
                }
              },
            }
          : undefined,
      ].filter(Boolean) as any[],
      { cancelable: true }
    );
  }

  static logError(error: any, context?: string): void {
    const envConfig = EnvironmentManager.getConfig();
    const errorType = this.getErrorType(error);
    
    // Check if this is a network error from backend not running
    const isNetworkError = error?.code === 'ERR_NETWORK' || 
                         error?.message?.includes('Network Error') ||
                         error?.message?.includes('ERR_CONNECTION_REFUSED');
    
    // Only log network errors once per session to reduce noise
    if (isNetworkError && this.networkErrorLogged) {
      return;
    }
    
    if (envConfig.enableLogging) {
      // Use console.warn for expected runtime issues to avoid red LogBox overlay
      const useWarn = isNetworkError || ['SERVER_ERROR', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION_ERROR', 'TIMEOUT'].includes(errorType);
      const log = useWarn ? console.warn : console.error;

      if (isNetworkError) {
        console.group('🌐 Network Connection Issue');
        log('Backend server is not running or not accessible');
        log('To fix this, start your Laravel API server: php artisan serve --host=0.0.0.0 --port=8000');
        log('Or set EXPO_PUBLIC_API_URL environment variable');
        console.groupEnd();
        this.networkErrorLogged = true;
      } else {
        console.group(`🚨 Error ${context ? `(${context})` : ''}`);
        log('Error:', error);
        log('Error Type:', errorType);
        log('Timestamp:', new Date().toISOString());
        console.groupEnd();
      }
    }

    // In production, you would send this to your error tracking service
    if (!envConfig.isDebug) {
      // Example: Crashlytics.recordError(error);
      // Example: Sentry.captureException(error);
    }
  }

  static createCustomError(
    type: string,
    title: string,
    message: string,
    action?: string,
    actionCallback?: () => void
  ): UserFriendlyError {
    const customError: UserFriendlyError = {
      title,
      message,
      action,
      actionCallback,
    };

    // Add to error messages registry
    this.errorMessages[type] = customError;
    return customError;
  }

  // Handle promise rejections globally
  static setupGlobalErrorHandlers(): void {
    if (Platform.OS !== 'web') {
      // Handle unhandled promise rejections
      const defaultHandler = (global as any).ErrorUtils?.getGlobalHandler?.();
      
      (global as any).ErrorUtils?.setGlobalHandler?.((error: any, isFatal?: boolean) => {
        this.logError(error, isFatal ? 'Fatal Error' : 'Unhandled Promise Rejection');
        
        if (isFatal) {
          // For fatal errors, you might want to show a different UI
          this.showError(error);
        }
        
        // Call the default handler
        if (defaultHandler) {
          defaultHandler(error, isFatal);
        }
      });
    }
  }
}

export default ErrorHandler;
