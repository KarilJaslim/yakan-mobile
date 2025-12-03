import { Platform } from 'react-native';
import Constants from 'expo-constants';
import EnvironmentValidator from '../utils/EnvironmentValidator';

export interface EnvironmentConfig {
  apiUrl: string;
  environment: 'development' | 'staging' | 'production';
  isDebug: boolean;
  apiTimeout: number;
  enableLogging: boolean;
}

class EnvironmentManager {
  private static instance: EnvironmentManager;
  private config: EnvironmentConfig;

  static getInstance(): EnvironmentManager {
    if (!EnvironmentManager.instance) {
      EnvironmentManager.instance = new EnvironmentManager();
    }
    return EnvironmentManager.instance;
  }

  constructor() {
    // Validate environment before configuration
    const validation = EnvironmentValidator.validateEnvironment();
    
    if (!validation.isValid) {
      console.error('❌ Environment validation failed:', validation.errors);
    }
    
    if (validation.warnings.length > 0) {
      console.warn('⚠️ Environment warnings:', validation.warnings);
    }
    
    this.config = this.detectEnvironment();
    console.log(`🌍 Environment: ${this.config.environment}`);
  }

  private detectEnvironment(): EnvironmentConfig {
    // Check if we're in Expo Go or development build
    const isExpoGo = Constants.appOwnership === 'expo';
    const isDev = __DEV__;
    
    // Environment detection logic
    if (isDev) {
      return {
        apiUrl: this.getDevelopmentApiUrl(),
        environment: 'development',
        isDebug: true,
        apiTimeout: 30000, // Increased to 30 seconds for development
        enableLogging: true,
      };
    }

    // Check for staging environment (you can customize this logic)
    const releaseChannel = Constants.expoConfig?.extra?.eas?.BUILD_ID ? 'staging' : 'production';
    
    if (releaseChannel === 'staging') {
      return {
        apiUrl: 'https://staging.yakan-api.com/api/v1',
        environment: 'staging',
        isDebug: false,
        apiTimeout: 10000,
        enableLogging: true,
      };
    }

    // Production
    return {
      apiUrl: 'https://api.yakan.com/api/v1',
      environment: 'production',
      isDebug: false,
      apiTimeout: 10000,
      enableLogging: false,
    };
  }

  private getDevelopmentApiUrl(): string {
    // Try multiple methods to detect the local API URL
    const envApiUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envApiUrl) {
      if (Platform.OS === 'web') {
        console.log('Using API URL from environment:', envApiUrl);
        return envApiUrl;
      }
      const pointsToLocalHost = envApiUrl.includes('localhost') || envApiUrl.includes('127.0.0.1');
      if (!pointsToLocalHost) {
        console.log('Using API URL from environment:', envApiUrl);
        return envApiUrl;
      }
    }

    const hostUri = Constants.expoConfig?.hostUri;
    if (hostUri && Platform.OS !== 'web') {
      const host = hostUri.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        const fromExpoHost = `http://${host}:8000/api/v1`;
        console.log('Using API URL from Expo host:', fromExpoHost);
        return fromExpoHost;
      }
    }

    if (Platform.OS === 'web') {
      return 'http://localhost:8000/api/v1';
    }
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:8000/api/v1';
    }
    return 'http://localhost:8000/api/v1';
  }

  getConfig(): EnvironmentConfig {
    return { ...this.config };
  }

  updateApiUrl(newUrl: string): void {
    this.config.apiUrl = newUrl;
    console.log('API URL updated to:', newUrl);
  }

  async testApiConnection(url?: string): Promise<boolean> {
    const testUrl = url || this.config.apiUrl;
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // Reduced timeout

      const response = await fetch(`${testUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
        },
      });

      clearTimeout(timeoutId);
      return response.ok;
    } catch (error) {
      // Don't log every failed test as a warning - only log if we're actively debugging
      if (this.config.enableLogging) {
        console.warn(`API connection test failed for ${testUrl}:`, error instanceof Error ? error.message : error);
      }
      return false;
    }
  }

  async findWorkingApiUrl(): Promise<string | null> {
    if (this.config.environment !== 'development') {
      return this.config.apiUrl;
    }

    const commonUrls = [
      'http://localhost:8000/api/v1',       // Better CORS support
      'http://127.0.0.1:8000/api/v1',
      'http://192.168.254.108:8000/api/v1',
      'http://192.168.254.107:8000/api/v1',
      'http://192.168.1.100:8000/api/v1',
      'http://192.168.0.100:8000/api/v1',
    ];
    const testUrls = Platform.OS === 'android'
      ? ['http://10.0.2.2:8000/api/v1', ...commonUrls]
      : commonUrls;

    // Only log if debugging is enabled
    if (this.config.enableLogging) {
      console.log('🔍 Testing API URLs for connectivity...');
    }

    for (const url of testUrls) {
      const isWorking = await this.testApiConnection(url);
      if (isWorking) {
        console.log('✅ Found working API URL:', url);
        this.updateApiUrl(url);
        return url;
      }
    }

    // Only show error if logging is enabled
    if (this.config.enableLogging) {
      console.error('❌ No working API URL found - backend server may not be running');
    }
    return null;
  }

  getValidationStatus(): ReturnType<typeof EnvironmentValidator.validateEnvironment> {
    return EnvironmentValidator.validateEnvironment();
  }

  async getFullValidationStatus(): Promise<ReturnType<typeof EnvironmentValidator.validateFullEnvironment>> {
    return EnvironmentValidator.validateFullEnvironment();
  }

  getEnvironmentSummary(): ReturnType<typeof EnvironmentValidator.getEnvironmentSummary> {
    return EnvironmentValidator.getEnvironmentSummary();
  }
}

export default EnvironmentManager.getInstance();
