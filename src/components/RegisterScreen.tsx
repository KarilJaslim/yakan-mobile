import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

const RegisterScreen = ({ onRegister, onSwitchToLogin }: { onRegister: (user: any, token: string) => void, onSwitchToLogin: () => void }) => {
  const { register, user, token } = useAuth();

  console.log('RegisterScreen props:', { onRegister: typeof onRegister, onSwitchToLogin: typeof onSwitchToLogin });

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleInitial, setMiddleInitial] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim() || !passwordConfirmation.trim()) {
      return Alert.alert('Error', 'Please fill in all required fields');
    }
    if (password !== passwordConfirmation) return Alert.alert('Error', 'Passwords do not match');
    if (password.length < 8) return Alert.alert('Error', 'Password must be at least 8 characters');

    setLoading(true);
    try {
      const success = await register({ 
        firstName: firstName.trim(), 
        middleInitial: middleInitial.trim(), 
        lastName: lastName.trim(), 
        email: email.trim(), 
        password, 
        passwordConfirmation 
      });
      
      if (success) {
        Alert.alert('Success', 'Account created successfully');
        console.log('About to call onRegister:', { onRegister: typeof onRegister, user, token });
        // Use a small delay to ensure AuthContext state is updated
        setTimeout(() => {
          if (typeof onRegister === 'function') {
            onRegister(user, token || '');
          } else {
            console.error('onRegister is not a function:', onRegister);
          }
        }, 100);
      }
    } catch (err) {
      console.error('Registration failed:', err);
      Alert.alert('Registration Failed', 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#800000' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, justifyContent: 'center' }}>
        <Text style={{ fontSize: 32, fontWeight: 'bold', color: 'white', marginBottom: 16 }}>Create Account</Text>
        <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16 }}>
          <View style={styles.nameRow}>
            <TextInput 
              style={[styles.input, styles.nameInput]} 
              placeholder="First Name" 
              value={firstName} 
              onChangeText={setFirstName}
            />
            <TextInput 
              style={[styles.input, styles.middleInput]} 
              placeholder="MI" 
              value={middleInitial} 
              onChangeText={text => setMiddleInitial(text.toUpperCase())} 
              maxLength={2}
            />
            <TextInput 
              style={[styles.input, styles.nameInput]} 
              placeholder="Last Name" 
              value={lastName} 
              onChangeText={setLastName}
            />
          </View>

          <TextInput 
            placeholder="Email" 
            value={email} 
            onChangeText={setEmail} 
            keyboardType="email-address" 
            autoCapitalize="none" 
            style={styles.input} 
          />
          <TextInput 
            placeholder="Password" 
            value={password} 
            onChangeText={setPassword} 
            secureTextEntry 
            style={styles.input} 
          />
          <TextInput 
            placeholder="Confirm Password" 
            value={passwordConfirmation} 
            onChangeText={setPasswordConfirmation} 
            secureTextEntry 
            style={styles.input} 
          />

          <TouchableOpacity onPress={handleRegister} style={styles.button} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Create Account</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={onSwitchToLogin} style={{ marginTop: 12 }}>
            <Text style={{ color: '#800000', textAlign: 'center', fontWeight: '600' }}>Already have an account? Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, marginBottom: 16 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  nameInput: { flex: 1, marginHorizontal: 2 },
  middleInput: { flex: 0.3, marginHorizontal: 2 },
  button: { backgroundColor: '#800000', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
});

export default RegisterScreen;
