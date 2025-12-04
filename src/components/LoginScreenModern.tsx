import React, { useState } from 'react';
import { View, Text, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { Button, Input, Card } from './ui';
import ModernDesignSystem from '../styles/ModernDesignSystem';

const LoginScreen = ({ onLogin, onSwitchToRegister }: { onLogin: (user: any, token: string) => void, onSwitchToRegister: () => void }) => {
  const { login, user, token } = useAuth();


  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      return Alert.alert('Error', 'Please enter email and password');
    }

    setLoading(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        Alert.alert('Success', 'Logged in successfully');
        setTimeout(() => {
          if (typeof onLogin === 'function') {
            onLogin(user, token || '');
          }
        }, 100);
      }
    } catch (err) {
      Alert.alert('Login Failed', 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: ModernDesignSystem.colors.primary[700] }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: ModernDesignSystem.spacing[24], justifyContent: 'center' }}>
        <View style={{ alignItems: 'center', marginBottom: ModernDesignSystem.spacing[40] }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: ModernDesignSystem.colors.surface.default,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: ModernDesignSystem.spacing[12],
            ...ModernDesignSystem.shadows.lg
          }}>
            <Text style={{
              fontSize: ModernDesignSystem.typography.fontSize['4xl'],
              fontWeight: '700' as const,
              color: ModernDesignSystem.colors.primary[700],
              fontFamily: Platform.OS === 'ios' ? 'Avenir-Heavy' : 'Roboto-Bold',
            }}>Y</Text>
          </View>
          <Text style={{
            fontSize: ModernDesignSystem.typography.fontSize['2xl'],
            fontWeight: '600' as const,
            color: ModernDesignSystem.colors.surface.default,
            letterSpacing: 2,
          }}>Yakan</Text>
        </View>

        <Text style={{
          fontSize: ModernDesignSystem.typography.fontSize['3xl'],
          fontWeight: '700' as const,
          color: ModernDesignSystem.colors.surface.default,
          marginBottom: ModernDesignSystem.spacing[8],
          textAlign: 'center',
        }}>Welcome Back</Text>
        <Text style={{
          fontSize: ModernDesignSystem.typography.fontSize.base,
          color: 'rgba(255, 255, 255, 0.8)',
          marginBottom: ModernDesignSystem.spacing[32],
          textAlign: 'center',
        }}>Sign in to continue to your account</Text>

        <Card variant="elevated" padding={ModernDesignSystem.spacing[24]}>
          <View style={{ marginBottom: ModernDesignSystem.spacing[20] }}>
            <Input
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          
          <View style={{ marginBottom: ModernDesignSystem.spacing[20] }}>
            <Input
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={loading}
            disabled={loading}
            style={{ marginTop: ModernDesignSystem.spacing[8] }}
          />

          <TouchableOpacity onPress={onSwitchToRegister} style={{ marginTop: ModernDesignSystem.spacing[20], alignItems: 'center' }}>
            <Text style={{ color: ModernDesignSystem.colors.neutral[600], fontSize: ModernDesignSystem.typography.fontSize.sm }}>
              Don't have an account? <Text style={{ color: ModernDesignSystem.colors.primary[700], fontWeight: '600' as const }}>Create Account</Text>
            </Text>
          </TouchableOpacity>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};


export default LoginScreen;
