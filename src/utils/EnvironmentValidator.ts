import Constants from 'expo-constants';

export interface EnvironmentValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  environment: string;
}

export interface EnvironmentConfig {
  apiUrl: string;
  environment: 'development' | 'staging' | 'production';
  isDebug: boolean;
  apiTimeout: number;
  enableLogging: boolean;
  requiredVars: string[];
  optionalVars: string[];
}

class EnvironmentValidator {
  private static validationRules: Record<string, {
    required: boolean;
    type: 'string' | 'number' | 'boolean' | 'url';
    pattern?: RegExp;
    minLength?: number;
    customValidator?: (value: any) => boolean;
  }> = {
    EXPO_PUBLIC_API_URL: {
      required: false,
      type: 'url',
      customValidator: (value: string) => {
        if (!value) return true; // Optional, will be auto-detected
        try {
          new URL(value);
          return true;
        } catch {
          return false;
        }
      }
    },
    NODE_ENV: {
      required: false,
      type: 'string',
      pattern: /^(development|staging|production)$/,
      customValidator: (value: string) => {
        if (!value) return true; // Optional, will be auto-detected
        return ['development', 'staging', 'production'].includes(value);
      }
    },
    EXPO_PUBLIC_DEBUG: {
      required: false,
      type: 'boolean',
      customValidator: (value: any) => {
        if (!value) return true; // Optional
        return typeof value === 'boolean' || value === 'true' || value === 'false';
      }
    },
  };

  private static getEnv(): Record<string, any> {
    try {
      return (typeof process !== 'undefined' && (process as any).env) || {};
    } catch {
      return {};
    }
  }

  static validateEnvironment(): EnvironmentValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    let environment = 'development';
    const env = this.getEnv();

    // Validate each environment variable
    Object.entries(this.validationRules).forEach(([varName, rule]) => {
      const value = env[varName];
      
      // Check if required variable is missing
      if (rule.required && !value) {
        errors.push(`Required environment variable ${varName} is missing`);
        return;
      }

      // Skip validation for optional variables that are not set
      if (!value && !rule.required) {
        return;
      }

      // Type validation
      if (!this.validateType(value, rule.type)) {
        errors.push(`Environment variable ${varName} must be of type ${rule.type}`);
        return;
      }

      // Pattern validation
      if (rule.pattern && !rule.pattern.test(value)) {
        errors.push(`Environment variable ${varName} does not match required pattern`);
        return;
      }

      // Length validation
      if (rule.minLength && value.length < rule.minLength) {
        errors.push(`Environment variable ${varName} must be at least ${rule.minLength} characters long`);
        return;
      }

      // Custom validation
      if (rule.customValidator && !rule.customValidator(value)) {
        errors.push(`Environment variable ${varName} failed custom validation`);
        return;
      }
    });

    // Detect environment
    environment = this.detectEnvironment();

    // Environment-specific validations
    if (environment === 'production') {
      // Production-specific checks
      if (__DEV__) {
        warnings.push('App is in development mode but environment is detected as production');
      }
      
      if (!process.env.EXPO_PUBLIC_API_URL) {
        warnings.push('Production environment should have EXPO_PUBLIC_API_URL explicitly set');
      }
    } else if (environment === 'development') {
      // Development-specific checks
      if (!__DEV__) {
        warnings.push('App is in production mode but environment is detected as development');
      }
    }

