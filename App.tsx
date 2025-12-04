// App.tsx
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Linking } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { enableScreens } from 'react-native-screens';
import { ModernDesignSystem } from './src/styles/ModernDesignSystem';
import { Ionicons } from '@expo/vector-icons';

// Screens
import LoginScreenModern from './src/components/LoginScreenModern';
import RegisterScreen from './src/components/RegisterScreen';
import ProductCatalogScreen from './src/components/ProductCatalogScreen';
import ProductDetailScreen from './src/components/ProductDetailScreen';
import CustomOrderScreen from './src/components/CustomOrderScreen';
import CustomOrderCreateScreen from './src/components/CustomOrderCreateScreen';
import CartScreen from './src/components/CartScreen';
import ProfileScreen from './src/components/ProfileScreen';
import OrderScreen from './src/components/OrderScreen';
import EnhancedCheckoutScreen from './src/components/EnhancedCheckoutScreen';

enableScreens();

// -------------------- Stack & Tab --------------------
type RootStackParamList = {
  Main: undefined;
  Login: undefined;
  Register: undefined;
  ProductDetail: { productId: number };
  CustomOrder: undefined;
  CustomOrderCreate: undefined;
  Checkout: undefined;
};

type MainTabParamList = {
  Products: undefined;
  CustomOrder: undefined;
  Profile: undefined;
  Orders: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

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

// -------------------- Modern Bottom Navigation --------------------
const ModernBottomNavigation = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 2, borderTopColor: '#ddd', paddingVertical: 8, paddingHorizontal: 10, minHeight: 80 }}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const getIcon = (routeName: string) => {
          switch(routeName) {
            case 'Products': return 'home';
            case 'CustomOrder': return 'create';
            case 'Profile': return 'person';
            case 'Orders': return 'list';
            default: return 'help';
          }
        };

        return (
          <TouchableOpacity key={route.key} onPress={onPress} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 8 }}>
            <Ionicons 
              name={getIcon(route.name)} 
              size={24} 
              color={isFocused ? ModernDesignSystem.colors.primary[500] : '#888'} 
            />
            <Text style={{ color: isFocused ? ModernDesignSystem.colors.primary[500] : '#888', fontSize: 14, fontWeight: isFocused ? 'bold' : 'normal', marginTop: 4 }}>{route.name}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

// -------------------- Screen Wrappers --------------------
const ProductCatalogScreenWrapper = ({ navigation }: any) => (
  <ProductCatalogScreen
    onProductSelect={(productId: number) => navigation.navigate('ProductDetail', { productId })}
    onBack={() => navigation.goBack()}
    showCartIcon={true}
    onCartPress={() => navigation.navigate('Checkout')}
    onCheckout={() => navigation.navigate('Checkout')}
  />
);

const LoginScreenWrapper = ({ navigation }: any) => {
  const handleLoginSuccess = () => navigation.replace('Main');
  const handleSwitchToRegister = () => navigation.navigate('Register');
  return <LoginScreenModern onLogin={handleLoginSuccess} onSwitchToRegister={handleSwitchToRegister} />;
};

const RegisterScreenWrapper = ({ navigation }: any) => {
  const handleRegisterSuccess = () => navigation.replace('Main');
  const handleSwitchToLogin = () => navigation.navigate('Login');
  return <RegisterScreen onRegister={handleRegisterSuccess} onSwitchToLogin={handleSwitchToLogin} />;
};

const ProductDetailScreenWrapper = ({ navigation, route }: any) => {
  const { productId } = route.params;
  return (
    <ProductDetailScreen
      productId={productId}
      onBack={() => navigation.goBack()}
      onAddToCart={() => navigation.navigate('CustomOrder')}
      onBuyNow={() => navigation.navigate('Checkout')}
      onCheckout={() => navigation.navigate('Checkout')}
    />
  );
};

const CustomOrderScreenWrapper = ({ navigation }: any) => {
  const { user } = useAuth();
  const handleNavigateToOrders = () => navigation.navigate('Orders');
  return (
    <AuthenticatedRoute navigation={navigation}>
      <CustomOrderScreen
        onNavigate={(screen: string) => {
          if (screen === 'login') navigation.replace('Login');
          else if (screen === 'orders') navigation.navigate('Orders');
          else if (screen === 'custom-order-create') navigation.navigate('CustomOrderCreate');
        }}
      />
    </AuthenticatedRoute>
  );
};

const CustomOrderCreateScreenWrapper = ({ navigation }: any) => {
  const { user } = useAuth();
  // Wrapper for CustomOrderCreateScreen with navigation
  return (
    <AuthenticatedRoute navigation={navigation}>
      <CustomOrderCreateScreen
        onNavigate={(screen: string) => {
          if (screen === 'login') navigation.replace('Login');
          else if (screen === 'back') navigation.goBack();
        }}
      />
    </AuthenticatedRoute>
  );
};

