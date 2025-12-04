import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

const LoginScreen = ({ onLogin, onSwitchToRegister }: { onLogin: (user: any, token: string) => void, onSwitchToRegister: () => void }) => {
  const { login, user, token } = useAuth();

  console.log('LoginScreen props:', { onLogin: typeof onLogin, onLogin: onLogin, onSwitchToRegister: typeof onSwitchToRegister });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      return Alert.alert('Error', 'Please enter email and password');
    }

    setLoading(true);
    try {
      const success = await login(email, password);
      if (success) {
        Alert.alert('Success', 'Logged in successfully');
        console.log('About to call onLogin:', { onLogin: typeof onLogin, user, token });
        // Use a small delay to ensure AuthContext state is updated
        setTimeout(() => {
          if (typeof onLogin === 'function') {
            onLogin(user, token || '');
          } else {
            console.error('onLogin is not a function:', onLogin);
          }
        }, 100);
      }
    } catch (err) {
      console.error('Login failed:', err);
      Alert.alert('Login Failed', 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#800000' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, justifyContent: 'center' }}>
        <Text style={{ fontSize: 32, fontWeight: 'bold', color: 'white', marginBottom: 16 }}>Welcome Back</Text>
        <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16 }}>
          <TextInput placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={styles.input} />
          <TextInput placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry style={styles.input} />

          <TouchableOpacity onPress={handleLogin} style={styles.button} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Sign In</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={onSwitchToRegister} style={{ marginTop: 12 }}>
            <Text style={{ color: '#800000', textAlign: 'center', fontWeight: '600' }}>Create Account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, marginBottom: 16 },
  button: { backgroundColor: '#800000', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
});

export default LoginScreen;
