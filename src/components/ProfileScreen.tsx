// Premium Product List Screen with Enhanced UI/UX
import React, { useState, useEffect, useRef } from 'react';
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
  Animated,
  SafeAreaView,
  Platform,
  Easing,
  TextInput,
} from 'react-native';
import { Product, CartItem as ApiCartItem } from '../services/apiTypes';
import api from '../services/api';
import ProductDetailScreen from './ProductDetailScreen';
import EnhancedCheckoutScreen from './EnhancedCheckoutScreen';
import { useAuthErrorHandler } from '../hooks/useAuthErrorHandler';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import { normalizeProductsImages } from '../utils/imageUtils';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, FontAwesome5, Feather } from '@expo/vector-icons';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'rating'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [activeFilter, setActiveFilter] = useState<'all' | 'featured' | 'sale'>('all');
  const [categories, setCategories] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [wishlist, setWishlist] = useState<number[]>([]);
  
  const { handleAuthError } = useAuthErrorHandler();

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerHeight = useRef(180).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const parallaxAnim = useRef(new Animated.Value(0)).current;

  // Simple scroll handler that updates scrollY
  const handleScroll = (event: any) => {
    const y = event.nativeEvent?.contentOffset?.y ?? 0;
    scrollY.setValue(y);
  };

  // Header animations
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, headerHeight / 2, headerHeight],
    outputRange: [1, 0.5, 0],
    extrapolate: 'clamp'
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [0, -100],
    extrapolate: 'clamp'
  });

  const headerBackgroundOpacity = scrollY.interpolate({
    inputRange: [0, 50, 100],
    outputRange: [0, 0.3, 1],
    extrapolate: 'clamp'
  });

  // Convert ApiCartItem to local CartItem interface
  const mapApiCartItemToCartItem = (apiItem: ApiCartItem): CartItem => {
    const product = products.find(p => p.id === apiItem.product_id);
    if (!product) {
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
      quantity: 1,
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

  useEffect(() => {
    console.log('🔄 Starting product list...');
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
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const { width: screenWidth, height: screenHeight } = screenDimensions;
  const isTablet = screenWidth >= 768;
  const numColumns = isTablet ? 3 : 2;
  const cardWidth = (screenWidth - 40) / numColumns - 10;

  const extractCategories = () => {
    if (!Array.isArray(products)) { 
      setCategories(['All']); 
      return; 
    }
    const uniqueCategories = Array.from(new Set(products.map(p =>
      typeof p.category === 'string' ? p.category :
      (typeof p.category === 'object' && p.category && 'name' in p.category) ? p.category.name :
      'General'
    ))).sort();
    setCategories(['All', ...uniqueCategories]);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching products...');
      
      const response = await api.get('/products');
      console.log('🔍 API Response:', response.data);
      
      let productsData = [];
      
      if (response.data?.success && response.data?.data) {
        productsData = response.data.data;
      } else if (response.data && Array.isArray(response.data)) {
        productsData = response.data;
      } else if (response.data && typeof response.data === 'object') {
        if (response.data.products && Array.isArray(response.data.products)) {
          productsData = response.data.products;
        } else if (response.data.items && Array.isArray(response.data.items)) {
          productsData = response.data.items;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          productsData = response.data.data;
        }
      }
      
      console.log('✅ Loaded products:', productsData.length);
      
      const normalizedProducts = normalizeProductsImages(productsData) as Product[];
      setProducts(normalizedProducts);
      extractCategories();
      
    } catch (error: any) {
      console.error('❌ Fetch error:', error);
      handleAuthError(error);
      setProducts([]);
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
      
      // Button animation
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
      
      const response = await api.post('/cart/add', { product_id: productId, quantity: 1 });
      
      if (response.data.success) {
        Alert.alert(
          '🎉 Added to Cart',
          'Product added to cart successfully!',
          [
            { text: 'Continue Shopping', style: 'default' },
            { 
              text: 'View Cart', 
              onPress: () => {
                if (typeof window !== 'undefined' && window.location) {
                  window.location.hash = 'cart';
                }
              },
              style: 'cancel'
            }
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to add product to cart');
      }
    } catch (error: any) {
      console.error('Failed to add to cart:', error);
      Alert.alert('Error', error.message || 'Failed to add product to cart');
    } finally {
      setAddingToCart(prev => ({ ...prev, [productId]: false }));
    }
  };

  const handleBuyNow = async (productId: number) => {
    try {
      setBuyingNow(prev => ({ ...prev, [productId]: true }));
      console.log('🔄 Buy now for product:', productId);
      
      const response = await api.post('/cart/add', { product_id: productId, quantity: 1 });
      console.log('🛒 Add to cart response:', response);
      
      if (response.data?.success) {
        await loadCartItems();
        console.log('✅ Product added, navigating to checkout');
        setSelectedProduct(productId);
        setShowCheckout(true);
      } else {
        Alert.alert('Error', 'Failed to add product to cart');
      }
    } catch (error: any) {
      console.error('❌ Buy now error:', error);
      Alert.alert('Error', 'Failed to add product to cart');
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
    Alert.alert(
      '🎉 Order Successful!',
      `Order #${orderId} has been placed successfully.`,
      [{ text: 'Continue Shopping', style: 'default' }]
    );
  };

  const toggleWishlist = (productId: number) => {
    setWishlist(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const toggleSort = (field: 'name' | 'price' | 'rating') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else { 
      setSortBy(field); 
      setSortOrder('asc'); 
    }
  };

  const filteredProducts = () => {
    let filtered = [...products];
    
    // Category filter
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(p => 
        p.category === selectedCategory || 
        (typeof p.category === 'object' && p.category && 'name' in p.category && p.category.name === selectedCategory)
      );
    }
    
    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Sorting
    filtered.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'price') {
        comparison = (a.price || 0) - (b.price || 0);
      } else {
        comparison = (a.rating || 0) - (b.rating || 0);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    return filtered;
  };

  const renderProduct = ({ item, index }: { item: Product; index: number }) => {
    const isInWishlist = wishlist.includes(item.id);
    const isAdding = addingToCart[item.id];
    const isBuying = buyingNow[item.id];
    
    return (
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim }
          ]
        }}
      >
        <TouchableOpacity 
          style={[styles.productCard, { width: cardWidth }]}
          onPress={() => handleProductPress(item.id)}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={['#ffffff', '#f8fafc']}
            style={styles.productGradient}
          >
            {/* Product Image */}
            <View style={styles.imageContainer}>
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.productImage} />
              ) : (
                <LinearGradient
                  colors={['#f1f5f9', '#e2e8f0']}
                  style={styles.noImageGradient}
                >
                  <Ionicons name="cube-outline" size={40} color="#94a3b8" />
                  <Text style={styles.noImageText}>Product Image</Text>
                </LinearGradient>
              )}
              
              {/* Wishlist Button */}
              <TouchableOpacity 
                style={styles.wishlistButton}
                onPress={() => toggleWishlist(item.id)}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={isInWishlist ? ['#ff4757', '#ff6b81'] : ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.7)']}
                  style={styles.wishlistGradient}
                >
                  <Ionicons 
                    name={isInWishlist ? "heart" : "heart-outline"} 
                    size={20} 
                    color={isInWishlist ? "white" : "#475569"} 
                  />
                </LinearGradient>
              </TouchableOpacity>
              
              {/* Category Badge */}
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>
                  {typeof item.category === 'string' ? item.category : 
                   (typeof item.category === 'object' && item.category && 'name' in item.category) ? 
                   (item.category as any).name : 'General'}
                </Text>
              </View>
            </View>

            {/* Product Info */}
            <View style={styles.productInfo}>
              <Text style={styles.productName} numberOfLines={2}>
                {item.name}
              </Text>
              
              {/* Rating */}
              <View style={styles.ratingContainer}>
                <View style={styles.stars}>
                  <Ionicons name="star" size={12} color="#FFD700" />
                  <Ionicons name="star" size={12} color="#FFD700" />
                  <Ionicons name="star" size={12} color="#FFD700" />
                  <Ionicons name="star" size={12} color="#FFD700" />
                  <Ionicons name="star-half" size={12} color="#FFD700" />
                </View>
                <Text style={styles.ratingText}>4.5</Text>
              </View>
              
              {/* Price */}
              <Text style={styles.productPrice}>
                ₱{typeof item.price === 'number' ? item.price.toFixed(2) : 
                  typeof item.price === 'string' ? parseFloat(item.price).toFixed(2) : '0.00'}
              </Text>
              
              {/* Stock Status */}
              <View style={styles.stockContainer}>
                <View style={[styles.stockDot, item.stock && item.stock > 0 ? styles.inStock : styles.outOfStock]} />
                <Text style={styles.stockText}>
                  {item.stock && item.stock > 0 ? 'In Stock' : 'Out of Stock'}
                </Text>
              </View>
              
              {/* Action Buttons */}
              <View style={styles.buttonRow}>
                <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                  <TouchableOpacity 
                    style={[
                      styles.addToCartButton,
                      isAdding && styles.buttonDisabled
                    ]}
                    onPress={() => handleAddToCart(item.id)}
                    disabled={isAdding}
                    activeOpacity={0.8}
                  >
                    {isAdding ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <View style={styles.buttonContent}>
                        <Ionicons name="cart-outline" size={16} color="white" />
                        <Text style={styles.buttonText}>Add to Cart</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </Animated.View>
                
                <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                  <TouchableOpacity 
                    style={[
                      styles.buyNowButton,
                      (isBuying || !item.stock || item.stock <= 0) && styles.buttonDisabled
                    ]}
                    onPress={() => handleBuyNow(item.id)}
                    disabled={isBuying || !item.stock || item.stock <= 0}
                    activeOpacity={0.8}
                  >
                    {isBuying ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <View style={styles.buttonContent}>
                        <Ionicons name="flash-outline" size={16} color="white" />
                        <Text style={styles.buttonText}>Buy Now</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderHeader = () => {
    return (
      <Animated.View 
        style={[
          styles.header,
          {
            opacity: headerOpacity,
            transform: [{ translateY: headerTranslateY }]
          }
        ]}
      >
        <LinearGradient
          colors={[ModernDesignSystem.colors.primary[500], ModernDesignSystem.colors.primary[600]]}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerTextContainer}>
              <Text style={styles.headerTitle}>Yakan Crafts</Text>
              <Text style={styles.headerSubtitle}>Premium Handcrafted Products</Text>
            </View>
            
            <View style={styles.headerStats}>
              <View style={styles.statItem}>
                <Ionicons name="cube-outline" size={20} color="white" />
                <Text style={styles.statNumber}>{products.length}</Text>
                <Text style={styles.statLabel}>Products</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  };

  const renderSearchBar = () => (
    <Animated.View 
      style={[
        styles.searchContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={styles.searchBlur}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={ModernDesignSystem.colors.neutral[500]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={ModernDesignSystem.colors.neutral[500]}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={ModernDesignSystem.colors.neutral[400]} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Animated.View>
  );

  const renderCategories = () => (
    <Animated.View 
      style={[
        styles.categoriesContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesScroll}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              selectedCategory === category && styles.categoryChipActive
            ]}
            onPress={() => setSelectedCategory(category)}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.categoryText,
              selectedCategory === category && styles.categoryTextActive
            ]}>
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Animated.View>
  );

  const renderSortOptions = () => (
    <Animated.View 
      style={[
        styles.sortContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>Sort by:</Text>
        <View style={styles.sortButtons}>
          {(['name', 'price', 'rating'] as const).map((field) => (
            <TouchableOpacity
              key={field}
              style={[
                styles.sortButton,
                sortBy === field && styles.sortButtonActive
              ]}
              onPress={() => toggleSort(field)}
              activeOpacity={0.7}
            >
              <Ionicons 
                name={
                  field === 'name' ? 'text-outline' :
                  field === 'price' ? 'pricetag-outline' :
                  'star-outline'
                }
                size={16}
                color={sortBy === field ? 'white' : ModernDesignSystem.colors.neutral[600]}
              />
              <Text style={[
                styles.sortButtonText,
                sortBy === field && styles.sortButtonTextActive
              ]}>
                {field.charAt(0).toUpperCase() + field.slice(1)}
              </Text>
              {sortBy === field && (
                <Ionicons 
                  name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} 
                  size={12} 
                  color="white" 
                />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Animated.View>
  );

  const renderFilterTabs = () => (
    <Animated.View 
      style={[
        styles.filterTabsContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={styles.filterTabs}>
        {(['all', 'featured', 'sale'] as const).map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterTab,
              activeFilter === filter && styles.filterTabActive
            ]}
            onPress={() => setActiveFilter(filter)}
            activeOpacity={0.7}
          >
            <Ionicons 
              name={
                filter === 'all' ? 'apps-outline' :
                filter === 'featured' ? 'star-outline' :
                'pricetag-outline'
              }
              size={18}
              color={activeFilter === filter ? 'white' : ModernDesignSystem.colors.neutral[600]}
            />
            <Text style={[
              styles.filterTabText,
              activeFilter === filter && styles.filterTabTextActive
            ]}>
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </Animated.View>
  );

  const renderNavigationButtons = () => (
    <View style={styles.navigationButtons}>
      {[
        { icon: 'home-outline', label: 'Home', screen: 'home' },
        { icon: 'person-outline', label: 'Login', screen: 'login' },
        { icon: 'create-outline', label: 'Register', screen: 'register' },
        { icon: 'cart-outline', label: 'Cart', screen: 'cart' },
        { icon: 'grid-outline', label: 'Dashboard', screen: 'dashboard' },
      ].map((nav) => (
        <TouchableOpacity
          key={nav.screen}
          style={styles.navButton}
          onPress={() => {
            if (typeof window !== 'undefined' && window.location) {
              window.location.hash = nav.screen;
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name={nav.icon as any} size={20} color={ModernDesignSystem.colors.primary[600]} />
          <Text style={styles.navButtonText}>{nav.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <LinearGradient
        colors={['#f8fafc', '#ffffff']}
        style={styles.emptyStateGradient}
      >
        <Ionicons name="search-outline" size={60} color={ModernDesignSystem.colors.neutral[400]} />
        <Text style={styles.emptyStateTitle}>
          {searchQuery ? 'No Products Found' : 'No Products Available'}
        </Text>
        <Text style={styles.emptyStateText}>
          {searchQuery 
            ? `No products found for "${searchQuery}". Try a different search.`
            : 'Check back soon for new products.'}
        </Text>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={fetchProducts}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh-outline" size={20} color="white" />
          <Text style={styles.refreshButtonText}>Refresh Products</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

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
        onSuccess={handleCheckoutSuccess}
        cartItems={cartItems}
        total={getTotalAmount()}
      />
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <LinearGradient
          colors={['#ffffff', '#f8fafc']}
          style={styles.loadingContainer}
        >
          <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.loadingText}>Loading Products</Text>
          <Text style={styles.loadingSubtext}>Discovering premium Yakan crafts</Text>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  const productsToRender = filteredProducts();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={ModernDesignSystem.colors.primary[500]} />
      
      {/* Animated Header */}
      <Animated.View 
        style={[
          styles.stickyHeader,
          {
            opacity: headerBackgroundOpacity,
            transform: [{ translateY: headerTranslateY }]
          }
        ]}
      >
        <View style={styles.stickyHeaderBlur}>
          <View style={styles.stickyHeaderContent}>
            <Text style={styles.stickyHeaderTitle} numberOfLines={1}>
              {searchQuery ? `Search: ${searchQuery}` : 'Yakan Crafts'}
            </Text>
            <View style={styles.stickyHeaderActions}>
              <Text style={styles.productCount}>{productsToRender.length} products</Text>
            </View>
          </View>
        </View>
      </Animated.View>
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={ModernDesignSystem.colors.primary[500]}
            colors={[ModernDesignSystem.colors.primary[500]]}
            progressBackgroundColor="#ffffff"
          />
        }
        scrollEventThrottle={16}
        onScroll={handleScroll}
      >
        {renderHeader()}
        <View style={styles.content}>
          {renderSearchBar()}
          {renderCategories()}
          {renderSortOptions()}
          {renderFilterTabs()}
          {renderNavigationButtons()}
          
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsCount}>
              {searchQuery 
                ? `${productsToRender.length} result${productsToRender.length !== 1 ? 's' : ''} for "${searchQuery}"`
                : `${productsToRender.length} product${productsToRender.length !== 1 ? 's' : ''} available`}
            </Text>
            {selectedCategory !== 'All' && (
              <View style={styles.activeFilterBadge}>
                <Text style={styles.activeFilterText}>{selectedCategory}</Text>
                <TouchableOpacity onPress={() => setSelectedCategory('All')}>
                  <Ionicons name="close" size={14} color="white" />
                </TouchableOpacity>
              </View>
            )}
          </View>
          
          {productsToRender.length === 0 ? (
            renderEmptyState()
          ) : (
            <FlatList
              data={productsToRender}
              renderItem={renderProduct}
              keyExtractor={item => item.id.toString()}
              scrollEnabled={false}
              numColumns={numColumns}
              contentContainerStyle={styles.productsGrid}
              columnWrapperStyle={styles.productsRow}
            />
          )}
        </View>
      </ScrollView>
      
      {/* Floating Buttons */}
      <TouchableOpacity 
        style={styles.floatingCartButton}
        onPress={() => {
          if (typeof window !== 'undefined' && window.location) {
            window.location.hash = 'cart';
          }
        }}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[ModernDesignSystem.colors.primary[500], ModernDesignSystem.colors.primary[600]]}
          style={styles.floatingButtonGradient}
        >
          <Ionicons name="cart" size={24} color="white" />
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>3</Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={styles.floatingRefreshButton}
        onPress={fetchProducts}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['#ffffff', '#f8fafc']}
          style={styles.floatingRefreshGradient}
        >
          <Ionicons name="refresh" size={20} color={ModernDesignSystem.colors.neutral[700]} />
        </LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingBottom: 120,
  },
  header: {
    height: 180,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
  },
  headerGradient: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: 'white',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  headerStats: {
    alignItems: 'flex-end',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: 'white',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '600',
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    height: 80,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
  },
  stickyHeaderBlur: {
    flex: 1,
    justifyContent: 'center',
  },
  stickyHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  stickyHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
  stickyHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  productCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  searchBlur: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
  },
  categoriesContainer: {
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  categoriesScroll: {
    paddingRight: 20,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryChipActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    borderColor: ModernDesignSystem.colors.primary[500],
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  categoryTextActive: {
    color: 'white',
  },
  sortContainer: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sortLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    gap: 6,
  },
  sortButtonActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
  },
  sortButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  sortButtonTextActive: {
    color: 'white',
  },
  filterTabsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  filterTabs: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 4,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  filterTabActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  filterTabTextActive: {
    color: 'white',
  },
  navigationButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    gap: 6,
  },
  navButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: ModernDesignSystem.colors.primary[600],
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  activeFilterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  activeFilterText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  productsGrid: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  productsRow: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  productCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  productGradient: {
    flex: 1,
  },
  imageContainer: {
    height: 150,
    backgroundColor: '#f8fafc',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  noImageGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noImageText: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 8,
  },
  wishlistButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  wishlistGradient: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  productInfo: {
    padding: 16,
    gap: 8,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    lineHeight: 22,
    height: 44,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stars: {
    flexDirection: 'row',
    gap: 1,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  productPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: ModernDesignSystem.colors.primary[600],
  },
  stockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stockDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  inStock: {
    backgroundColor: '#10b981',
  },
  outOfStock: {
    backgroundColor: '#ef4444',
  },
  stockText: {
    fontSize: 12,
    color: '#64748b',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addToCartButton: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingVertical: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  buyNowButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  buttonText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  emptyState: {
    marginHorizontal: 20,
    marginTop: 40,
  },
  emptyStateGradient: {
    padding: 40,
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    shadowColor: ModernDesignSystem.colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  refreshButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginTop: 16,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
  },
  floatingCartButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 100,
  },
  floatingButtonGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ff4757',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  cartBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '800',
  },
  floatingRefreshButton: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  floatingRefreshGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ProductListScreen;