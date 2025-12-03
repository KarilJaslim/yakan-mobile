// Modern Product List Screen Component with Advanced UI/UX
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  StyleSheet, 
  ActivityIndicator, 
  RefreshControl, 
  TouchableOpacity, 
  Dimensions, 
  Image, 
  ScrollView, 
  Alert,
  StatusBar,
  Animated
} from 'react-native';
import { Product, CartItem as ApiCartItem } from '../services/apiTypes';
import api from '../services/api';
import ProductDetailScreen from './ProductDetailScreen';
import EnhancedCheckoutScreen from './EnhancedCheckoutScreen';
import { useAuthErrorHandler } from '../hooks/useAuthErrorHandler';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import { normalizeProductsImages } from '../utils/imageUtils';

// Local interface for EnhancedCheckoutScreen compatibility
interface CartItem {
  id: number;
  product: Product;
  quantity: number;
  price: number;
}

const ProductListScreen: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addingToCart, setAddingToCart] = useState<{ [key: number]: boolean }>({});
  const [buyingNow, setBuyingNow] = useState<{ [key: number]: boolean }>({});
  const [screenDimensions, setScreenDimensions] = useState(Dimensions.get('window'));
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const { handleAuthError } = useAuthErrorHandler();

  // Animation values
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));

  // Convert ApiCartItem to local CartItem interface
  const mapApiCartItemToCartItem = (apiItem: ApiCartItem): CartItem => {
    // Find the product from the products list
    const product = products.find(p => p.id === apiItem.product_id);
    if (!product) {
      // Return a default cart item if product not found
      return {
        id: apiItem.id,
        product: {
          id: apiItem.product_id,
          name: 'Unknown Product',
          description: null,
          price: 0,
          created_at: '',
          updated_at: ''
        },
        quantity: 1,
        price: 0
      };
    }
    
    return {
      id: apiItem.id,
      product: product,
      quantity: 1, // Default quantity since ApiCartItem doesn't have it
      price: product.price
    };
  };

  // Load cart items for checkout
  const loadCartItems = async () => {
    try {
      const response = await api.get('/cart');
      if (response.data && response.data.success) {
        const apiCartItems: ApiCartItem[] = response.data.data || [];
        const mappedItems = apiCartItems.map(mapApiCartItemToCartItem);
        setCartItems(mappedItems);
      }
    } catch (error) {
      console.error('Failed to load cart items:', error);
      setCartItems([]);
    }
  };

  // Get total amount for checkout
  const getTotalAmount = () => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  // Redirect to login screen
  useEffect(() => {
    console.log('🔄 Redirecting to login...');
    if (typeof window !== 'undefined' && window.location) {
      window.location.hash = 'login';
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    animateEntrance();
    
    const handleDimensionsChange = ({ window }: { window: import('react-native').ScaledSize }) => {
      setScreenDimensions(window);
    };
    
    const subscription = Dimensions.addEventListener('change', handleDimensionsChange);
    
    return () => {
      subscription?.remove();
    };
  }, []);

  const animateEntrance = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: false,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const { width: screenWidth, height: screenHeight } = screenDimensions;
  const isSmallScreen = screenWidth < 360;
  const isMediumScreen = screenWidth >= 360 && screenWidth < 480;
  const isLargeScreen = screenWidth >= 480;

  const fetchProducts = async () => {
    try {
      setLoading(true);
      console.log('🔄 Starting fetchProducts...');
      
      const response = await api.get('/products');
      console.log('🔍 Full API Response:', response); // Debug log
      console.log('🔍 Response data:', response.data); // Debug log
      console.log('🔍 Response data success:', response.data?.success); // Debug log
      console.log('🔍 Response data products:', response.data?.data); // Debug log
      console.log('🔍 Response type:', typeof response); // Debug log
      console.log('🔍 Response keys:', Object.keys(response)); // Debug log
      
      // Handle different response structures
      let productsData = [];
      
      if (response.data?.success && response.data?.data) {
        // Standard API response: { success: true, data: [...] }
        productsData = response.data.data;
        console.log('✅ Using standard API response structure');
      } else if (response.data && Array.isArray(response.data)) {
        // Direct array response: [...]
        productsData = response.data;
        console.log('✅ Using direct array response structure');
      } else if (response.data && typeof response.data === 'object') {
        // Try to find products in different common structures
        if (response.data.products && Array.isArray(response.data.products)) {
          productsData = response.data.products;
          console.log('✅ Using response.data.products structure');
        } else if (response.data.items && Array.isArray(response.data.items)) {
          productsData = response.data.items;
          console.log('✅ Using response.data.items structure');
        } else if (response.data.data && Array.isArray(response.data.data)) {
          productsData = response.data.data;
          console.log('✅ Using response.data.data structure (no success field)');
        } else {
          console.log('❌ No recognizable product data structure found');
          console.log('❌ Available keys:', Object.keys(response.data));
          console.log('❌ Response data type:', typeof response.data);
          console.log('❌ Is response.data an array?', Array.isArray(response.data));
        }
      }
      
      console.log('✅ Final products data:', productsData); // Debug log
      console.log('📦 Products array:', productsData);
      console.log('📦 Products count:', productsData.length);
      console.log('📦 First product:', productsData[0]);
      
      const normalizedProducts = normalizeProductsImages(productsData) as Product[];
      setProducts(normalizedProducts);
    } catch (error: any) {
      console.error('❌ FETCH ERROR:', error);
      console.error('❌ Error message:', error.message);
      console.error('❌ Error response:', error.response);
      console.error('❌ Error status:', error.response?.status);
      handleAuthError(error);
      setProducts([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchProducts();
  };

  const handleAddToCart = async (productId: number) => {
    try {
      setAddingToCart(prev => ({ ...prev, [productId]: true }));
      
      const response = await api.post('/cart/add', { product_id: productId, quantity: 1 });
      
      if (response.data.success) {
        // You could show a success message or update UI here
        console.log('Product added to cart successfully');
      } else {
        console.error('Failed to add to cart: Server response not successful');
      }
    } catch (error: any) {
      console.error('Failed to add to cart:', error.message);
      Alert.alert('Error', error.message || 'Failed to add product to cart');
    } finally {
      setAddingToCart(prev => ({ ...prev, [productId]: false }));
    }
  };

  const handleBuyNow = async (productId: number) => {
    try {
      setBuyingNow(prev => ({ ...prev, [productId]: true }));
      console.log('🔄 Starting buy now for product:', productId);
      
      const response = await api.post('/cart/add', { product_id: productId, quantity: 1 });
      console.log('🛒 Add to cart response:', response);
      
      if (response.data?.success) {
        // Load cart items and navigate to checkout screen
        await loadCartItems();
        console.log('✅ Product added for buy now successfully, navigating to checkout');
        setSelectedProduct(productId);
        setShowCheckout(true);
      } else {
        console.error('❌ Failed to buy now: Server response not successful');
        Alert.alert('Error', 'Failed to add product to cart. Please try again.');
      }
    } catch (error: any) {
      console.error('❌ Failed to buy now:', error.message);
      Alert.alert('Error', 'Failed to add product to cart. Please try again.');
    } finally {
      setBuyingNow(prev => ({ ...prev, [productId]: false }));
    }
  };

  const handleProductPress = (productId: number) => {
    setSelectedProduct(productId);
  };

  const handleBackToList = () => {
    setSelectedProduct(null);
  };

  const handleCheckoutBack = () => {
    setShowCheckout(false);
  };

  const handleCheckoutSuccess = (orderId: number) => {
    setShowCheckout(false);
    // You could navigate to order details or success screen here
    console.log('Order created:', orderId);
  };

  const renderStars = (rating: number = 4.0) => {
    return (
      <View style={styles.ratingContainer}>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Text 
              key={star} 
              style={[
                styles.star, 
                star <= Math.floor(rating) ? styles.starFilled : styles.starEmpty
              ]}
            >
              {star <= Math.floor(rating) ? '★' : '☆'}
            </Text>
          ))}
        </View>
        <Text style={styles.ratingText}>({typeof rating === 'number' ? rating.toFixed(1) : '4.0'})</Text>
      </View>
    );
  };

  const renderProduct = ({ item }: { item: Product }) => {
    return (
      <TouchableOpacity 
        style={styles.productCard}
        onPress={() => handleProductPress(item.id)}
        activeOpacity={0.8}
      >
        {/* Product Image */}
        <View style={styles.imageContainer}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.productImage} />
          ) : (
            <View style={styles.noImageContainer}>
              <Text style={styles.noImageIcon}>📦</Text>
              <Text style={styles.noImageText}>No Image</Text>
            </View>
          )}
          {/* Quick View Badge */}
          <View style={styles.quickViewBadge}>
            <Text style={styles.quickViewIcon}>👁️</Text>
          </View>
        </View>

        {/* Product Info */}
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.productSubtitle}>Premium Quality</Text>
          
          {/* Price and Rating */}
          <View style={styles.priceRatingRow}>
            <View style={styles.priceContainer}>
              <Text style={styles.price}>
                ₱{typeof item.price === 'number' ? item.price.toFixed(2) : 
                  typeof item.price === 'string' ? parseFloat(item.price).toFixed(2) : '0.00'}
              </Text>
              <Text style={styles.stockStatus}>In Stock</Text>
            </View>
            {renderStars()}
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={[
                styles.addToCartButton,
                addingToCart[item.id] && styles.buttonDisabled
              ]}
              onPress={() => handleAddToCart(item.id)}
              disabled={addingToCart[item.id]}
              activeOpacity={0.8}
            >
              {addingToCart[item.id] ? (
                <ActivityIndicator size="small" color="#e74c3c" />
              ) : (
                <>
                  <Text style={styles.addToCartIcon}>🛒</Text>
                  <Text style={styles.addToCartText}>Add to Cart</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[
                styles.buyNowButton,
                buyingNow[item.id] && styles.buttonDisabled
              ]}
              onPress={() => handleBuyNow(item.id)}
              disabled={buyingNow[item.id]}
              activeOpacity={0.8}
            >
              {buyingNow[item.id] ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <>
                  <Text style={styles.buyNowIcon}>⚡</Text>
                  <Text style={styles.buyNowText}>Buy Now</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => {
    return (
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Products</Text>
          <Text style={styles.headerSubtitle}>Discover our amazing collection of quality products</Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity 
            style={styles.navButton}
            onPress={() => {
              // Navigate to login screen
              if (typeof window !== 'undefined' && window.location) {
                window.location.hash = 'login';
              }
            }}
          >
            <Text style={styles.navButtonText}>🔐 Login</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.navButton}
            onPress={() => {
              // Navigate to register screen
              if (typeof window !== 'undefined' && window.location) {
                window.location.hash = 'register';
              }
            }}
          >
            <Text style={styles.navButtonText}>📝 Register</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.navButton}
            onPress={() => {
              // Navigate to cart screen
              if (typeof window !== 'undefined' && window.location) {
                window.location.hash = 'cart';
              }
            }}
          >
            <Text style={styles.navButtonText}>🛒 Cart</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.navButton}
            onPress={() => {
              // Navigate to dashboard screen
              if (typeof window !== 'undefined' && window.location) {
                window.location.hash = 'dashboard';
              }
            }}
          >
            <Text style={styles.navButtonText}>📊 Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.apiTestButton}
            onPress={() => {
              // Navigate to API test screen or show API test results
              console.log('API Test - Current products:', products.length);
              console.log('API URL:', 'http://127.0.0.1:8000/api/v1');
              Alert.alert(
                'API Test Info',
                `Products loaded: ${products.length}\nAPI URL: http://127.0.0.1:8000/api/v1\n\nCheck console logs for detailed API response.`,
                [{ text: 'OK' }]
              );
            }}
          >
            <Text style={styles.apiTestButtonText}>🔍 Test</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Show product detail screen
  if (selectedProduct && !showCheckout) {
    return (
      <ProductDetailScreen
        productId={selectedProduct}
        onBack={handleBackToList}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        onCheckout={() => setShowCheckout(true)}
      />
    );
  }

  // Show checkout screen
  if (showCheckout) {
    return (
      <EnhancedCheckoutScreen
        onBack={handleCheckoutBack}
        onPaymentSuccess={handleCheckoutSuccess}
        cartItems={cartItems}
        totalAmount={getTotalAmount()}
      />
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={styles.loadingText}>Loading products...</Text>
      </View>
    );
  }

  return (
    <View style={ModernStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
      
      {/* Modern Redirect Container */}
      <Animated.View style={[
        styles.redirectContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}>
        <View style={styles.redirectIcon}>
          <Text style={styles.redirectIconText}>🔄</Text>
        </View>
        <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
        <Text style={styles.redirectText}>Redirecting to login...</Text>
        <Text style={styles.redirectSubtext}>
          Please wait while we redirect you to the login screen
        </Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  // Redirect container styles
  redirectContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  redirectIcon: {
    width: 80,
    height: 80,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: ModernDesignSystem.colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  redirectIconText: {
    fontSize: 32,
  },
  redirectText: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginTop: ModernDesignSystem.spacing[16],
    textAlign: 'center',
  },
  redirectSubtext: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    textAlign: 'center',
    marginTop: ModernDesignSystem.spacing[8],
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
  },

  // Loading styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    marginTop: ModernDesignSystem.spacing[16],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },

  // ScrollView styles
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: ModernDesignSystem.spacing[20],
  },

  // Header styles
  header: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[16],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
  },
  headerSubtitle: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    marginTop: ModernDesignSystem.spacing[4],
  },

  // Product grid styles
  productGrid: {
    padding: ModernDesignSystem.spacing[16],
  },
  productRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: ModernDesignSystem.spacing[16],
  },
  productCard: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.md,
    overflow: 'hidden',
  },
  productImageContainer: {
    position: 'relative',
    backgroundColor: ModernDesignSystem.colors.neutral[100],
  },
  productImage: {
    width: '100%',
    height: 150,
    resizeMode: 'cover',
  },
  productImagePlaceholder: {
    width: '100%',
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.neutral[100],
  },
  productImagePlaceholderText: {
    fontSize: 32,
    opacity: 0.5,
  },
  productInfo: {
    padding: ModernDesignSystem.spacing[12],
  },
  productName: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
    lineHeight: ModernDesignSystem.typography.lineHeight.tight,
  },
  productPrice: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[12],
  },
  stars: {
    flexDirection: 'row',
    marginRight: ModernDesignSystem.spacing[4],
  },
  star: {
    fontSize: 12,
    marginRight: 1,
  },
  starFilled: {
    color: ModernDesignSystem.colors.accent[500],
  },
  starEmpty: {
    color: ModernDesignSystem.colors.neutral[300],
  },
  ratingText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
  },

  // Button styles
  buttonContainer: {
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[8],
  },
  addToCartButton: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingVertical: ModernDesignSystem.spacing[8],
    paddingHorizontal: ModernDesignSystem.spacing[12],
    borderRadius: ModernDesignSystem.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.sm,
  },
  buyNowButton: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.accent[500],
    paddingVertical: ModernDesignSystem.spacing[8],
    paddingHorizontal: ModernDesignSystem.spacing[12],
    borderRadius: ModernDesignSystem.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.sm,
  },
  buttonText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: 'white',
    fontWeight: '600',
  },
  loadingButton: {
    opacity: 0.7,
  },

  // Empty state styles
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  emptyIcon: {
    width: 120,
    height: 120,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  emptyIconText: {
    fontSize: 48,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    textAlign: 'center',
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
    marginBottom: ModernDesignSystem.spacing[24],
  },
  refreshButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: ModernDesignSystem.spacing[24],
    paddingVertical: ModernDesignSystem.spacing[12],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    ...ModernDesignSystem.shadows.md,
  },
  refreshButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
  },

  // Additional missing styles
  imageContainer: {
    position: 'relative',
    backgroundColor: ModernDesignSystem.colors.neutral[100],
  },
  noImageContainer: {
    width: '100%',
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.neutral[100],
  },
  noImageIcon: {
    fontSize: 32,
    opacity: 0.5,
  },
  noImageText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
    marginTop: ModernDesignSystem.spacing[4],
  },
  quickViewBadge: {
    position: 'absolute',
    top: ModernDesignSystem.spacing[8],
    right: ModernDesignSystem.spacing[8],
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: ModernDesignSystem.borderRadius.full,
    padding: ModernDesignSystem.spacing[4],
  },
  quickViewIcon: {
    fontSize: 16,
    color: 'white',
  },
  productSubtitle: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  priceRatingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[8],
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
  },
  stockStatus: {
    fontSize: ModernDesignSystem.typography.fontSize.xs,
    color: ModernDesignSystem.colors.neutral[600],
    fontStyle: 'italic',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[8],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  addToCartIcon: {
    fontSize: 16,
    color: 'white',
    marginRight: ModernDesignSystem.spacing[4],
  },
  addToCartText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: 'white',
    fontWeight: '600',
  },
  buyNowIcon: {
    fontSize: 16,
    color: 'white',
    marginRight: ModernDesignSystem.spacing[4],
  },
  buyNowText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: 'white',
    fontWeight: '600',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[8],
  },
  navButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[8],
    borderRadius: ModernDesignSystem.borderRadius.md,
    ...ModernDesignSystem.shadows.sm,
  },
  navButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: 'white',
    fontWeight: '600',
  },
  apiTestButton: {
    backgroundColor: ModernDesignSystem.colors.accent[500],
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[8],
    borderRadius: ModernDesignSystem.borderRadius.md,
    ...ModernDesignSystem.shadows.sm,
  },
  apiTestButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: 'white',
    fontWeight: '600',
  },
});

export default ProductListScreen;
