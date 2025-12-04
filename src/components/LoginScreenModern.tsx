import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  Alert, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  TouchableOpacity,
  Animated,
  TouchableWithoutFeedback,
  Keyboard,
  Dimensions,
  SafeAreaView
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { Button, Input, Card } from './ui';
import ModernDesignSystem from '../styles/ModernDesignSystem';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const isSmallDevice = width < 375;

const LoginScreen = ({ onLogin, onSwitchToRegister }: { onLogin: (user: any, token: string) => void, onSwitchToRegister: () => void }) => {
  const { login, user, token } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [shakeAnimation] = useState(new Animated.Value(0));
  const [logoScale] = useState(new Animated.Value(1));
  const [formError, setFormError] = useState<string | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  const emailRef = useRef<any>(null);
  const passwordRef = useRef<any>(null);

  useEffect(() => {
    // Animate logo on mount
    Animated.spring(logoScale, {
      toValue: 1.05,
      tension: 25,
      friction: 8,
      useNativeDriver: true,
    }).start();

    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => setIsKeyboardVisible(true)
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => setIsKeyboardVisible(false)
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const shakeForm = () => {
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 8, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -8, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 6, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -6, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  };

  const validateForm = () => {
    setFormError(null);
    
    if (!email.trim()) {
      setFormError('Please enter your email address');
      emailRef.current?.focus();
      shakeForm();
      return false;
    }
    
    if (!/\S+@\S+\.\S+/.test(email)) {
      setFormError('Please enter a valid email address');
      emailRef.current?.focus();
      shakeForm();
      return false;
    }
    
    if (!password.trim()) {
      setFormError('Please enter your password');
      passwordRef.current?.focus();
      shakeForm();
      return false;
    }
    
    return true;
  };

  const handleLogin = async () => {
    Keyboard.dismiss();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await login(email.trim().toLowerCase(), password);
      
      if (result.success) {
        // Success animation
        Animated.parallel([
          Animated.timing(logoScale, {
            toValue: 1.15,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.spring(logoScale, {
            toValue: 1,
            tension: 150,
            friction: 8,
            useNativeDriver: true,
          }),
        ]).start();

        Alert.alert(
          '✨ Welcome Back!',
          'You have successfully signed in to your account.',
          [
            {
              text: 'Continue',
              onPress: () => {
                setTimeout(() => {
                  if (typeof onLogin === 'function') {
                    onLogin(user, token || '');
                  }
                }, 100);
              }
            }
          ]
        );
      } else {
        const message = (result as any)?.message || 'Invalid email or password';
        setFormError(message);
        shakeForm();
      }
    } catch (err: any) {
      console.error('Login error:', err);
      
      let errorMessage = 'Unable to connect to server.';
      
      if (err.message?.includes('network')) {
        errorMessage = 'Network connection error. Please check your internet.';
      } else if (err.message?.includes('timeout')) {
        errorMessage = 'Connection timeout. Please try again.';
      }
      
      Alert.alert(
        'Connection Error',
        errorMessage,
        [{ text: 'OK', style: 'cancel' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Reset Password',
      'A password reset link will be sent to your email address.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Send Reset Link', 
          style: 'default',
          onPress: () => {
            Alert.alert('Reset Email Sent', 'Check your email for password reset instructions.');
          }
        }
      ]
    );
  };

  
  const getInputProps = (fieldName: string) => ({
    onFocus: () => setFocusedField(fieldName),
    onBlur: () => setFocusedField(null),
    ref: fieldName === 'email' ? emailRef : passwordRef,
    editable: !loading,
    variant: focusedField === fieldName ? 'focused' : 'default' as const,
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ModernDesignSystem.colors.primary[700] }}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView 
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView 
            contentContainerStyle={{ 
              flexGrow: 1,
              paddingHorizontal: isSmallDevice ? 16 : 24,
              paddingVertical: isSmallDevice ? 20 : 32,
              justifyContent: 'center',
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <Animated.View 
              style={[
                { 
                  width: '100%',
                  alignSelf: 'center',
                },
                { transform: [{ translateX: shakeAnimation }] }
              ]}
            >
              {/* Header with Logo - Hidden when keyboard is visible on small devices */}
              {(!isKeyboardVisible || !isSmallDevice) && (
                <View style={{ 
                  alignItems: 'center', 
                  marginBottom: isSmallDevice ? 24 : 32,
                  marginTop: isSmallDevice ? 8 : 0,
                }}>
                  <Animated.View 
                    style={{
                      width: isSmallDevice ? 80 : 90,
                      height: isSmallDevice ? 80 : 90,
                      borderRadius: isSmallDevice ? 40 : 45,
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginBottom: 12,
                      ...ModernDesignSystem.shadows.lg,
                      transform: [{ scale: logoScale }],
                      borderWidth: 2,
                      borderColor: 'rgba(255, 255, 255, 0.25)',
                    }}
                  >
                    <MaterialCommunityIcons 
                      name="shield-lock-outline" 
                      size={isSmallDevice ? 36 : 42} 
                      color={ModernDesignSystem.colors.surface.default} 
                    />
                  </Animated.View>
                  
                  <Text style={{
                    fontSize: isSmallDevice ? 28 : 32,
                    fontWeight: '800' as const,
                    color: ModernDesignSystem.colors.surface.default,
                    marginBottom: 4,
                    fontFamily: Platform.OS === 'ios' ? 'Avenir-Black' : 'Roboto-Black',
                  }}>
                    Yakan
                  </Text>
                  
                  <Text style={{
                    fontSize: isSmallDevice ? 10 : 12,
                    color: 'rgba(255, 255, 255, 0.7)',
                    letterSpacing: 2,
                    fontWeight: '500' as const,
                  }}>
                    SECURE PLATFORM
                  </Text>
                </View>
              )}

              {/* Welcome Text - Smaller on mobile */}
              <View style={{ 
                marginBottom: isSmallDevice ? 24 : 32,
                marginTop: isKeyboardVisible && isSmallDevice ? 20 : 0,
              }}>
                <Text style={{
                  fontSize: isSmallDevice ? 24 : 28,
                  fontWeight: '700' as const,
                  color: ModernDesignSystem.colors.surface.default,
                  marginBottom: isSmallDevice ? 4 : 8,
                  textAlign: 'center',
                  fontFamily: Platform.OS === 'ios' ? 'Avenir-Heavy' : 'Roboto-Bold',
                }}>
                  Welcome Back
                </Text>
                <Text style={{
                  fontSize: isSmallDevice ? 14 : 16,
                  color: 'rgba(255, 255, 255, 0.8)',
                  textAlign: 'center',
                  lineHeight: 22,
                  paddingHorizontal: isSmallDevice ? 20 : 0,
                }}>
                  Sign in to access your secure account
                </Text>
              </View>

              {/* Login Form Card */}
              <Card 
                variant="elevated" 
                padding={isSmallDevice ? 20 : 24}
                style={{
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  backgroundColor: ModernDesignSystem.colors.surface.default,
                  borderRadius: 16,
                  ...ModernDesignSystem.shadows.md,
                }}
              >
                {/* Form Error Message */}
                {formError && (
                  <View style={{
                    backgroundColor: ModernDesignSystem.colors.semantic.error[50],
                    borderWidth: 1,
                    borderColor: ModernDesignSystem.colors.semantic.error[200],
                    borderRadius: 12,
                    padding: isSmallDevice ? 12 : 16,
                    marginBottom: isSmallDevice ? 16 : 20,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}>
                    <Ionicons 
                      name="alert-circle-outline" 
                      size={18} 
                      color={ModernDesignSystem.colors.semantic.error[600]} 
                      style={{ marginRight: 12 }}
                    />
                    <Text style={{
                      flex: 1,
                      fontSize: isSmallDevice ? 12 : 14,
                      color: ModernDesignSystem.colors.semantic.error[700],
                      fontWeight: '500' as const,
                    }}>
                      {formError}
                    </Text>
                  </View>
                )}

                {/* Email Input */}
                <View style={{ marginBottom: isSmallDevice ? 16 : 20 }}>
                  <Text style={{
                    fontSize: isSmallDevice ? 13 : 14,
                    fontWeight: '600' as const,
                    color: ModernDesignSystem.colors.neutral[700],
                    marginBottom: 6,
                  }}>
                    Email Address
                  </Text>
                  <Input
                    placeholder="Enter your email"
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      setFormError(null);
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    leftIcon={<Ionicons name="mail-outline" size={20} color={ModernDesignSystem.colors.neutral[500]} />}
                    {...getInputProps('email')}
                    style={{
                      height: isSmallDevice ? 48 : 52,
                    }}
                  />
                </View>
                
                {/* Password Input */}
                <View style={{ marginBottom: isSmallDevice ? 16 : 20 }}>
                  <View style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}>
                    <Text style={{
                      fontSize: isSmallDevice ? 13 : 14,
                      fontWeight: '600' as const,
                      color: ModernDesignSystem.colors.neutral[700],
                    }}>
                      Password
                    </Text>
                    <TouchableOpacity 
                      onPress={handleForgotPassword}
                      disabled={loading}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={{
                        fontSize: isSmallDevice ? 12 : 13,
                        color: ModernDesignSystem.colors.primary[600],
                        fontWeight: '500' as const,
                      }}>
                        Forgot Password?
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Input
                    placeholder="Enter your password"
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      setFormError(null);
                    }}
                    secureTextEntry={!showPassword}
                    autoComplete="password"
                    leftIcon={<Ionicons name="lock-closed-outline" size={20} color={ModernDesignSystem.colors.neutral[500]} />}
                    rightIcon={
                      <TouchableOpacity 
                        onPress={() => setShowPassword(!showPassword)}
                        disabled={loading}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={{ padding: 4 }}
                      >
                        <Ionicons 
                          name={showPassword ? "eye-off-outline" : "eye-outline"} 
                          size={20} 
                          color={ModernDesignSystem.colors.neutral[500]} 
                        />
                      </TouchableOpacity>
                    }
                    {...getInputProps('password')}
                    style={{
                      height: isSmallDevice ? 48 : 52,
                    }}
                  />
                </View>

                {/* Remember Me & Quick Actions */}
                <View style={{ 
                  flexDirection: 'row', 
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: isSmallDevice ? 20 : 24,
                  marginTop: 4,
                }}>
                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center' }}
                    onPress={() => setRememberMe(!rememberMe)}
                    disabled={loading}
                    activeOpacity={0.7}
                  >
                    <View style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      borderWidth: 2,
                      borderColor: rememberMe ? ModernDesignSystem.colors.primary[600] : ModernDesignSystem.colors.neutral[300],
                      backgroundColor: rememberMe ? ModernDesignSystem.colors.primary[600] : 'transparent',
                      marginRight: 10,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                      {rememberMe && (
                        <Ionicons name="checkmark" size={14} color="white" />
                      )}
                    </View>
                    <Text style={{
                      fontSize: isSmallDevice ? 13 : 14,
                      color: ModernDesignSystem.colors.neutral[700],
                    }}>
                      Remember me
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center' }}
                    onPress={() => {
                      setEmail('');
                      setPassword('');
                      setFormError(null);
                      emailRef.current?.focus();
                    }}
                    disabled={loading}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="refresh-outline" size={16} color={ModernDesignSystem.colors.neutral[500]} />
                    <Text style={{
                      fontSize: isSmallDevice ? 12 : 13,
                      color: ModernDesignSystem.colors.neutral[600],
                      marginLeft: 6,
                    }}>
                      Clear form
                    </Text>
                  </TouchableOpacity>
                </View>

                
                {/* Login Button */}
                <Button
                  title="Sign In"
                  onPress={handleLogin}
                  loading={loading}
                  disabled={loading}
                  variant="primary"
                  size="lg"
                  style={{ 
                    marginBottom: isSmallDevice ? 16 : 20,
                    height: isSmallDevice ? 52 : 56,
                    borderRadius: 14,
                    shadowColor: ModernDesignSystem.colors.primary[600],
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.2,
                    shadowRadius: 8,
                    elevation: 4,
                  }}
                  textStyle={{
                    fontSize: isSmallDevice ? 16 : 17,
                    fontWeight: '600',
                  }}
                />

                {/* Divider */}
                <View style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  marginBottom: isSmallDevice ? 16 : 20,
                  marginTop: 8,
                }}>
                  <View style={{ 
                    flex: 1, 
                    height: 1, 
                    backgroundColor: ModernDesignSystem.colors.neutral[200] 
                  }} />
                  <Text style={{ 
                    marginHorizontal: isSmallDevice ? 12 : 16,
                    color: ModernDesignSystem.colors.neutral[500],
                    fontSize: isSmallDevice ? 13 : 14,
                    fontWeight: '500' as const,
                  }}>
                    New to Yakan?
                  </Text>
                  <View style={{ 
                    flex: 1, 
                    height: 1, 
                    backgroundColor: ModernDesignSystem.colors.neutral[200] 
                  }} />
                </View>

                {/* Register Button */}
                <Button
                  title="Create Account"
                  onPress={onSwitchToRegister}
                  disabled={loading}
                  variant="outline"
                  size="lg"
                  style={{
                    height: isSmallDevice ? 52 : 56,
                    borderRadius: 14,
                    borderWidth: 2,
                  }}
                  textStyle={{
                    fontSize: isSmallDevice ? 16 : 17,
                    fontWeight: '600',
                  }}
                />
              </Card>

              {/* Footer - Hidden when keyboard is visible */}
              {!isKeyboardVisible && (
                <View style={{ 
                  marginTop: isSmallDevice ? 24 : 32,
                  alignItems: 'center',
                  paddingHorizontal: 20,
                }}>
                  <Text style={{
                    fontSize: isSmallDevice ? 11 : 12,
                    color: 'rgba(255, 255, 255, 0.6)',
                    textAlign: 'center',
                    lineHeight: 18,
                  }}>
                    © {new Date().getFullYear()} Yakan Platform • Version 2.1.0 • Secure Login
                  </Text>
                  <Text style={{
                    fontSize: isSmallDevice ? 10 : 11,
                    color: 'rgba(255, 255, 255, 0.4)',
                    textAlign: 'center',
                    marginTop: 4,
                  }}>
                    By continuing, you agree to our Terms & Privacy Policy
                  </Text>
                </View>
              )}
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

export default LoginScreen;