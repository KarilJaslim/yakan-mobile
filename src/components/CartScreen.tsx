// Modern Cart Screen Component with Advanced UI/UX
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert, 
  FlatList, 
  ActivityIndicator,
  Animated,
  Dimensions,
  StatusBar,
  Platform,
  Modal
} from 'react-native';
import { CartItem as ApiCartItem, Product } from '../services/apiTypes';
import { cartApi } from '../services/apiEndpoints';
import EnhancedCheckoutScreen from './EnhancedCheckoutScreen';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import { useAuth } from '../contexts/AuthContext';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Local interface for EnhancedCheckoutScreen compatibility
interface CartItem {
  id: number;
  product: Product;
  quantity: number;
  price: number;
}

interface CartScreenProps {
  onCheckout?: () => void;
  onNavigateToOrders?: () => void;
}

const CartScreen: React.FC<CartScreenProps> = ({ onCheckout, onNavigateToOrders }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [refreshing, setRefreshing] = useState(false);

  // Convert ApiCartItem to local CartItem interface
  const mapApiCartItemToCartItem = (apiItem: any): CartItem => {
    // Extract product details from API response
    const product = apiItem.product || {};
    return {
      id: apiItem.id,
      product: {
        id: apiItem.product_id || product.id,
        name: product.name || `Product ${apiItem.product_id}`,
        description: product.description || null,
        price: parseFloat(product.price || apiItem.price || 0),
        image: product.image || null,
        category: product.category || null,
        created_at: product.created_at || '',
        updated_at: product.updated_at || ''
      },
      quantity: apiItem.quantity || 1,
      price: parseFloat(product.price || apiItem.price || 0)
    };
  };

  useEffect(() => {
    // Only load cart when auth is initialized and user is authenticated
    if (!authLoading && isAuthenticated) {
      loadCartItems();
      animateEntrance();
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false);
      animateEntrance();
    }
  }, [authLoading, isAuthenticated]);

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

  // Refresh cart when screen becomes focused (for Buy Now flow)
  useEffect(() => {
    const focusListener = setInterval(() => {
      if (!loading) {
        loadCartItems();
        clearInterval(focusListener);
      }
    }, 1000);

    return () => clearInterval(focusListener);
  }, []);

  // Auto-show checkout if user just clicked "Buy Now" and cart has items
  useEffect(() => {
    if (cartItems.length > 0 && !loading) {
      // Check if we should auto-show checkout (you could add a flag from navigation)
      // For now, we'll just ensure the cart is ready
      console.log('Cart loaded with items:', cartItems.length);
      
      // Auto-show checkout if there's only one item (likely from Buy Now)
      if (cartItems.length === 1) {
        console.log('Auto-showing checkout for Buy Now flow');
        setTimeout(() => {
          setShowCheckout(true);
        }, 500); // Small delay to ensure UI is ready
      }
    }
  }, [cartItems, loading]);

  const loadCartItems = async () => {
    try {
      setLoading(true);
      const response = await cartApi.getCart();
      
      if (response.data && response.data.success) {
        const apiCartItems: ApiCartItem[] = response.data.data || [];
        const mappedItems = apiCartItems.map(mapApiCartItemToCartItem);
        setCartItems(mappedItems);
        calculateTotal(mappedItems);
      } else {
        setCartItems([]);
        setTotal(0);
      }
    } catch (error: any) {
      
      // Set empty cart on error to prevent infinite loading
      setCartItems([]);
      setTotal(0);
      
      // Only show alert if it's not a network error
      if (error.code !== 'NETWORK_ERROR' && error.code !== 'ECONNABORTED') {
        Alert.alert('Error', 'Failed to load cart items. Please check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = (items: CartItem[]) => {
    const totalAmount = items.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    setTotal(totalAmount);
  };

  const removeFromCart = async (itemId: number) => {
    Alert.alert(
      'Remove Item',
      'Are you sure you want to remove this item from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              await cartApi.removeFromCart(itemId);
              loadCartItems();
              Alert.alert('Success', 'Item removed from cart');
            } catch (error: any) {
              Alert.alert('Error', 'Failed to remove item');
            }
          }
        }
      ]
    );
  };

  const updateQuantity = async (itemId: number, quantity: number) => {
    if (quantity < 1) return;
    
    try {
      await cartApi.updateCartItem(itemId, quantity);
      loadCartItems();
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update quantity');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCartItems();
    setRefreshing(false);
  };

  const proceedToCheckout = () => {
    if (cartItems.length === 0) {
      Alert.alert('Cart Empty', 'Add items to cart before checkout');
      return;
    }
    console.log('Proceeding to checkout with', cartItems.length, 'items');
    setShowCheckout(true);
  };

  const handleCheckoutBack = () => {
    setShowCheckout(false);
  };

  const handleCheckoutSuccess = (orderId: number) => {
    setShowCheckout(false);
    setCurrentOrderId(orderId);
    setShowPayment(true);
  };

  const handlePaymentBack = () => {
    setShowPayment(false);
    setCurrentOrderId(null);
    loadCartItems(); // Reload cart to clear items
  };

  const handlePaymentSuccess = () => {
    setShowPayment(false);
    setCurrentOrderId(null);
    loadCartItems(); // Reload cart to clear items
    Alert.alert('Success', 'Order completed successfully!');
    
    // Navigate to orders screen after successful payment
    if (onNavigateToOrders) {
      setTimeout(() => {
        onNavigateToOrders();
      }, 1000); // Small delay to allow user to see the success message
    }
  };


  const renderCartItem = ({ item, index }: { item: CartItem; index: number }) => {
    const itemTotal = item.price * item.quantity;
    
    return (
      <Animated.View
        style={[
          styles.cartItemContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.cartItem}>
          <View style={styles.productInfo}>
            <View style={styles.productImage}>
              <Text style={styles.productImageText}>📦</Text>
            </View>
            <View style={styles.productDetails}>
              <Text style={styles.productName}>{item.product.name}</Text>
              <Text style={styles.productPrice}>₱{item.price.toFixed(2)}</Text>
              <Text style={styles.productId}>SKU: {item.product.id}</Text>
            </View>
          </View>
          
          <View style={styles.quantitySection}>
            <Text style={styles.quantityLabel}>Quantity</Text>
            <View style={styles.quantityControls}>
              <TouchableOpacity 
                style={styles.quantityButton}
                onPress={() => updateQuantity(item.id, item.quantity - 1)}
                disabled={item.quantity <= 1}
              >
                <Text style={[styles.quantityButtonText, item.quantity <= 1 && styles.quantityButtonTextDisabled]}>−</Text>
              </TouchableOpacity>
              <View style={styles.quantityDisplay}>
                <Text style={styles.quantityText}>{item.quantity}</Text>
              </View>
              <TouchableOpacity 
                style={styles.quantityButton}
                onPress={() => updateQuantity(item.id, item.quantity + 1)}
              >
                <Text style={styles.quantityButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.itemActions}>
            <View style={styles.priceSection}>
              <Text style={styles.priceLabel}>Subtotal</Text>
              <Text style={styles.itemTotal}>₱{itemTotal.toFixed(2)}</Text>
            </View>
            <TouchableOpacity 
              style={styles.removeButton}
              onPress={() => removeFromCart(item.id)}
            >
              <Text style={styles.removeButtonText}>Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderEmptyCart = () => (
    <Animated.View style={[styles.emptyCartContainer, { opacity: fadeAnim }]}>
      <View style={styles.emptyCartIcon}>
        <Text style={styles.emptyCartIconText}>🛒</Text>
      </View>
      <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
      <Text style={styles.emptyCartDescription}>
        Add some amazing products to get started!
      </Text>
      <TouchableOpacity style={styles.continueShoppingButton}>
        <Text style={styles.continueShoppingText}>Continue Shopping</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  // Show loading while auth is being checked
  if (authLoading) {
    return (
      <View style={ModernStyles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.loadingText}>Checking authentication...</Text>
        </View>
      </View>
    );
  }

  // Show login prompt if not authenticated
  if (!isAuthenticated) {
    return (
      <View style={ModernStyles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Please log in to view your cart</Text>
          <TouchableOpacity style={styles.continueShoppingButton}>
            <Text style={styles.continueShoppingText}>Log In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Show loading while cart is being fetched
  if (loading) {
    return (
      <View style={ModernStyles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.loadingText}>Loading your cart...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={ModernStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerIcon}>
            <Text style={styles.headerIconText}>🛒</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Shopping Cart</Text>
            <Text style={styles.itemCount}>{cartItems.length} items</Text>
          </View>
        </View>
      </View>

      {cartItems.length === 0 ? (
        renderEmptyCart()
      ) : (
        <>
          {/* Cart Items List */}
          <FlatList
            data={cartItems}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.id.toString()}
            style={styles.cartList}
            showsVerticalScrollIndicator={false}
            onRefresh={onRefresh}
            refreshing={refreshing}
            contentContainerStyle={styles.cartListContent}
            ListFooterComponent={() => (
              <View style={styles.checkoutSection}>
                <View style={styles.totalContainer}>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Subtotal</Text>
                    <Text style={styles.totalValue}>₱{typeof total === 'number' ? total.toFixed(2) : '0.00'}</Text>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Shipping</Text>
                    <Text style={styles.totalValue}>Free</Text>
                  </View>
                  <View style={[styles.totalRow, styles.totalRowFinal]}>
                    <Text style={styles.totalLabelFinal}>Total</Text>
                    <Text style={styles.totalValueFinal}>₱{typeof total === 'number' ? total.toFixed(2) : '0.00'}</Text>
                  </View>
                </View>
                
                <TouchableOpacity 
                  style={styles.checkoutButton}
                  onPress={proceedToCheckout}
                  activeOpacity={0.8}
                >
                  <Text style={styles.checkoutButtonText}>Proceed to Checkout</Text>
                  <Text style={styles.checkoutButtonSubtext}>Secure payment • Fast delivery</Text>
                </TouchableOpacity>
              </View>
            )}
          />
        </>
      )}
      
      {/* Full Screen Checkout Modal */}
      <Modal
        visible={showCheckout}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent={false}
      >
        <EnhancedCheckoutScreen
          visible={showCheckout}
          cartItems={cartItems}
          total={total}
          onBack={handleCheckoutBack}
          onSuccess={handleCheckoutSuccess}
          onNavigateToOrders={onNavigateToOrders}
        />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  // Loading styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: ModernDesignSystem.spacing[16],
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },

  // Header styles
  header: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[20],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    backgroundColor: ModernDesignSystem.colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ModernDesignSystem.spacing[16],
  },
  headerIconText: {
    fontSize: 24,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[2],
  },
  itemCount: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '500',
  },

  // Cart list styles
  cartList: {
    flex: 1,
  },
  cartListContent: {
    padding: ModernDesignSystem.spacing[16],
  },
  cartItemContainer: {
    marginBottom: ModernDesignSystem.spacing[16],
  },
  cartItem: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[20],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.md,
  },

  // Product info styles
  productInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: ModernDesignSystem.spacing[16],
  },
  productImage: {
    width: 72,
    height: 72,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ModernDesignSystem.spacing[16],
  },
  productImageText: {
    fontSize: 32,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
    lineHeight: ModernDesignSystem.typography.lineHeight.tight,
  },
  productPrice: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '500',
    marginBottom: ModernDesignSystem.spacing[2],
  },
  productId: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
    fontFamily: ModernDesignSystem.typography.fontFamily.mono,
  },

  // Quantity controls
  quantitySection: {
    marginBottom: ModernDesignSystem.spacing[16],
  },
  quantityLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '500',
    marginBottom: ModernDesignSystem.spacing[8],
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.sm,
  },
  quantityButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '600',
  },
  quantityButtonTextDisabled: {
    color: ModernDesignSystem.colors.neutral[400],
  },
  quantityDisplay: {
    minWidth: 48,
    height: 36,
    borderRadius: ModernDesignSystem.borderRadius.md,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: ModernDesignSystem.spacing[12],
  },
  quantityText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
  },

  // Item actions
  itemActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: ModernDesignSystem.spacing[12],
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[100],
  },
  priceSection: {
    alignItems: 'flex-start',
  },
  priceLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '500',
    marginBottom: ModernDesignSystem.spacing[2],
  },
  itemTotal: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
  },
  removeButton: {
    backgroundColor: ModernDesignSystem.colors.semantic.error[50],
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[8],
    borderRadius: ModernDesignSystem.borderRadius.md,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.semantic.error[200],
  },
  removeButtonText: {
    color: ModernDesignSystem.colors.semantic.error[600],
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '600',
  },

  // Empty cart styles
  emptyCartContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  emptyCartIcon: {
    width: 120,
    height: 120,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  emptyCartIconText: {
    fontSize: 48,
  },
  emptyCartTitle: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  emptyCartDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    textAlign: 'center',
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
    marginBottom: ModernDesignSystem.spacing[24],
  },
  continueShoppingButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: ModernDesignSystem.spacing[32],
    paddingVertical: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    ...ModernDesignSystem.shadows.md,
  },
  continueShoppingText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
  },

  // Checkout section
  checkoutSection: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[20],
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.lg,
  },
  totalContainer: {
    marginBottom: ModernDesignSystem.spacing[20],
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ModernDesignSystem.spacing[4],
  },
  totalRowFinal: {
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[200],
    paddingTop: ModernDesignSystem.spacing[12],
    marginTop: ModernDesignSystem.spacing[8],
  },
  totalLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '500',
  },
  totalLabelFinal: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '600',
  },
  totalValue: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '500',
  },
  totalValueFinal: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '700',
  },
  checkoutButton: {
    backgroundColor: ModernDesignSystem.colors.semantic.success[500],
    paddingVertical: ModernDesignSystem.spacing[16],
    paddingHorizontal: ModernDesignSystem.spacing[20],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    alignItems: 'center',
    ...ModernDesignSystem.shadows.md,
  },
  checkoutButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    marginBottom: ModernDesignSystem.spacing[4],
  },
  checkoutButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '500',
  },
});

export default CartScreen;
