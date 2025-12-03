// Modern App Component with Advanced UI/UX
import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  Animated, 
  Dimensions, 
  PanResponder, 
  Modal, 
  Platform,
  StatusBar
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSafeTouchableProps } from '../utils/TouchEventManager';
import { 
  LazyLoginScreen, 
  LazyRegisterScreen, 
  LazyProductCatalogScreen, 
  LazyCartScreen, 
  LazyOrderScreen, 
  LazyCustomOrderScreen, 
  LazyCustomOrderWizardScreen,
  LazyProfileScreen,
  LazyTrackOrderScreen,
  LazyProductDetailScreen,
  ScreenPreloader
} from '../utils/LazyLoading';
import WishlistScreen from './WishlistScreen';
import LazyWrapper from '../utils/LazyLoading';
import CustomOrderScreen from './CustomOrderScreen';
import { PerformanceManager } from '../utils/Performance';
import { clearAuthToken, setAuthToken, initializeApi } from '../services/api';
import { authApi } from '../services/apiEndpoints';
import ErrorBoundary from './ErrorBoundary';
import ErrorHandler from '../utils/ErrorHandler';
import EnvironmentManager from '../config/environment';
import ModernBottomNavigation from './ModernBottomNavigation';
import { ModernDesignSystem, ModernStyles } from '../styles/ModernDesignSystem';
import ProductSearchTest from './ProductSearchTest';
import DiagnosticsScreen from './DiagnosticsScreen';
import ApiTestScreen from './ApiTestScreen';
import SimpleCustomOrderWizard from './SimpleCustomOrderWizard';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(true); // Temporarily set to true
  const [isLogin, setIsLogin] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [currentScreen, setCurrentScreen] = useState('products');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [screenDimensions, setScreenDimensions] = useState(Dimensions.get('window'));
  const slideAnimation = useRef(new Animated.Value(-250)).current;

  // Animation values
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.95));

  // Modern navigation items (e-commerce inspired) - 4 tabs including Custom Order
  const navigationItems = [
    { key: 'products', title: 'Shop', icon: '🛍️', activeIcon: '🛍️' },
    { key: 'custom-orders', title: 'Custom', icon: '🎨', activeIcon: '🎨' },
    { key: 'cart', title: 'Cart', icon: '🛒', activeIcon: '🛒' },
    { key: 'profile', title: 'Account', icon: '👤', activeIcon: '👤' },
  ];

  useEffect(() => {
    // Initialize API connection and error handlers
    const setupApp = async () => {
      try {
        PerformanceManager.startTimer('App Initialization');
        
        // Validate environment configuration
        const envManager = EnvironmentManager;
        const validation = envManager.getValidationStatus();
        
        if (!validation.isValid) {
          console.error('❌ Environment validation failed:', validation.errors);
          // In production, you might want to show an error screen
          if (validation.environment === 'production') {
            Alert.alert(
              'Configuration Error',
              'The app is not properly configured. Please contact support.',
              [{ text: 'OK' }]
            );
            return;
          }
        }
        
        // Log environment summary
        const envSummary = envManager.getEnvironmentSummary();
        console.log('📊 Environment Summary:', envSummary);
        
        // Setup global error handlers
        ErrorHandler.setupGlobalErrorHandlers();
        
        // Initialize API with automatic URL detection
        await initializeApi();
        
        // Check authentication status - TEMPORARILY DISABLED to reduce load
        // await checkAuthStatus();
        
        // Preload critical screens for better performance
        // ScreenPreloader.preloadCriticalScreens(); // Disabled to reduce load
        
        // Optimize performance
        await PerformanceManager.optimizePerformance();
        
        PerformanceManager.endTimer('App Initialization');
        
        // Start entrance animations
        animateEntrance();
      } catch (error) {
        ErrorHandler.logError(error, 'App Initialization');
      }
    };

    setupApp();
    
    }, []);

  const animateEntrance = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: false,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const { width: screenWidth, height: screenHeight } = screenDimensions;
  const isSmallScreen = screenWidth < 768;
  const shouldUseHamburger = isSmallScreen;
  

  const checkAuthStatus = async () => {
    try {
      // Check if token exists first before making API call
      const token = await AsyncStorage.getItem('auth_token');
      if (!token) {
        // No token, user is not authenticated
        setUser(null);
        setIsAuthenticated(false);
        return;
      }
      
      // Token exists, validate it with API
      const response = await authApi.getUser();
      if (response.data.success) {
        setUser(response.data.data);
        setIsAuthenticated(true);
      } else {
        // Token is invalid, clear it
        await clearAuthToken();
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      // Token will be cleared automatically by API interceptor for 401 errors
      if (error && typeof error === 'object' && 'response' in error) {
        const errorResponse = error as { response?: { status?: number } };
        if (errorResponse.response?.status === 401) {
          setUser(null);
          setIsAuthenticated(false);
        }
      } else {
        ErrorHandler.logError(error, 'Auth Status Check');
      }
    }
  };

  const handleLogin = async (userData: any, token: string) => {
    setUser(userData);
    setIsAuthenticated(true);
    await setAuthToken(token);
  };

  const handleRegister = async (userData: any, token: string) => {
    setUser(userData);
    setIsAuthenticated(true);
    await setAuthToken(token);
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      ErrorHandler.logError(error, 'Logout');
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setCurrentScreen('products');
      await clearAuthToken();
    }
  };

  const switchToRegister = () => {
    setIsLogin(false);
  };

  const switchToLogin = () => {
    setIsLogin(true);
  };


  const toggleMenu = () => {
    if (isMenuOpen) {
      Animated.timing(slideAnimation, {
        toValue: -250,
        duration: 300,
        useNativeDriver: false,
      }).start(() => {
        setIsMenuOpen(false);
      });
    } else {
      setIsMenuOpen(true);
      Animated.timing(slideAnimation, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  };

  const handleMenuItemPress = (screen: string) => {
    setCurrentScreen(screen);
    // Close menu immediately on navigation
    Animated.timing(slideAnimation, {
      toValue: -250,
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      setIsMenuOpen(false);
    });
  };

  const renderScreen = () => {
    PerformanceManager.startTimer(`Render Screen: ${currentScreen}`);
    console.log('📱 Current screen:', currentScreen, 'selectedProductId:', selectedProductId);
    
    switch (currentScreen) {
      case 'products':
        return (
          <LazyWrapper>
            <LazyProductCatalogScreen 
              onProductSelect={(productId) => {
                console.log('🎯 Product clicked from products:', productId);
                setSelectedProductId(productId);
                setCurrentScreen('product-detail');
              }}
              onBack={() => setCurrentScreen('products')}
            />
          </LazyWrapper>
        );
      case 'cart':
        return (
          <LazyWrapper>
            <LazyCartScreen />
          </LazyWrapper>
        );
      case 'orders':
        return (
          <LazyWrapper>
            <LazyOrderScreen />
          </LazyWrapper>
        );
      case 'custom-orders':
        return (
          <View style={styles.content}>
            <CustomOrderScreen onNavigate={setCurrentScreen} />
          </View>
        );
      case 'custom-order-create':
        return (
          <View style={styles.content}>
            <SimpleCustomOrderWizard 
              onBack={() => setCurrentScreen('custom-orders')}
              onSubmit={(customOrder) => {
                Alert.alert('Success', 'Custom order created successfully!');
                setCurrentScreen('custom-orders');
              }}
            />
          </View>
        );
      case 'profile':
        return (
          <LazyWrapper>
            <LazyProfileScreen 
              user={user} 
              onLogout={handleLogout}
              onNavigate={setCurrentScreen}
            />
          </LazyWrapper>
        );
      case 'track-order':
        return (
          <LazyWrapper>
            <LazyTrackOrderScreen />
          </LazyWrapper>
        );
      case 'wishlist':
        return (
          <WishlistScreen 
            onProductSelect={(productId) => {
              setSelectedProductId(productId);
              setCurrentScreen('product-detail');
            }}
            onBack={() => setCurrentScreen('products')}
          />
        );
      case 'search':
        return (
          <LazyWrapper>
            <LazyProductCatalogScreen 
              onProductSelect={(productId) => {
                setSelectedProductId(productId);
                setCurrentScreen('product-detail');
              }}
              onBack={() => setCurrentScreen('products')}
            />
          </LazyWrapper>
        );
      case 'product-detail':
        return (
          <LazyWrapper>
            <LazyProductDetailScreen 
              productId={selectedProductId!}
              onBack={() => {
                console.log('🔙 Back from product detail');
                setSelectedProductId(null);
                setCurrentScreen('products');
              }}
              onAddToCart={(productId) => {
                // Handle add to cart - update cart count
                setCartCount(prev => prev + 1);
                Alert.alert('Success', 'Product added to cart!');
              }}
              onBuyNow={(productId) => {
                // Handle buy now - could go directly to checkout
                Alert.alert('Success', 'Product added! Redirecting to cart...');
                setCurrentScreen('cart');
              }}
              onCheckout={() => {
                setCurrentScreen('cart');
              }}
            />
          </LazyWrapper>
        );
      case 'diagnostics':
        return (
          <View style={styles.content}>
            <DiagnosticsScreen />
          </View>
        );
      case 'api-test':
        return (
          <View style={styles.content}>
            <ApiTestScreen />
          </View>
        );
      default:
        return (
          <LazyWrapper>
            <LazyProductCatalogScreen 
              onProductSelect={(productId) => {
                console.log('🎯 Product clicked:', productId);
                setSelectedProductId(productId);
                setCurrentScreen('product-detail');
              }}
              onBack={() => setCurrentScreen('products')}
            />
          </LazyWrapper>
        );
    }
  };

  const renderHamburgerMenu = () => {
    if (!shouldUseHamburger) return null;

    const navItems = [
  { key: 'products', title: 'Products', icon: '🏪' },       // already monochrome
  { key: 'search', title: 'Search', icon: '🔍' },           // search screen
  { key: 'cart', title: 'Cart', icon: '🛒' },              // already monochrome
  { key: 'orders', title: 'Orders', icon: '📦' },          // already monochrome
  { key: 'custom-orders', title: 'Custom', icon: '🎨' },   // replace with black palette
  { key: 'track-order', title: 'Track', icon: '🔎' },      // black search icon
  { key: 'api-test', title: 'API Test', icon: '🧪' },
  { key: 'diagnostics', title: 'Diagnostics', icon: '🔧' },
  { key: 'profile', title: 'Profile', icon: '👤' },        // already monochrome
];


    return (
      <>
        {/* Hamburger Button */}
        <TouchableOpacity 
          {...createSafeTouchableProps({
            style: styles.hamburgerButton,
            onPress: toggleMenu,
            activeOpacity: 0.7,
          })}
        >
          <View style={styles.hamburgerLine} />
          <View style={styles.hamburgerLine} />
          <View style={styles.hamburgerLine} />
        </TouchableOpacity>

        {/* Overlay */}
        {isMenuOpen && (
          <TouchableOpacity 
            {...createSafeTouchableProps({
              style: styles.menuOverlay,
              onPress: toggleMenu,
              activeOpacity: 1,
            })}
          />
        )}

        {/* Slide-out Menu */}
        <Animated.View 
          style={[
            styles.slideMenu,
            {
              transform: [{ translateX: slideAnimation }]
            }
          ]}
        >
          <View style={styles.menuHeader}>
            <Text style={styles.menuTitle}>Menu</Text>
            <TouchableOpacity 
              {...createSafeTouchableProps({
                style: styles.closeButton,
                onPress: toggleMenu,
              })}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.menuItems}>
            {navItems.map((item) => (
              <TouchableOpacity
                key={item.key}
                {...createSafeTouchableProps({
                  style: [
                    styles.menuItem,
                    currentScreen === item.key && styles.menuItemActive,
                  ],
                  onPress: () => handleMenuItemPress(item.key),
                })}
              >
                <Text style={[
                  styles.menuIcon,
                  currentScreen === item.key && styles.menuIconActive,
                ]}>{item.icon}</Text>
                <Text style={[
                  styles.menuText,
                  currentScreen === item.key && styles.menuTextActive,
                ]}>
                  {item.title}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </>
    );
  };

  const renderNavigation = () => {
    const navItems = [
      { key: 'products', title: 'Products', icon: '🏪' },
      { key: 'cart', title: 'Cart', icon: '🛒' },
      { key: 'orders', title: 'Orders', icon: '📦' },
      { key: 'custom-orders', title: 'Custom', icon: '🎨' },
      { key: 'track-order', title: 'Track', icon: '🔍' },
      { key: 'profile', title: 'Profile', icon: '👤' },
    ];

    return (
      <View style={styles.navigationBar}>
        {navItems.map((item) => (
            <TouchableOpacity
              key={item.key}
              {...createSafeTouchableProps({
                style: [
                  styles.navItem,
                  currentScreen === item.key && styles.navItemActive,
                ],
                onPress: () => setCurrentScreen(item.key),
              })}
            >
              <Text style={[
                styles.navIcon,
                currentScreen === item.key && styles.navIconActive,
              ]}>{item.icon}</Text>
              <Text style={[
                styles.navText,
                currentScreen === item.key && styles.navTextActive,
              ]}>
                {item.title}
              </Text>
            </TouchableOpacity>
        ))}
      </View>
    );
  };

  // Authentication Screens
  if (!isAuthenticated) {
    return (
      // <ErrorBoundary>
        <View style={styles.container}>
          <View style={styles.authHeader}>
            <Text style={styles.headerTitle}>Yakan Ecommerce</Text>
          </View>
          {isLogin ? (
            <LazyWrapper>
              <LazyLoginScreen 
                onLogin={handleLogin} 
                onSwitchToRegister={switchToRegister} 
              />
            </LazyWrapper>
          ) : (
            <LazyWrapper>
              <LazyRegisterScreen 
                onRegister={handleRegister} 
                onSwitchToLogin={switchToLogin} 
              />
            </LazyWrapper>
          )}
        </View>
      // </ErrorBoundary>
    );
  }

  // Main App
  return (
    // <ErrorBoundary>
      <View style={ModernStyles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
        
        <Animated.View style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Yakan Ecommerce</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              {...createSafeTouchableProps({
                style: styles.logoutButton,
                onPress: handleLogout,
                activeOpacity: 0.7,
              })}
            >
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
        
        <View style={styles.content}>
          {renderScreen()}
        </View>
        
        {isAuthenticated && (
          <ModernBottomNavigation
            activeTab={currentScreen}
            onTabPress={setCurrentScreen}
            items={navigationItems}
            cartCount={cartCount}
          />
        )}
      </View>
    // </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  // Header styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[16],
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  authHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[20],
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ModernDesignSystem.spacing[12],
  },
  headerActions: {
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[12],
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
  },
  logoutButton: {
    paddingHorizontal: ModernDesignSystem.spacing[12],
    paddingVertical: ModernDesignSystem.spacing[6],
    borderRadius: ModernDesignSystem.borderRadius.md,
    backgroundColor: ModernDesignSystem.colors.semantic.error[50],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.semantic.error[200],
  },
  logoutButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '600',
    color: ModernDesignSystem.colors.semantic.error[600],
  },

  // Content styles
  content: {
    flex: 1,
  },

  // Navigation styles
  navigationBar: {
    flexDirection: 'row',
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[200],
    paddingHorizontal: ModernDesignSystem.spacing[8],
    paddingVertical: ModernDesignSystem.spacing[6],
    ...ModernDesignSystem.shadows.sm,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: ModernDesignSystem.spacing[10],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    marginHorizontal: ModernDesignSystem.spacing[2],
  },
  navItemActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    ...ModernDesignSystem.shadows.md,
  },
  navIcon: {
    fontSize: 22,
  },
  navText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[600],
    marginTop: ModernDesignSystem.spacing[4],
  },
  navTextActive: {
    color: 'white',
  },

  // Hamburger button styles
  hamburgerButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    ...ModernDesignSystem.shadows.sm,
  },
  hamburgerLine: {
    width: 24,
    height: 3,
    backgroundColor: ModernDesignSystem.colors.neutral[700],
    borderRadius: 2,
    marginVertical: 3,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[700],
  },
  slideMenu: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 280,
    backgroundColor: ModernDesignSystem.colors.surface.default,
    ...ModernDesignSystem.shadows['2xl'],
    zIndex: 1001,
  },
  menuIcon: {
    fontSize: 22,
  },
  menuIconActive: {
    opacity: 1,
  },
  menuText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[700],
    flex: 1,
  },
  menuTextActive: {
    color: ModernDesignSystem.colors.primary[600],
    fontWeight: '700',
  },

  // Menu styles
  menuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1000,
  },
  menuContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 250,
    backgroundColor: ModernDesignSystem.colors.surface.default,
    ...ModernDesignSystem.shadows.lg,
    zIndex: 1001,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[20],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
  menuTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '800',
    color: ModernDesignSystem.colors.neutral[900],
    letterSpacing: -0.5,
  },
  menuItems: {
    flex: 1,
    paddingVertical: ModernDesignSystem.spacing[16],
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[12],
    gap: ModernDesignSystem.spacing[12],
  },
  menuItemActive: {
    backgroundColor: ModernDesignSystem.colors.primary[50],
    // Remove border to fix red line artifact
    borderLeftWidth: 0,
    borderLeftColor: ModernDesignSystem.colors.primary[500],
  },
  menuItemIcon: {
    fontSize: 20,
  },
  menuItemText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[700],
  },
  menuItemTextActive: {
    color: ModernDesignSystem.colors.primary[500],
  },

  // Loading styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  loadingText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    marginTop: ModernDesignSystem.spacing[16],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },

  // Error styles
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  errorTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
    textAlign: 'center',
  },
  errorDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    textAlign: 'center',
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
    marginBottom: ModernDesignSystem.spacing[24],
  },
  retryButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: ModernDesignSystem.spacing[24],
    paddingVertical: ModernDesignSystem.spacing[12],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    ...ModernDesignSystem.shadows.md,
  },
  retryButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
  },

  // Navigation styles (for bottom navigation)
  navIconActive: {
    color: 'white',
  },

  // Container style for auth screens
  container: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
});

export default App;