const CheckoutScreenWrapper = ({ navigation }: any) => {
  const handleBack = () => navigation.goBack();
  const handleSuccess = (orderId: number) => {
    // Navigate to orders or success screen
    navigation.navigate('Orders');
  };
  const handleNavigateToOrders = () => {
    navigation.navigate('Orders');
  };
  
  return (
    <EnhancedCheckoutScreen
      onBack={handleBack}
      onSuccess={handleSuccess}
      onNavigateToOrders={handleNavigateToOrders}
      cartItems={[]} // Will be fetched by the component
      total={0} // Will be calculated by the component
    />
  );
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
        if (screen === 'custom-orders' || screen === 'customorder') navigation.navigate('CustomOrder');
        else if (screen === 'orders') navigation.navigate('Orders');
      }}
    />
  );
};

// -------------------- Authenticated Route --------------------
const AuthenticatedRoute = ({ children, navigation }: any) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <ActivityIndicator size="large" style={{ flex: 1 }} />;

  if (!isAuthenticated) {
    useEffect(() => {
      navigation.replace('Login');
    }, []);
    return <ActivityIndicator size="large" style={{ flex: 1 }} />;
  }

  return <>{children}</>;
};

// -------------------- Main Tabs --------------------
const MainTabs = () => (
  <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <ModernBottomNavigation {...props} />}>
    <Tab.Screen name="Products" component={ProductCatalogScreenWrapper} />
    <Tab.Screen name="CustomOrder" component={CustomOrderScreenWrapper} />
    <Tab.Screen name="Profile" component={ProfileScreenWrapper} />
    <Tab.Screen name="Orders" component={OrderScreen} />
  </Tab.Navigator>
);

// -------------------- Stack Navigator --------------------
const AppNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: true }} initialRouteName="Login">
    <Stack.Screen name="Login" component={LoginScreenWrapper} options={{ title: 'Login' }} />
    <Stack.Screen name="Register" component={RegisterScreenWrapper} options={{ title: 'Create Account' }} />
    <Stack.Screen 
      name="Main" 
      component={MainTabs} 
      options={{ headerShown: false }}
    />
    <Stack.Screen name="ProductDetail" component={ProductDetailScreenWrapper} options={{ title: 'Product Details' }} />
    <Stack.Screen name="CustomOrder" options={{ title: 'Custom Orders' }}>
      {props => (
        <AuthenticatedRoute navigation={props.navigation}>
          <CustomOrderScreen
            onNavigate={(screen: string) => {
              if (screen === 'login') props.navigation.replace('Login');
            }}
          />
        </AuthenticatedRoute>
      )}
    </Stack.Screen>
    <Stack.Screen name="CustomOrderCreate" component={CustomOrderCreateScreenWrapper} options={{ title: 'Create Custom Order' }} />
    <Stack.Screen name="Checkout" component={CheckoutScreenWrapper} options={{ title: 'Checkout' }} />
  </Stack.Navigator>
);

// -------------------- Deep Linking Handler --------------------
const DeepLinkingHandler = ({ children, navigationRef }: { children: React.ReactNode; navigationRef: React.RefObject<any> }) => {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const handleDeepLink = (url: string) => {
      try {
        const path = new URL(url).pathname;
        if (path.includes('product') || path.includes('catalog') || path.includes('qr')) {
          if (!isAuthenticated && navigationRef.current) {
            navigationRef.current.reset({ index: 0, routes: [{ name: 'Login' }] });
          }
        }
      } catch (error) {
        console.error('Error parsing deep link URL:', error);
      }
    };

    const getUrlAsync = async () => {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) handleDeepLink(initialUrl);
      } catch {}
    };

    let urlSubscription: any = null;
    try {
      urlSubscription = Linking.addEventListener('url', (event: { url: string }) => handleDeepLink(event.url));
    } catch {}

    getUrlAsync();
    return () => urlSubscription?.remove();
  }, [isAuthenticated]);

  return <>{children}</>;
};

// -------------------- App Entry --------------------
export default function App() {
  const navigationRef = React.useRef<any>(null);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <NavigationContainer
          ref={navigationRef}
          linking={{
            prefixes: ['yakanmobile://', 'https://yakanmobile.com'],
            config: {
              screens: {
                Login: 'login',
                Register: 'register',
                Main: 'main',
                ProductDetail: 'product/:id',
                CustomOrder: 'custom-order',
              },
            },
          }}
        >
          <DeepLinkingHandler navigationRef={navigationRef}>
            <AppNavigator />
          </DeepLinkingHandler>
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
