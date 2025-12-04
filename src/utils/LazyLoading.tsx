import React, { Suspense, lazy } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';

// Loading component for lazy-loaded screens
const LoadingFallback = ({ message = 'Loading...' }: { message?: string }) => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#800000" />
    <Text style={styles.loadingText}>{message}</Text>
  </View>
);

// Lazy loading wrapper with error boundary
interface LazyWrapperProps {
  fallback?: React.ReactNode;
  errorFallback?: React.ReactNode;
  children: React.ReactNode;
}

const LazyWrapper: React.FC<LazyWrapperProps> = ({ 
  fallback = <LoadingFallback />, 
  errorFallback,
  children 
}) => {
  return (
    <Suspense fallback={fallback}>
      {children}
    </Suspense>
  );
};

// Lazy-loaded screen components
export const LazyLoginScreen = lazy(() => 
  import('../components/LoginScreenModern')
);

export const LazyRegisterScreen = lazy(() => 
  import('../components/RegisterScreen')
);

export const LazyProductCatalogScreen = lazy(() => 
  import('../components/ProductCatalogScreen')
);

export const LazyCartScreen = lazy(() => 
  import('../components/CartScreen')
);

// Wrapper component for LazyCartScreen with props
interface CartScreenWrapperProps {
  onCheckout?: () => void;
}

export const CartScreenWrapper: React.FC<CartScreenWrapperProps> = ({ onCheckout }) => {
  const LazyCartScreenComponent = React.lazy(() => import('../components/CartScreen'));
  
  return (
    <React.Suspense fallback={<LoadingFallback message="Loading cart..." />}>
      <LazyCartScreenComponent onCheckout={onCheckout} />
    </React.Suspense>
  );
};

export const LazyOrderScreen = lazy(() => 
  import('../components/OrderScreen')
);

export const LazyCustomOrderScreen = lazy(() => 
  import('../components/CustomOrderScreen')
);

export const LazyCustomOrderWizardScreen = lazy(() => 
  import('../components/EnhancedCustomOrderWizard')
);

export const LazyProfileScreen = lazy(() => 
  import('../components/ProfileScreen')
);

export const LazyTrackOrderScreen = lazy(() => 
  import('../components/TrackOrderScreen')
);

export const LazyProductDetailScreen = lazy(() => 
  import('../components/ProductDetailScreen')
);

export const LazyWishlistScreen = lazy(() => 
  import('../components/WishlistScreen')
);

// Preload utilities
export class ScreenPreloader {
  private static preloadedScreens = new Set<string>();

  static preloadScreen(screenName: string): void {
    if (this.preloadedScreens.has(screenName)) {
      return;
    }

    const screenMap: Record<string, () => Promise<any>> = {
      'LoginScreen': () => import('../components/LoginScreenModern'),
      'RegisterScreen': () => import('../components/RegisterScreen'),
      'ProductCatalogScreen': () => import('../components/ProductCatalogScreen'),
      'CartScreen': () => import('../components/CartScreen'),
      'OrderScreen': () => import('../components/OrderScreen'),
      'CustomOrderScreen': () => import('../components/CustomOrderScreen'),
      'CustomOrderWizardScreen': () => import('../components/EnhancedCustomOrderWizard'),
      'ProfileScreen': () => import('../components/ProfileScreen'),
      'TrackOrderScreen': () => import('../components/TrackOrderScreen'),
      'ProductDetailScreen': () => import('../components/ProductDetailScreen'),
      'WishlistScreen': () => import('../components/WishlistScreen'),
    };

    const loadScreen = screenMap[screenName];
    if (loadScreen) {
      loadScreen().then(() => {
        this.preloadedScreens.add(screenName);
        console.log(`Preloaded screen: ${screenName}`);
      }).catch((error) => {
        console.warn(`Failed to preload screen: ${screenName}`, error);
      });
    }
  }

  static preloadCriticalScreens(): void {
    // Preload screens that are commonly accessed
    const criticalScreens = [
      'ProductCatalogScreen',
      'CartScreen',
      'LoginScreen',
    ];

    criticalScreens.forEach(screen => {
      // Add a small delay to avoid blocking the main thread
      setTimeout(() => this.preloadScreen(screen), 100);
    });
  }

  static preloadAllScreens(): void {
    const allScreens = [
      'LoginScreen',
      'RegisterScreen',
      'ProductCatalogScreen',
      'CartScreen',
      'OrderScreen',
      'CustomOrderScreen',
      'CustomOrderWizardScreen',
      'ProfileScreen',
      'TrackOrderScreen',
    ];

    // Preload screens in batches to avoid overwhelming the system
    allScreens.forEach((screen, index) => {
      setTimeout(() => this.preloadScreen(screen), index * 200);
    });
  }
}

// Performance monitoring for lazy loading
export class LazyLoadingMonitor {
  private static loadTimes: Record<string, number> = {};

  static startLoad(screenName: string): void {
    this.loadTimes[screenName] = Date.now();
  }

  static endLoad(screenName: string): void {
    const startTime = this.loadTimes[screenName];
    if (startTime) {
      const loadTime = Date.now() - startTime;
      console.log(`Screen ${screenName} loaded in ${loadTime}ms`);
      delete this.loadTimes[screenName];
    }
  }

  static getLoadStats(): Record<string, number> {
    return { ...this.loadTimes };
  }
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
    fontWeight: '500',
  },
});

export default LazyWrapper;
