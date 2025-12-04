// App.tsx
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { enableScreens } from 'react-native-screens';
import { ModernDesignSystem, ModernStyles } from './src/styles/ModernDesignSystem';
import ModernBottomNavigation from './src/components/ModernBottomNavigation';

// Screens
import LoginScreenModern from './src/components/LoginScreenModern';
import RegisterScreen from './src/components/RegisterScreen';
import ProductCatalogScreen from './src/components/ProductCatalogScreen';
import ProductDetailScreen from './src/components/ProductDetailScreen';
import CustomOrderScreen from './src/components/CustomOrderScreen';
import CartScreen from './src/components/CartScreen';
import ProfileScreen from './src/components/ProfileScreen';

enableScreens(); // Fixes header and memory issues

type RootStackParamList = {
  Products: undefined;
  Login: undefined;
  Register: undefined;
  ProductDetail: { productId: number };
  CustomOrder: undefined;
  Cart: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// -------------------- Error Boundary --------------------
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.errorTitle}>⚠️ Something went wrong</Text>
          <Text style={styles.errorText}>{String(this.state.error)}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

// -------------------- Wrapper Screens --------------------
const ProductCatalogScreenWrapper = ({ navigation }: any) => {
  return (
    <ProductCatalogScreen
      onProductSelect={(productId: number) => navigation.navigate('ProductDetail', { productId })}
      onBack={() => navigation.goBack()}
    />
  );
};

const LoginScreenWrapper = ({ navigation }: any) => {
  const handleLoginSuccess = () => {
    navigation.replace('Products'); // Replace stack to avoid going back to login
  };

  const handleSwitchToRegister = () => {
    navigation.navigate('Register');
  };

  return (
    <LoginScreenModern 
      onLogin={handleLoginSuccess} 
      onSwitchToRegister={handleSwitchToRegister} 
    />
  );
};

const RegisterScreenWrapper = ({ navigation }: any) => {
  const handleRegisterSuccess = () => {
    navigation.replace('Products'); // Replace stack to avoid going back to register
  };

  const handleSwitchToLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <RegisterScreen 
      onRegister={handleRegisterSuccess} 
      onSwitchToLogin={handleSwitchToLogin} 
    />
  );
};

const ProductDetailScreenWrapper = ({ navigation, route }: any) => {
  const { productId } = route.params;
  
  return (
    <ProductDetailScreen
      productId={productId}
      onBack={() => navigation.goBack()}
      onAddToCart={(productId) => {
        console.log('Add to cart:', productId);
        navigation.navigate('Cart');
      }}
      onBuyNow={(productId) => {
        console.log('Buy now:', productId);
        navigation.navigate('Cart');
      }}
      onCheckout={() => {
        console.log('Navigate to checkout');
        navigation.navigate('Cart');
      }}
    />
  );
};

const CartScreenWrapper = ({ navigation }: any) => {
  const { user } = useAuth();
  
  return <CartScreen />;
};

const ProfileScreenWrapper = ({ navigation }: any) => {
  const { user, logout } = useAuth();
  
  const handleLogout = () => {
    logout();
    navigation.replace('Login');
  };
  
  return (
    <ProfileScreen
      user={user}
      onLogout={handleLogout}
      onNavigate={(screen: string) => {
        if (screen === 'cart') navigation.navigate('Cart');
        else if (screen === 'custom-orders' || screen === 'customorder') navigation.navigate('CustomOrder');
      }}
    />
  );
};

// -------------------- Authenticated Route --------------------
const AuthenticatedRoute = ({ children, navigation }: any) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <ActivityIndicator size="large" style={{ flex: 1 }} />;

  if (!isAuthenticated) {
    // Redirect automatically without returning null
    useEffect(() => {
      navigation.replace('Login');
    }, []);
    return <ActivityIndicator size="large" style={{ flex: 1 }} />;
  }

  return <>{children}</>;
};

// -------------------- Main Navigator --------------------
const AppNavigator = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <ActivityIndicator size="large" style={{ flex: 1 }} />;

  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{ headerShown: true }}
    >
      <Stack.Screen name="Products" component={ProductCatalogScreenWrapper} options={{ 
        title: 'Yakan Ecommerce',
        headerStyle: { backgroundColor: ModernDesignSystem.colors.primary[500] },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: 'bold' }
      }} />
      <Stack.Screen name="Login" component={LoginScreenWrapper} options={{ title: 'Login' }} />
      <Stack.Screen name="Register" component={RegisterScreenWrapper} options={{ title: 'Create Account' }} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreenWrapper} options={{ title: 'Product Details' }} />
      <Stack.Screen name="Cart" component={CartScreenWrapper} options={{ 
        title: 'Shopping Cart',
        headerStyle: { backgroundColor: ModernDesignSystem.colors.primary[500] },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: 'bold' }
      }} />
      <Stack.Screen name="Profile" component={ProfileScreenWrapper} options={{ 
        title: 'My Profile',
        headerStyle: { backgroundColor: ModernDesignSystem.colors.primary[500] },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: 'bold' }
      }} />
      <Stack.Screen name="CustomOrder" options={{ title: 'Custom Orders' }}>
        {props => (
          <AuthenticatedRoute navigation={props.navigation}>
            <CustomOrderScreen
              onNavigate={(screen: string) => {
                if (screen === 'login') {
                  props.navigation.replace('Login');
                }
              }}
            />
          </AuthenticatedRoute>
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
};

// -------------------- App Entry --------------------
export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </AuthProvider>
    </ErrorBoundary>
  );
}

// -------------------- Styles --------------------
const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorTitle: { fontSize: 20, fontWeight: 'bold', color: '#e74c3c', marginBottom: 10, textAlign: 'center' },
  errorText: { fontSize: 12, color: '#666', fontFamily: 'monospace' },
});
