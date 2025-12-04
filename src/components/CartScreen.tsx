// Modern Cart Screen Component with Advanced UI/UX
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  FlatList, 
  ActivityIndicator,
  Animated,
  Dimensions,
  StatusBar,
  Modal,
  RefreshControl,
  InteractionManager,
  LayoutAnimation,
  Platform,
  UIManager,
  Image
} from 'react-native';
import { CartItem as ApiCartItem, Product } from '../services/apiTypes';
import { cartApi } from '../services/apiEndpoints';
import EnhancedCheckoutScreen from './EnhancedCheckoutScreen';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import { useAuth } from '../contexts/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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
  onNavigateToHome?: () => void;
}

const CartScreen: React.FC<CartScreenProps> = ({ 
  onCheckout, 
  onNavigateToOrders,
  onNavigateToHome 
}) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [estimatedDelivery, setEstimatedDelivery] = useState<string>('');
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const headerHeight = useRef(new Animated.Value(100)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  // Convert ApiCartItem to local CartItem interface
  const mapApiCartItemToCartItem = (apiItem: any): CartItem => {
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
        updated_at: product.updated_at || '',
        stock: product.stock || 0,
        weight: product.weight || 0,
        dimensions: product.dimensions || null
      },
      quantity: apiItem.quantity || 1,
      price: parseFloat(product.price || apiItem.price || 0)
    };
  };

  // Calculate estimated delivery
  const calculateEstimatedDelivery = () => {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + 3); // 3 days delivery estimate
    
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    };
    setEstimatedDelivery(deliveryDate.toLocaleDateString('en-US', options));
  };

  useEffect(() => {
    calculateEstimatedDelivery();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated && !authLoading) {
        loadCartItems();
        animateEntrance();
      }
      return () => {
        // Cleanup if needed
      };
    }, [isAuthenticated, authLoading])
  );

  const animateEntrance = () => {
    Animated.parallel([
      Animated.spring(fadeAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateButtonPress = () => {
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const loadCartItems = async () => {
    try {
      setLoading(true);
      const response = await cartApi.getCart();
      
      if (response.data?.success) {
        const apiCartItems: ApiCartItem[] = response.data.data || [];
        const mappedItems = apiCartItems.map(mapApiCartItemToCartItem);
        
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setCartItems(mappedItems);
        calculateTotal(mappedItems);
        
        // Select all items by default
        const newSelectedItems = new Set(mappedItems.map(item => item.id));
        setSelectedItems(newSelectedItems);
      } else {
        setCartItems([]);
        setTotal(0);
        setSelectedItems(new Set());
      }
    } catch (error: any) {
      console.error('Cart load error:', error);
      setCartItems([]);
      setTotal(0);
      setSelectedItems(new Set());
      
      if (error.code !== 'NETWORK_ERROR' && error.code !== 'ECONNABORTED') {
        Alert.alert('Connection Error', 'Unable to load cart. Please check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = (items: CartItem[]) => {
    const selectedItemsArray = items.filter(item => selectedItems.has(item.id));
    const totalAmount = selectedItemsArray.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    setTotal(totalAmount);
  };

  const updateQuantity = async (itemId: number, quantity: number) => {
    if (quantity < 1) return;
    
    try {
      await cartApi.updateCartItem(itemId, quantity);
      
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      loadCartItems();
    } catch (error: any) {
      Alert.alert('Update Failed', 'Unable to update quantity. Please try again.');
    }
  };

  const removeFromCart = async (itemId: number) => {
    Alert.alert(
      'Remove Item',
      'Remove this item from your cart?',
      [
        { 
          text: 'Cancel', 
          style: 'cancel',
          onPress: () => console.log('Cancel pressed')
        },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              await cartApi.removeFromCart(itemId);
              
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              loadCartItems();
              
              // Show success feedback
              Alert.alert('Removed', 'Item removed from cart');
            } catch (error: any) {
              Alert.alert('Error', 'Failed to remove item');
            }
          }
        }
      ],
      { cancelable: true }
    );
  };

  const removeSelectedItems = async () => {
    if (selectedItems.size === 0) {
      Alert.alert('No Selection', 'Please select items to remove');
      return;
    }

    Alert.alert(
      'Remove Items',
      `Remove ${selectedItems.size} selected item(s) from your cart?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              const promises = Array.from(selectedItems).map(itemId => 
                cartApi.removeFromCart(itemId)
              );
              await Promise.all(promises);
              
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              loadCartItems();
              setSelectedItems(new Set());
              setIsSelectionMode(false);
            } catch (error) {
              Alert.alert('Error', 'Failed to remove selected items');
            }
          }
        }
      ]
    );
  };

  const toggleItemSelection = (itemId: number) => {
    const newSelectedItems = new Set(selectedItems);
    if (newSelectedItems.has(itemId)) {
      newSelectedItems.delete(itemId);
    } else {
      newSelectedItems.add(itemId);
    }
    setSelectedItems(newSelectedItems);
    
    // Update total for selected items
    const selectedItemsArray = cartItems.filter(item => newSelectedItems.has(item.id));
    const totalAmount = selectedItemsArray.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    setTotal(totalAmount);
  };

  const toggleSelectAll = () => {
    if (selectedItems.size === cartItems.length) {
      setSelectedItems(new Set());
    } else {
      const allItemIds = new Set(cartItems.map(item => item.id));
      setSelectedItems(allItemIds);
    }
    
    // Update total
    const selectedItemsArray = selectedItems.size === cartItems.length ? [] : cartItems;
    const totalAmount = selectedItemsArray.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    setTotal(totalAmount);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCartItems();
    setRefreshing(false);
  };

  const proceedToCheckout = () => {
    if (selectedItems.size === 0) {
      Alert.alert('No Selection', 'Please select items to checkout');
      return;
    }
    
    animateButtonPress();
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
    loadCartItems();
  };

  const handlePaymentSuccess = () => {
    setShowPayment(false);
    setCurrentOrderId(null);
    loadCartItems();
    
    Alert.alert(
      'Order Successful! 🎉',
      'Your order has been placed successfully.',
      [
        {
          text: 'View Orders',
          onPress: () => onNavigateToOrders?.(),
          style: 'default'
        },
        {
          text: 'Continue Shopping',
          onPress: () => onNavigateToHome?.(),
          style: 'cancel'
        }
      ]
    );
  };

  const renderProductImage = (item: CartItem) => {
    if (item.product.image) {
      return (
        <Image
          source={{ uri: item.product.image }}
          style={styles.productImage}
          resizeMode="cover"
        />
      );
    }
    return (
      <View style={styles.productImagePlaceholder}>
        <Icon name="package-variant" size={24} color={ModernDesignSystem.colors.neutral[500]} />
      </View>
    );
  };

  const renderCartItem = ({ item, index }: { item: CartItem; index: number }) => {
    const itemTotal = item.price * item.quantity;
    const isSelected = selectedItems.has(item.id);
    
    return (
      <Animated.View
        style={[
          styles.cartItemContainer,
          {
            opacity: fadeAnim,
            transform: [
              { translateY: slideAnim },
              { scale: scaleAnim }
            ]
          }
        ]}
      >
        <TouchableOpacity
          style={[
            styles.cartItem,
            isSelected && styles.cartItemSelected
          ]}
          onLongPress={() => setIsSelectionMode(true)}
          delayLongPress={300}
          activeOpacity={0.7}
        >
          {isSelectionMode && (
            <TouchableOpacity
              style={styles.selectionCheckbox}
              onPress={() => toggleItemSelection(item.id)}
            >
              <View style={[
                styles.checkbox,
                isSelected && styles.checkboxSelected
              ]}>
                {isSelected && (
                  <Icon name="check" size={16} color="white" />
                )}
              </View>
            </TouchableOpacity>
          )}
          
          <View style={styles.productInfo}>
            {renderProductImage(item)}
            
            <View style={styles.productDetails}>
              <Text style={styles.productName} numberOfLines={2}>
                {item.product.name}
              </Text>
              
              <View style={styles.productMeta}>
                <Text style={styles.productPrice}>
                  ₱{item.price.toFixed(2)}
                </Text>
                {item.product.stock && (
                  <Text style={[
                    styles.stockBadge,
                    item.product.stock > 10 ? styles.stockInStock : 
                    item.product.stock > 0 ? styles.stockLow : styles.stockOut
                  ]}>
                    {item.product.stock > 10 ? 'In Stock' : 
                     item.product.stock > 0 ? `${item.product.stock} left` : 'Out of Stock'}
                  </Text>
                )}
              </View>
              
              <View style={styles.quantitySection}>
                <View style={styles.quantityControls}>
                  <TouchableOpacity 
                    style={[
                      styles.quantityButton,
                      item.quantity <= 1 && styles.quantityButtonDisabled
                    ]}
                    onPress={() => updateQuantity(item.id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                  >
                    <Icon 
                      name="minus" 
                      size={16} 
                      color={item.quantity <= 1 ? 
                        ModernDesignSystem.colors.neutral[400] : 
                        ModernDesignSystem.colors.neutral[700]} 
                    />
                  </TouchableOpacity>
                  
                  <View style={styles.quantityDisplay}>
                    <Text style={styles.quantityText}>{item.quantity}</Text>
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.quantityButton}
                    onPress={() => updateQuantity(item.id, item.quantity + 1)}
                  >
                    <Icon name="plus" size={16} color={ModernDesignSystem.colors.neutral[700]} />
                  </TouchableOpacity>
                </View>
                
                <TouchableOpacity 
                  style={styles.removeButton}
                  onPress={() => removeFromCart(item.id)}
                >
                  <Icon name="delete-outline" size={18} color={ModernDesignSystem.colors.semantic.error[500]} />
                </TouchableOpacity>
              </View>
              
              <View style={styles.itemTotalRow}>
                <Text style={styles.itemTotalLabel}>Subtotal:</Text>
                <Text style={styles.itemTotal}>₱{itemTotal.toFixed(2)}</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderEmptyCart = () => (
    <Animated.View style={[styles.emptyCartContainer, { opacity: fadeAnim }]}>
      <View style={styles.emptyCartIcon}>
        <Icon name="cart-outline" size={64} color={ModernDesignSystem.colors.neutral[300]} />
      </View>
      <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
      <Text style={styles.emptyCartDescription}>
        Looks like you haven't added any items to your cart yet
      </Text>
      {onNavigateToHome && (
        <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
          <TouchableOpacity 
            style={styles.continueShoppingButton}
            onPress={() => {
              animateButtonPress();
              onNavigateToHome();
            }}
            activeOpacity={0.8}
          >
            <Icon name="storefront-outline" size={20} color="white" style={{ marginRight: 8 }} />
            <Text style={styles.continueShoppingText}>Browse Products</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </Animated.View>
  );

  const renderHeaderActions = () => {
    if (cartItems.length === 0 || !isSelectionMode) return null;
    
    return (
      <Animated.View style={styles.headerActions}>
        <TouchableOpacity
          style={styles.headerActionButton}
          onPress={toggleSelectAll}
        >
          <Icon 
            name={selectedItems.size === cartItems.length ? "checkbox-marked" : "checkbox-blank-outline"} 
            size={24} 
            color={ModernDesignSystem.colors.primary[500]} 
          />
          <Text style={styles.headerActionText}>
            {selectedItems.size === cartItems.length ? 'Deselect All' : 'Select All'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.headerActionButton, styles.headerActionButtonDanger]}
          onPress={removeSelectedItems}
        >
          <Icon name="delete-outline" size={24} color={ModernDesignSystem.colors.semantic.error[500]} />
          <Text style={[styles.headerActionText, styles.headerActionTextDanger]}>
            Remove ({selectedItems.size})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.headerActionClose}
          onPress={() => setIsSelectionMode(false)}
        >
          <Icon name="close" size={24} color={ModernDesignSystem.colors.neutral[600]} />
        </TouchableOpacity>
      </Animated.View>
    );
  };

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
        <View style={styles.authContainer}>
          <View style={styles.authIcon}>
            <Icon name="lock-outline" size={48} color={ModernDesignSystem.colors.neutral[400]} />
          </View>
          <Text style={styles.authTitle}>Sign In Required</Text>
          <Text style={styles.authDescription}>
            Please sign in to view and manage your shopping cart
          </Text>
          <TouchableOpacity style={styles.authButton}>
            <Icon name="login" size={20} color="white" style={{ marginRight: 8 }} />
            <Text style={styles.authButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Show loading while cart is being fetched
  if (loading && !refreshing) {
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
      <StatusBar 
        barStyle="dark-content" 
        backgroundColor={ModernDesignSystem.colors.neutral[50]} 
      />
      
      {/* Header */}
      <Animated.View style={[
        styles.header,
        isSelectionMode && styles.headerSelectionMode
      ]}>
        <View style={styles.headerContent}>
          <View style={styles.headerIcon}>
            <Icon name="cart" size={24} color={ModernDesignSystem.colors.primary[500]} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>
              {isSelectionMode ? 'Select Items' : 'Shopping Cart'}
            </Text>
            <Text style={styles.itemCount}>
              {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
            </Text>
          </View>
          
          {!isSelectionMode && cartItems.length > 0 && (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setIsSelectionMode(true)}
            >
              <Icon name="pencil-outline" size={20} color={ModernDesignSystem.colors.neutral[600]} />
            </TouchableOpacity>
          )}
        </View>
        
        {renderHeaderActions()}
      </Animated.View>

      {cartItems.length === 0 ? (
        renderEmptyCart()
      ) : (
        <>
          {/* Cart Items List */}
          <FlatList
            data={cartItems}
            renderItem={renderCartItem}
            keyExtractor={(item) => `${item.id}-${item.quantity}`}
            style={styles.cartList}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[ModernDesignSystem.colors.primary[500]]}
                tintColor={ModernDesignSystem.colors.primary[500]}
              />
            }
            contentContainerStyle={styles.cartListContent}
            ListHeaderComponent={() => (
              <View style={styles.listHeader}>
                <Text style={styles.listHeaderTitle}>
                  Total: ₱{total.toFixed(2)}
                </Text>
                {estimatedDelivery && (
                  <Text style={styles.deliveryEstimate}>
                    Estimated delivery: {estimatedDelivery}
                  </Text>
                )}
              </View>
            )}
            ListFooterComponent={() => (
              <View style={styles.checkoutSection}>
                <View style={styles.totalContainer}>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Subtotal</Text>
                    <Text style={styles.totalValue}>₱{total.toFixed(2)}</Text>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Shipping</Text>
                    <Text style={styles.totalValueFree}>Free</Text>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Tax</Text>
                    <Text style={styles.totalValue}>₱{(total * 0.12).toFixed(2)}</Text>
                  </View>
                  <View style={[styles.totalRow, styles.totalRowFinal]}>
                    <Text style={styles.totalLabelFinal}>Total</Text>
                    <Text style={styles.totalValueFinal}>
                      ₱{(total + total * 0.12).toFixed(2)}
                    </Text>
                  </View>
                </View>
                
                <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                  <TouchableOpacity 
                    style={[
                      styles.checkoutButton,
                      selectedItems.size === 0 && styles.checkoutButtonDisabled
                    ]}
                    onPress={proceedToCheckout}
                    disabled={selectedItems.size === 0}
                    activeOpacity={0.8}
                  >
                    <View style={styles.checkoutButtonContent}>
                      <Icon name="lock" size={20} color="white" />
                      <Text style={styles.checkoutButtonText}>
                        {selectedItems.size > 0 
                          ? `Checkout (${selectedItems.size} items)` 
                          : 'Select Items to Checkout'}
                      </Text>
                    </View>
                    <Text style={styles.checkoutButtonSubtext}>
                      Secure payment • Free shipping • {estimatedDelivery}
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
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
        onRequestClose={handleCheckoutBack}
      >
        <EnhancedCheckoutScreen
          visible={showCheckout}
          cartItems={cartItems.filter(item => selectedItems.has(item.id))}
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
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
  loadingText: {
    marginTop: ModernDesignSystem.spacing[16],
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },

  // Auth styles
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  authIcon: {
    width: 100,
    height: 100,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  authTitle: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  authDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    textAlign: 'center',
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
    marginBottom: ModernDesignSystem.spacing[24],
    paddingHorizontal: ModernDesignSystem.spacing[16],
  },
  authButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ModernDesignSystem.spacing[32],
    paddingVertical: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    ...ModernDesignSystem.shadows.md,
  },
  authButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
  },

  // Header styles
  header: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingTop: ModernDesignSystem.spacing[12],
    paddingBottom: ModernDesignSystem.spacing[16],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  headerSelectionMode: {
    backgroundColor: ModernDesignSystem.colors.primary[50],
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ModernDesignSystem.spacing[12],
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[1],
  },
  itemCount: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '500',
  },
  editButton: {
    padding: ModernDesignSystem.spacing[8],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: ModernDesignSystem.spacing[12],
    paddingTop: ModernDesignSystem.spacing[12],
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[200],
  },
  headerActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: ModernDesignSystem.spacing[8],
    paddingHorizontal: ModernDesignSystem.spacing[12],
    backgroundColor: 'white',
    borderRadius: ModernDesignSystem.borderRadius.md,
    ...ModernDesignSystem.shadows.xs,
  },
  headerActionText: {
    marginLeft: ModernDesignSystem.spacing[8],
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '600',
    color: ModernDesignSystem.colors.primary[500],
  },
  headerActionButtonDanger: {
    backgroundColor: ModernDesignSystem.colors.semantic.error[50],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.semantic.error[200],
  },
  headerActionTextDanger: {
    color: ModernDesignSystem.colors.semantic.error[600],
  },
  headerActionClose: {
    padding: ModernDesignSystem.spacing[8],
  },

  // List styles
  listHeader: {
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[12],
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    marginBottom: ModernDesignSystem.spacing[12],
  },
  listHeaderTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
  },
  deliveryEstimate: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
  },

  // Cart list styles
  cartList: {
    flex: 1,
  },
  cartListContent: {
    padding: ModernDesignSystem.spacing[16],
    paddingTop: ModernDesignSystem.spacing[12],
  },
  cartItemContainer: {
    marginBottom: ModernDesignSystem.spacing[12],
  },
  cartItem: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[16],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  cartItemSelected: {
    backgroundColor: ModernDesignSystem.colors.primary[50],
    borderColor: ModernDesignSystem.colors.primary[300],
  },
  selectionCheckbox: {
    position: 'absolute',
    left: 16,
    top: 16,
    zIndex: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: ModernDesignSystem.borderRadius.sm,
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.neutral[400],
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    borderColor: ModernDesignSystem.colors.primary[500],
  },

  // Product info styles
  productInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    marginRight: ModernDesignSystem.spacing[16],
  },
  productImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ModernDesignSystem.spacing[16],
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
    lineHeight: ModernDesignSystem.typography.lineHeight.tight,
  },
  productMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ModernDesignSystem.spacing[12],
  },
  productPrice: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
  },
  stockBadge: {
    fontSize: ModernDesignSystem.typography.fontSize.xs,
    fontWeight: '600',
    paddingHorizontal: ModernDesignSystem.spacing[8],
    paddingVertical: ModernDesignSystem.spacing[4],
    borderRadius: ModernDesignSystem.borderRadius.full,
  },
  stockInStock: {
    backgroundColor: ModernDesignSystem.colors.semantic.success[50],
    color: ModernDesignSystem.colors.semantic.success[600],
  },
  stockLow: {
    backgroundColor: ModernDesignSystem.colors.semantic.warning[50],
    color: ModernDesignSystem.colors.semantic.warning[600],
  },
  stockOut: {
    backgroundColor: ModernDesignSystem.colors.semantic.error[50],
    color: ModernDesignSystem.colors.semantic.error[600],
  },

  // Quantity controls
  quantitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ModernDesignSystem.spacing[12],
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
  },
  quantityButtonDisabled: {
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    borderColor: ModernDesignSystem.colors.neutral[100],
  },
  quantityDisplay: {
    minWidth: 40,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: ModernDesignSystem.spacing[8],
  },
  quantityText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
  },
  removeButton: {
    padding: ModernDesignSystem.spacing[8],
  },

  // Item total
  itemTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: ModernDesignSystem.spacing[12],
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[100],
  },
  itemTotalLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '500',
  },
  itemTotal: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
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
    maxWidth: 300,
  },
  continueShoppingButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ModernDesignSystem.spacing[24],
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
    marginTop: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.lg,
  },
  totalContainer: {
    marginBottom: ModernDesignSystem.spacing[20],
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ModernDesignSystem.spacing[8],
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
    fontWeight: '700',
  },
  totalValue: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '600',
  },
  totalValueFree: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.semantic.success[600],
    fontWeight: '600',
  },
  totalValueFinal: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '800',
  },
  checkoutButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingVertical: ModernDesignSystem.spacing[20],
    paddingHorizontal: ModernDesignSystem.spacing[20],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    ...ModernDesignSystem.shadows.md,
  },
  checkoutButtonDisabled: {
    backgroundColor: ModernDesignSystem.colors.neutral[300],
    opacity: 0.7,
  },
  checkoutButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ModernDesignSystem.spacing[8],
  },
  checkoutButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    marginLeft: ModernDesignSystem.spacing[8],
  },
  checkoutButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default CartScreen;