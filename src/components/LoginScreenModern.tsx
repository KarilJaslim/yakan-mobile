// Modern Login Screen Component with Advanced UI/UX
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
  Animated,
  Dimensions,
  StatusBar
} from 'react-native';
import { authApi } from '../services/apiTypes';
import { setAuthToken } from '../services/api';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface LoginScreenProps {
  onLogin: (user: any, token: string) => void;
  onSwitchToRegister: () => void;
}

const LoginScreenModern: React.FC<LoginScreenProps> = ({ onLogin, onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedInput, setFocusedInput] = useState<'email' | 'password' | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Animation values
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [scaleAnim] = useState(new Animated.Value(0.95));

  React.useEffect(() => {
    // Enhanced entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: false,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: false,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: false,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    // Enhanced validation
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }
    
    if (!password.trim()) {
      Alert.alert('Error', 'Please enter your password');
      return;
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.login(email.trim(), password);
      
      if (response.data.success) {
        const { user, token } = response.data.data;
        await setAuthToken(token);
        onLogin(user, token);
      } else {
        Alert.alert('Error', response.data.message || 'Login failed');
      }
    } catch (error: any) {
      // More detailed error handling
      let errorMessage = 'Login failed. Please try again.';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // Handle network errors specifically
      if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error')) {
        errorMessage = 'Unable to connect to server. Please check your internet connection and try again.';
      }
      
      // Handle timeout errors
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorMessage = 'Connection timeout. Please ensure:\n\n' +
                      '1. Laravel server is running (php artisan serve)\n' +
                      '2. Server is accessible at http://localhost:8000\n' +
                      '3. Check your firewall settings\n\n' +
                      'Try restarting the app after starting the server.';
      }
      
      Alert.alert('Login Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider: string) => {
    Alert.alert('Coming Soon', `${provider} login will be available soon!`);
  };

  const getInputStyle = (inputType: 'email' | 'password') => [
    styles.input,
    focusedInput === inputType && styles.inputFocused,
    { marginBottom: ModernDesignSystem.spacing[16] }
  ];

  return (
    <KeyboardAvoidingView 
      style={ModernStyles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor={ModernDesignSystem.colors.primary[500]} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Modern gradient background */}
        <View style={styles.backgroundOverlay} />
        
        {/* Header with logo and branding */}
        <Animated.View 
          style={[
            styles.headerContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
            }
          ]}
        >
          <View style={styles.logoContainer}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>Y</Text>
            </View>
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue to your account</Text>
        </Animated.View>

        {/* Login Form */}
        <Animated.View 
          style={[
            styles.formContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          {/* Email Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <TextInput
              style={getInputStyle('email')}
              placeholder="Enter your email"
              placeholderTextColor={ModernDesignSystem.colors.neutral[500]}
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocusedInput('email')}
              onBlur={() => setFocusedInput(null)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => {
                // Handle keyboard navigation - password field will be focused automatically
              }}
            />
          </View>

          {/* Password Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={[styles.passwordInput, getInputStyle('password')]}
                placeholder="Enter your password"
                placeholderTextColor={ModernDesignSystem.colors.neutral[500]}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedInput('password')}
                onBlur={() => setFocusedInput(null)}
                secureTextEntry={!showPassword}
                editable={!loading}
                autoComplete="password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPassword(!showPassword)}
                disabled={loading}
              >
                <Text style={styles.passwordToggleText}>
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Remember Me & Forgot Password */}
          <View style={styles.formOptions}>
            <TouchableOpacity
              style={styles.rememberMeContainer}
              onPress={() => setRememberMe(!rememberMe)}
              disabled={loading}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.rememberMeText}>Remember me</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.forgotPasswordButton}
              onPress={() => Alert.alert('Coming Soon', 'Password reset will be available soon!')}
              disabled={loading}
            >
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>

          {/* Login Button */}
          <TouchableOpacity
            style={[styles.loginButton, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.divider} />
          </View>

          {/* Social Login Buttons */}
          <View style={styles.socialButtonsContainer}>
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => handleSocialLogin('Google')}
              disabled={loading}
            >
              <View style={styles.googleIcon}>
                <Text style={styles.googleIconText}>G</Text>
              </View>
              <Text style={styles.socialButtonText}>Google</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => handleSocialLogin('Facebook')}
              disabled={loading}
            >
              <View style={styles.facebookIcon}>
                <Text style={styles.facebookIconText}>f</Text>
              </View>
              <Text style={styles.socialButtonText}>Facebook</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Sign Up Link */}
        <Animated.View 
          style={[
            styles.footerContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity
            style={styles.signUpButton}
            onPress={onSwitchToRegister}
            disabled={loading}
          >
            <Text style={styles.signUpText}>Sign Up</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  // Container styles
  scrollContainer: {
    flexGrow: 1,
    minHeight: screenHeight,
  },
  backgroundOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    opacity: 0.95,
  },

  // Header styles
  headerContainer: {
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? ModernDesignSystem.spacing[32] : ModernDesignSystem.spacing[24],
    paddingBottom: ModernDesignSystem.spacing[16],
    paddingHorizontal: ModernDesignSystem.spacing[16],
  },
  logoContainer: {
    marginBottom: ModernDesignSystem.spacing[16],
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.lg,
  },
  logoText: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '800',
    color: ModernDesignSystem.colors.primary[500],
  },
  title: {
    fontSize: screenWidth < 375 ? ModernDesignSystem.typography.fontSize.xl : ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '700',
    color: 'white',
    marginBottom: ModernDesignSystem.spacing[8],
    textAlign: 'center',
    paddingHorizontal: ModernDesignSystem.spacing[16],
  },
  subtitle: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    paddingHorizontal: ModernDesignSystem.spacing[16],
  },

  // Form styles
  formContainer: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderTopLeftRadius: ModernDesignSystem.borderRadius['3xl'],
    borderTopRightRadius: ModernDesignSystem.borderRadius['3xl'],
    paddingHorizontal: screenWidth < 375 ? ModernDesignSystem.spacing[12] : ModernDesignSystem.spacing[16],
    paddingTop: ModernDesignSystem.spacing[20],
    paddingBottom: ModernDesignSystem.spacing[16],
    ...ModernDesignSystem.shadows.lg,
    minHeight: screenHeight * 0.6,
  },
  inputContainer: {
    marginBottom: ModernDesignSystem.spacing[16],
  },
  inputLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[300],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[10],
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
  inputFocused: {
    borderColor: ModernDesignSystem.colors.primary[500],
    backgroundColor: 'white',
    ...ModernDesignSystem.shadows.sm,
  },
  passwordInputContainer: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 50,
  },
  passwordToggle: {
    position: 'absolute',
    right: ModernDesignSystem.spacing[12],
    top: '50%',
    marginTop: -12,
  },
  passwordToggleText: {
    fontSize: 18,
    color: ModernDesignSystem.colors.neutral[600],
  },

  // Form options
  formOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: ModernDesignSystem.borderRadius.sm,
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.neutral[300],
    marginRight: ModernDesignSystem.spacing[8],
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    borderColor: ModernDesignSystem.colors.primary[500],
  },
  checkboxText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[700],
  },
  forgotPassword: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '600',
  },

  // Button styles
  loginButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingVertical: ModernDesignSystem.spacing[14],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    alignItems: 'center',
    ...ModernDesignSystem.shadows.md,
  },
  loginButtonDisabled: {
    backgroundColor: ModernDesignSystem.colors.neutral[300],
    opacity: 0.7,
  },
  loginButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
  },
  loginButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ModernDesignSystem.spacing[8],
  },

  // Footer styles
  footer: {
    alignItems: 'center',
    paddingTop: ModernDesignSystem.spacing[24],
  },
  footerText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
  },
  signUpLink: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '600',
  },

  // Loading styles
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },

  // Additional missing styles
  checkmark: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: 'bold',
  },
  rememberMeText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[700],
  },
  forgotPasswordButton: {
    paddingVertical: ModernDesignSystem.spacing[4],
  },
  forgotPasswordText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '600',
  },
  buttonDisabled: {
    backgroundColor: ModernDesignSystem.colors.neutral[300],
    opacity: 0.7,
  },
  buttonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: ModernDesignSystem.spacing[20],
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: ModernDesignSystem.colors.neutral[200],
  },
  dividerText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
    paddingHorizontal: ModernDesignSystem.spacing[16],
  },
  socialButtonsContainer: {
    gap: ModernDesignSystem.spacing[12],
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    paddingVertical: ModernDesignSystem.spacing[16],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  socialButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '600',
  },
  googleIcon: {
    width: 24,
    height: 24,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: '#4285F4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ModernDesignSystem.spacing[8],
  },
  googleIconText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: 'bold',
  },
  facebookIcon: {
    width: 24,
    height: 24,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: '#1877F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ModernDesignSystem.spacing[8],
  },
  facebookIconText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: 'bold',
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: ModernDesignSystem.spacing[20],
  },
  footerTextWhite: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  signUpButton: {
    paddingVertical: ModernDesignSystem.spacing[4],
  },
  signUpText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: 'white',
    fontWeight: '700',
  },
});

export default LoginScreenModern;
