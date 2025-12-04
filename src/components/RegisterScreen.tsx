import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  Animated,
  TouchableWithoutFeedback,
  Keyboard,
  Dimensions
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons'; // Assuming you're using Expo or have icons installed

const { width } = Dimensions.get('window');

const RegisterScreen = ({ onRegister, onSwitchToLogin }: { onRegister: (user: any, token: string) => void, onSwitchToLogin: () => void }) => {
  const { register, user, token } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleInitial, setMiddleInitial] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [shakeAnimation] = useState(new Animated.Value(0));

  const shakeForm = () => {
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const validateForm = () => {
    let isValid = true;
    const errors = [];

    if (!firstName.trim()) {
      errors.push('First name is required');
      isValid = false;
    }
    if (!lastName.trim()) {
      errors.push('Last name is required');
      isValid = false;
    }
    if (!email.trim()) {
      errors.push('Email is required');
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.push('Please enter a valid email');
      isValid = false;
    }
    if (!password.trim()) {
      errors.push('Password is required');
      isValid = false;
    } else if (password.length < 8) {
      errors.push('Password must be at least 8 characters');
      isValid = false;
    }
    if (!passwordConfirmation.trim()) {
      errors.push('Please confirm your password');
      isValid = false;
    } else if (password !== passwordConfirmation) {
      errors.push('Passwords do not match');
      isValid = false;
    }

    if (!isValid) {
      shakeForm();
      Alert.alert(
        'Missing Information',
        errors.join('\n'),
        [{ text: 'OK', style: 'default' }]
      );
    }

    return isValid;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const success = await register({ 
        firstName: firstName.trim(), 
        middleInitial: middleInitial.trim(), 
        lastName: lastName.trim(), 
        email: email.trim().toLowerCase(), 
        password, 
        passwordConfirmation 
      });
      
      if (success) {
        Alert.alert(
          '🎉 Success!',
          'Your account has been created successfully',
          [{ text: 'Continue', onPress: () => {
            setTimeout(() => {
              if (typeof onRegister === 'function') {
                onRegister(user, token || '');
              }
            }, 100);
          }}]
        );
      }
    } catch (err) {
      console.error('Registration failed:', err);
      Alert.alert(
        'Registration Failed',
        'Unable to connect to server. Please check your internet connection and try again.',
        [{ text: 'OK', style: 'cancel' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const getInputStyle = (fieldName: string) => {
    if (focusedField === fieldName) {
      return [styles.input, styles.inputFocused];
    }
    return styles.input;
  };

  const renderPasswordStrength = () => {
    if (!password) return null;
    
    let strength = 0;
    let color = '#ff4444';
    let text = 'Weak';
    
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    if (strength >= 4) {
      color = '#00C851';
      text = 'Strong';
    } else if (strength >= 2) {
      color = '#ffbb33';
      text = 'Medium';
    }
    
    return (
      <View style={styles.passwordStrengthContainer}>
        <View style={styles.strengthBarContainer}>
          {[1, 2, 3, 4].map((index) => (
            <View 
              key={index} 
              style={[
                styles.strengthBar,
                { backgroundColor: index <= strength ? color : '#e0e0e0' }
              ]} 
            />
          ))}
        </View>
        <Text style={[styles.strengthText, { color }]}>{text}</Text>
      </View>
    );
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View 
            style={[
              styles.formContainer,
              { transform: [{ translateX: shakeAnimation }] }
            ]}
          >
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Ionicons name="person-add" size={40} color="#fff" />
              </View>
              <Text style={styles.title}>Create Your Account</Text>
              <Text style={styles.subtitle}>Join our community today</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Personal Information</Text>
              
              <View style={styles.nameRow}>
                <View style={styles.nameInputContainer}>
                  <Text style={styles.label}>First Name *</Text>
                  <TextInput 
                    style={[getInputStyle('firstName'), styles.nameInput]} 
                    placeholder="John" 
                    value={firstName} 
                    onChangeText={setFirstName}
                    onFocus={() => setFocusedField('firstName')}
                    onBlur={() => setFocusedField(null)}
                    editable={!loading}
                  />
                </View>
                
                <View style={styles.middleInputContainer}>
                  <Text style={styles.label}>MI</Text>
                  <TextInput 
                    style={[getInputStyle('middleInitial'), styles.middleInput]} 
                    placeholder="A" 
                    value={middleInitial} 
                    onChangeText={text => setMiddleInitial(text.toUpperCase().replace(/[^A-Z]/g, ''))} 
                    maxLength={2}
                    onFocus={() => setFocusedField('middleInitial')}
                    onBlur={() => setFocusedField(null)}
                    editable={!loading}
                  />
                </View>
                
                <View style={styles.nameInputContainer}>
                  <Text style={styles.label}>Last Name *</Text>
                  <TextInput 
                    style={[getInputStyle('lastName'), styles.nameInput]} 
                    placeholder="Doe" 
                    value={lastName} 
                    onChangeText={setLastName}
                    onFocus={() => setFocusedField('lastName')}
                    onBlur={() => setFocusedField(null)}
                    editable={!loading}
                  />
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Email Address *</Text>
                <View style={styles.emailContainer}>
                  <Ionicons name="mail-outline" size={20} color="#666" style={styles.inputIcon} />
                  <TextInput 
                    placeholder="john@example.com" 
                    value={email} 
                    onChangeText={setEmail} 
                    keyboardType="email-address" 
                    autoCapitalize="none" 
                    style={[getInputStyle('email'), styles.inputWithIcon]} 
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    editable={!loading}
                  />
                </View>
              </View>

              <Text style={styles.sectionTitle}>Account Security</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Password *</Text>
                <View style={styles.passwordContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color="#666" style={styles.inputIcon} />
                  <TextInput 
                    placeholder="At least 8 characters" 
                    value={password} 
                    onChangeText={setPassword} 
                    secureTextEntry={!showPassword}
                    style={[getInputStyle('password'), styles.inputWithIcon, styles.passwordInput]} 
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    editable={!loading}
                  />
                  <TouchableOpacity 
                    style={styles.eyeIcon} 
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons 
                      name={showPassword ? "eye-off-outline" : "eye-outline"} 
                      size={20} 
                      color="#666" 
                    />
                  </TouchableOpacity>
                </View>
                {renderPasswordStrength()}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Confirm Password *</Text>
                <View style={styles.passwordContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color="#666" style={styles.inputIcon} />
                  <TextInput 
                    placeholder="Re-enter your password" 
                    value={passwordConfirmation} 
                    onChangeText={setPasswordConfirmation} 
                    secureTextEntry={!showConfirmPassword}
                    style={[getInputStyle('confirmPassword'), styles.inputWithIcon, styles.passwordInput]} 
                    onFocus={() => setFocusedField('confirmPassword')}
                    onBlur={() => setFocusedField(null)}
                    editable={!loading}
                  />
                  <TouchableOpacity 
                    style={styles.eyeIcon} 
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <Ionicons 
                      name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} 
                      size={20} 
                      color="#666" 
                    />
                  </TouchableOpacity>
                </View>
                {password && passwordConfirmation && password === passwordConfirmation && (
                  <View style={styles.matchIndicator}>
                    <Ionicons name="checkmark-circle" size={16} color="#00C851" />
                    <Text style={styles.matchText}>Passwords match</Text>
                  </View>
                )}
              </View>

              <View style={styles.requirements}>
                <Text style={styles.requirementsTitle}>Password Requirements:</Text>
                <View style={styles.requirementItem}>
                  <Ionicons 
                    name={password.length >= 8 ? "checkmark-circle" : "ellipse-outline"} 
                    size={16} 
                    color={password.length >= 8 ? '#00C851' : '#666'} 
                  />
                  <Text style={styles.requirementText}>At least 8 characters</Text>
                </View>
                <View style={styles.requirementItem}>
                  <Ionicons 
                    name={/[A-Z]/.test(password) ? "checkmark-circle" : "ellipse-outline"} 
                    size={16} 
                    color={/[A-Z]/.test(password) ? '#00C851' : '#666'} 
                  />
                  <Text style={styles.requirementText}>One uppercase letter</Text>
                </View>
                <View style={styles.requirementItem}>
                  <Ionicons 
                    name={/[0-9]/.test(password) ? "checkmark-circle" : "ellipse-outline"} 
                    size={16} 
                    color={/[0-9]/.test(password) ? '#00C851' : '#666'} 
                  />
                  <Text style={styles.requirementText}>One number</Text>
                </View>
              </View>

              <TouchableOpacity 
                onPress={handleRegister} 
                style={[styles.button, loading && styles.buttonDisabled]} 
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <>
                    <Ionicons name="person-add" size={20} color="white" style={styles.buttonIcon} />
                    <Text style={styles.buttonText}>Create Account</Text>
                  </>
                )}
              </TouchableOpacity>

              <View style={styles.dividerContainer}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>Already have an account?</Text>
                <View style={styles.divider} />
              </View>

              <TouchableOpacity 
                onPress={onSwitchToLogin} 
                style={styles.switchButton}
                disabled={loading}
              >
                <Ionicons name="log-in-outline" size={20} color="#800000" style={styles.switchButtonIcon} />
                <Text style={styles.switchButtonText}>Sign In to Existing Account</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#800000',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  formContainer: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 8,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 20,
    marginTop: 10,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  nameInputContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  middleInputContainer: {
    flex: 0.3,
    marginHorizontal: 4,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  inputFocused: {
    borderColor: '#800000',
    backgroundColor: '#fff',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  nameInput: {
    flex: 1,
  },
  middleInput: {
    textAlign: 'center',
  },
  emailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: 16,
    zIndex: 1,
  },
  inputWithIcon: {
    paddingLeft: 48,
  },
  passwordInput: {
    flex: 1,
  },
  eyeIcon: {
    position: 'absolute',
    right: 16,
    padding: 8,
  },
  passwordStrengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  strengthBarContainer: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 12,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginHorizontal: 2,
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
  },
  matchIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  matchText: {
    fontSize: 14,
    color: '#00C851',
    marginLeft: 6,
    fontWeight: '500',
  },
  requirements: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 16,
    marginBottom: 24,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 12,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  requirementText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 10,
  },
  button: {
    backgroundColor: '#800000',
    padding: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonIcon: {
    marginRight: 10,
  },
  buttonText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 16,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#666',
    fontSize: 14,
  },
  switchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#fafafa',
  },
  switchButtonIcon: {
    marginRight: 10,
  },
  switchButtonText: {
    color: '#800000',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default RegisterScreen;