    // Check for common misconfigurations
    this.checkCommonMisconfigurations(errors, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      environment,
    };
  }

  private static validateType(value: string, type: string): boolean {
    switch (type) {
      case 'string':
        return typeof value === 'string';
      case 'number':
        return !isNaN(Number(value));
      case 'boolean':
        return value === 'true' || value === 'false';
      case 'url':
        try {
          new URL(value);
          return true;
        } catch {
          return false;
        }
      default:
        return true;
    }
  }

  private static detectEnvironment(): string {
    // Check explicit environment variable
    const env = this.getEnv();
    const nodeEnv = env.NODE_ENV;
    if (nodeEnv && ['development', 'staging', 'production'].includes(nodeEnv)) {
      return nodeEnv;
    }

    // Check Expo configuration
    const releaseChannel = Constants.expoConfig?.extra?.eas?.BUILD_ID;
    if (releaseChannel) {
      return 'staging';
    }

    // Check if in development mode
    if (__DEV__) {
      return 'development';
    }

    // Default to production
    return 'production';
  }

  private static checkCommonMisconfigurations(errors: string[], warnings: string[]): void {
    // Check for localhost URLs in what might be production
    const env = this.getEnv();
    const apiUrl = env.EXPO_PUBLIC_API_URL;
    if (apiUrl && apiUrl.includes('localhost') && !__DEV__) {
      warnings.push('Using localhost URL in non-development environment');
    }

    // Check for insecure URLs in production
    if (apiUrl && apiUrl.startsWith('http://') && !__DEV__) {
      warnings.push('Using HTTP instead of HTTPS in production environment');
    }
  }

  static getRequiredEnvironmentVars(): string[] {
    return Object.entries(this.validationRules)
      .filter(([_, rule]) => rule.required)
      .map(([varName, _]) => varName);
  }

  static getOptionalEnvironmentVars(): string[] {
    return Object.entries(this.validationRules)
      .filter(([_, rule]) => !rule.required)
      .map(([varName, _]) => varName);
  }

  static getEnvironmentSummary(): {
    environment: string;
    isDebug: boolean;
    platform: string;
    apiConfigured: boolean;
    totalVars: number;
    configuredVars: number;
  } {
    const environment = this.detectEnvironment();
    const allVars = [...this.getRequiredEnvironmentVars(), ...this.getOptionalEnvironmentVars()];
    const env = this.getEnv();
    const configuredVars = allVars.filter(varName => env[varName] !== undefined);

    return {
      environment,
      isDebug: __DEV__,
      platform: Constants.platform?.ios ? 'ios' : Constants.platform?.android ? 'android' : 'web',
      apiConfigured: !!env.EXPO_PUBLIC_API_URL,
      totalVars: allVars.length,
      configuredVars: configuredVars.length,
    };
  }

  static validateApiConnectivity(apiUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      fetch(`${apiUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
        },
      })
        .then(response => {
          clearTimeout(timeoutId);
          resolve(response.ok);
        })
        .catch(() => {
          clearTimeout(timeoutId);
          resolve(false);
        });
    });
  }

  static async validateFullEnvironment(): Promise<EnvironmentValidationResult & {
    apiConnectivity?: boolean;
    recommendations: string[];
  }> {
    const validation = this.validateEnvironment();
    const recommendations: string[] = [];

    // Add recommendations based on validation results
    if (validation.warnings.length > 0) {
      recommendations.push('Consider addressing warnings for better stability');
    }

    if (validation.environment === 'development') {
      recommendations.push('Ensure API server is running and accessible');
      recommendations.push('Consider setting EXPO_PUBLIC_API_URL for faster startup');
    }

    if (validation.environment === 'production') {
      recommendations.push('Verify all required environment variables are set');
      recommendations.push('Ensure HTTPS is used for API URLs');
    }

    // Test API connectivity if URL is configured
    let apiConnectivity: boolean | undefined;
    const env = this.getEnv();
    const apiUrl = env.EXPO_PUBLIC_API_URL;
    if (apiUrl) {
      try {
        apiConnectivity = await this.validateApiConnectivity(apiUrl);
        if (!apiConnectivity) {
          recommendations.push('API server is not accessible - check network and server status');
        }
      } catch (error) {
        recommendations.push('Could not test API connectivity');
      }
    }

    return {
      ...validation,
      apiConnectivity,
      recommendations,
    };
  }
}

export default EnvironmentValidator;
