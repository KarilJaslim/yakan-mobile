import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  FlatList, 
  ActivityIndicator,
  RefreshControl,
  Platform,
  Dimensions,
  Animated,
  Image,
  AppState,
  Alert,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { Product } from '../services/apiTypes';
import api from '../services/api';
import { cartApi } from '../services/apiEndpoints';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import DesignSystem from '../styles/DesignSystem';
import { normalizeProductsImages } from '../utils/imageUtils';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, FontAwesome5, Feather, AntDesign } from '@expo/vector-icons';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const calculateNumColumns = () => {
  if (screenWidth >= 1024) return 4;
  if (screenWidth >= 768) return 3;
  if (screenWidth >= 600) return 2;
  return 2;
};

const cardMargin = screenWidth < 375 ? 8 : 16;
const cardPadding = screenWidth < 375 ? 12 : 20;
const numColumns = calculateNumColumns();
const availableWidth = screenWidth - (cardMargin * 2);
const cardWidth = Math.min(
  (availableWidth - (cardMargin * (numColumns - 1))) / numColumns,
  200
);

interface ProductCatalogScreenProps {
  onProductSelect: (productId: number) => void;
  onBack: () => void;
  navigation?: any;
  onAddToCart?: (productId: number) => void;
  onCheckout?: () => void;
  showCartIcon?: boolean;
  onCartPress?: () => void;
}

const ProductCatalogScreenInner: React.FC<ProductCatalogScreenProps> = ({ 
  onProductSelect, 
  onBack, 
  navigation, 
  onAddToCart, 
  onCheckout, 
  showCartIcon, 
  onCartPress 
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'rating'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [activeTab, setActiveTab] = useState('products');
  const [addingToCart, setAddingToCart] = useState<number | null>(null);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [minRating, setMinRating] = useState(0);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;
  const filterAnim = useRef(new Animated.Value(0)).current;
  const parallaxAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  const appState = useRef(AppState.currentState);
  const refreshInterval = useRef<NodeJS.Timeout | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerHeight = useRef(120).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, headerHeight / 2, headerHeight],
    outputRange: [1, 0.5, 0],
    extrapolate: 'clamp'
  });

  const headerTranslate = scrollY.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [0, -50],
    extrapolate: 'clamp'
  });

  // Simple scroll handler to update scrollY
  const handleScroll = (event: any) => {
    const y = event.nativeEvent?.contentOffset?.y ?? 0;
    scrollY.setValue(y);
  };

  useEffect(() => { 
    Animated.parallel([
      Animated.timing(fadeAnim, { 
        toValue: 1, 
        duration: 800, 
        useNativeDriver: true 
      }),
      Animated.timing(slideAnim, { 
        toValue: 0, 
        duration: 600, 
        useNativeDriver: true 
      }),
      Animated.timing(scaleAnim, { 
        toValue: 1, 
        duration: 400, 
        useNativeDriver: true 
      }),
    ]).start();
    loadProducts(); 
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        loadProducts(true);
      }
      appState.current = nextAppState;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    refreshInterval.current = setInterval(() => loadProducts(true), 30000);
    return () => {
      if (refreshInterval.current) {
        clearInterval(refreshInterval.current);
      }
    };
  }, []);

  useEffect(() => { extractCategories(); }, [products]);

  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  const loadProducts = useCallback(async (silent: boolean = false) => {
    try {
      if (!silent) { 
        setLoading(true); 
        setError(null); 
      }
      const response = await api.get('/products');
      if (response.data.success) {
        const productsData = Array.isArray(response.data.data) ? response.data.data : response.data.data?.data || [];
        setProducts(normalizeProductsImages(productsData) as Product[]);
        setIsOfflineMode(false);
      } else {
        setProducts([]);
        setError(response.data.message || 'Failed to load products');
      }
    } catch (error: any) {
      let errorMessage = 'Unable to load products';
      if (!error.response) { 
        errorMessage = 'Cannot connect to server'; 
        setIsOfflineMode(true); 
      }
      else if (error.response.status === 404) errorMessage = 'Products endpoint not found';
      else if (error.response.status === 500) errorMessage = 'Server error';
      setError(errorMessage);
      setProducts([]);
    } finally { 
      setLoading(false); 
      setRefreshing(false); 
    }
  }, []);

  const extractCategories = useCallback(() => {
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
  }, [products]);

  const performSearch = async (query: string) => {
    if (!query.trim()) { 
      setIsSearchMode(false); 
      setSearchResults([]); 
      return; 
    }
    try {
      setSearchLoading(true);
      setIsSearchMode(true);
      const response = await api.get(`/products/search?q=${encodeURIComponent(query.trim())}`);
      const searchData = Array.isArray(response.data.data) ? response.data.data : response.data.data?.data || [];
      setSearchResults(normalizeProductsImages(searchData) as Product[]);
    } catch { 
      setSearchResults([]); 
    } finally { 
      setSearchLoading(false); 
    }
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (searchTimeout) clearTimeout(searchTimeout);
    const timeout = setTimeout(() => performSearch(query), 300);
    setSearchTimeout(timeout);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setIsSearchMode(false);
    setSearchResults([]);
    searchTimeout && clearTimeout(searchTimeout);
  };

  const toggleFilters = () => {
    Animated.spring(filterAnim, {
      toValue: showFilters ? 0 : 1,
      useNativeDriver: true,
      tension: 150,
      friction: 12,
    }).start();
    setShowFilters(!showFilters);
  };

  const filteredAndSortedProducts = () => {
    let filtered = isSearchMode ? searchResults : [...products];
    
    // Category filter
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(p => 
        p.category === selectedCategory || 
        (typeof p.category === 'object' && p.category && 'name' in p.category && p.category.name === selectedCategory)
      );
    }
    
    // Price range filter
    filtered = filtered.filter(p => 
      p.price >= priceRange[0] && p.price <= priceRange[1]
    );
    
    // Rating filter
    if (minRating > 0) {
      filtered = filtered.filter(p => (p.rating || 0) >= minRating);
    }
    
    // Sorting
    filtered.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'price') {
        comparison = (a.price - b.price);
      } else {
        comparison = (a.rating || 0) - (b.rating || 0);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    return filtered;
  };

  const handleRefresh = () => { 
    setRefreshing(true); 
    loadProducts(); 
  };

  const handleAddToCart = async (product: Product) => {
    try {
      setAddingToCart(product.id);
      console.log('Adding product to cart:', product.name);
      
      // Add to cart using the cart API
      await cartApi.addToCart(product.id, 1);
      
      // Show success animation
      Animated.sequence([
        Animated.timing(new Animated.Value(1), {
          toValue: 1.2,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(new Animated.Value(1.2), {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
      
      Alert.alert('Success', `${product.name} added to cart!`, [
        {
          text: 'View Cart',
          onPress: onCartPress,
          style: 'default'
        },
        {
          text: 'Continue Shopping',
          style: 'cancel'
        }
      ]);
      
      if (onAddToCart) {
        onAddToCart(product.id);
      }
      
      if (onCheckout) {
        setTimeout(() => {
          onCheckout();
        }, 500);
      }
      
    } catch (error: any) {
      console.error('Failed to add to cart:', error?.response?.data || error?.message || error);
      const serverMessage = error?.response?.data?.message || error?.response?.data?.error;
      Alert.alert(
        'Error',
        serverMessage
          ? `Failed to add product to cart: ${serverMessage}`
          : 'Failed to add product to cart. Please try again.'
      );
    } finally {
      setAddingToCart(null);
    }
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

  const renderHeader = () => (
    <Animated.View style={[
      styles.headerContainer, 
      { 
        opacity: headerOpacity,
        transform: [{ translateY: headerTranslate }]
      }
    ]}>
      <LinearGradient
        colors={['#ffffff', '#f8fafc']}
        style={styles.headerGradient}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={onBack} 
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color={ModernDesignSystem.colors.primary[600]} />
          </TouchableOpacity>
          
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Product Catalog</Text>
            <Text style={styles.headerSubtitle}>
              Discover authentic Yakan crafts
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={() => loadProducts()} 
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={22} color={ModernDesignSystem.colors.primary[600]} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="cube-outline" size={20} color={ModernDesignSystem.colors.primary[500]} />
            <Text style={styles.statNumber}>{products.length}</Text>
            <Text style={styles.statLabel}>Products</Text>
          </View>
          
          <View style={styles.statDivider} />
          
          <View style={styles.statItem}>
            <Ionicons name="layers-outline" size={20} color={ModernDesignSystem.colors.primary[500]} />
            <Text style={styles.statNumber}>{categories.length}</Text>
            <Text style={styles.statLabel}>Categories</Text>
          </View>
          
          <View style={styles.statDivider} />
          
          <View style={styles.statItem}>
            <Ionicons name="star-outline" size={20} color={ModernDesignSystem.colors.primary[500]} />
            <Text style={styles.statNumber}>
              {products.reduce((acc, p) => acc + (p.rating || 0), 0) / products.length || 0}
            </Text>
            <Text style={styles.statLabel}>Avg Rating</Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );

  const renderSearchBar = () => (
    <Animated.View 
      style={[
        styles.searchContainer, 
        { 
          transform: [
            { scale: searchAnim },
            { translateY: slideAnim }
          ],
          opacity: fadeAnim
        }
      ]}
    >
      <View style={styles.searchBlur}>
        <View style={[styles.searchInputContainer, searchFocused && styles.searchInputFocused]}>
          <Ionicons 
            name="search" 
            size={20} 
            color={searchFocused ? ModernDesignSystem.colors.primary[500] : ModernDesignSystem.colors.neutral[500]} 
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products, patterns, colors..."
            value={searchQuery}
            onChangeText={handleSearchChange}
            onFocus={() => { 
              setSearchFocused(true); 
              Animated.spring(searchAnim, { 
                toValue: 1.02, 
                useNativeDriver: true 
              }).start(); 
            }}
            onBlur={() => { 
              setSearchFocused(false); 
              Animated.spring(searchAnim, { 
                toValue: 1, 
                useNativeDriver: true 
              }).start(); 
            }}
            placeholderTextColor={ModernDesignSystem.colors.neutral[500]}
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity 
              style={styles.clearButton} 
              onPress={clearSearch}
              activeOpacity={0.7}
            >
              <Ionicons name="close-circle" size={20} color={ModernDesignSystem.colors.neutral[400]} />
            </TouchableOpacity>
          )}
          {searchLoading && (
            <ActivityIndicator 
              size="small" 
              color={ModernDesignSystem.colors.primary[500]} 
              style={styles.searchLoadingIndicator} 
            />
          )}
        </View>
      </View>
    </Animated.View>
  );

  const renderCategories = () => (
    <Animated.View 
      style={[
        styles.categoriesContainer,
        { opacity: fadeAnim }
      ]}
    >
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesScrollContent}
      >
        {categories.map((category, index) => {
          const isSelected = selectedCategory === category;
          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                isSelected && styles.categoryChipActive,
                index === 0 && styles.firstCategoryChip,
                index === categories.length - 1 && styles.lastCategoryChip
              ]}
              onPress={() => setSelectedCategory(category)}
              activeOpacity={0.7}
            >
              {category === 'All' && (
                <Ionicons 
                  name="apps" 
                  size={16} 
                  color={isSelected ? 'white' : ModernDesignSystem.colors.neutral[600]} 
                  style={styles.categoryIcon}
                />
              )}
              <Text style={[
                styles.categoryText,
                isSelected && styles.categoryTextActive
              ]}>
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </Animated.View>
  );

  const renderSortOptions = () => (
    <Animated.View 
      style={[
        styles.sortContainer,
        { opacity: fadeAnim }
      ]}
    >
      <View style={styles.sortHeader}>
        <View style={styles.sortLabelContainer}>
          <Ionicons name="filter" size={18} color={ModernDesignSystem.colors.neutral[700]} />
          <Text style={styles.sortLabel}>Sort & Filter</Text>
        </View>
        
        <TouchableOpacity 
          style={styles.filterToggleButton}
          onPress={toggleFilters}
          activeOpacity={0.7}
        >
          <Ionicons 
            name={showFilters ? "chevron-up" : "options-outline"} 
            size={20} 
            color={ModernDesignSystem.colors.primary[500]} 
          />
          <Text style={styles.filterToggleText}>
            {showFilters ? 'Hide Filters' : 'More Filters'}
          </Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.sortButtons}>
        {(['name', 'price', 'rating'] as const).map((field) => {
          const isActive = sortBy === field;
          return (
            <TouchableOpacity 
              key={field} 
              style={[
                styles.sortButton,
                isActive && styles.sortButtonActive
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
                color={isActive ? 'white' : ModernDesignSystem.colors.neutral[600]}
              />
              <Text style={[
                styles.sortButtonText,
                isActive && styles.sortButtonTextActive
              ]}>
                {field.charAt(0).toUpperCase() + field.slice(1)}
              </Text>
              {isActive && (
                <Ionicons 
                  name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} 
                  size={12} 
                  color="white" 
                  style={styles.sortArrow}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </Animated.View>
  );

  const renderProduct = ({ item, index }: { item: Product, index: number }) => {
    const isInWishlist = wishlist.includes(item.id);
    const isAdding = addingToCart === item.id;
    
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
          style={[
            styles.productCard, 
            { width: cardWidth }
          ]} 
          onPress={() => onProductSelect(item.id)} 
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={['#ffffff', '#f8fafc']}
            style={styles.productGradient}
          >
            {/* Product Image */}
            <View style={styles.productImageContainer}>
              {item.image ? (
                <Image 
                  source={{ uri: item.image }} 
                  style={styles.productImageStyle} 
                  resizeMode="cover" 
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons name="image-outline" size={40} color={ModernDesignSystem.colors.neutral[400]} />
                </View>
              )}
              
              {/* Quick View Button */}
              <TouchableOpacity 
                style={styles.quickViewButton} 
                onPress={() => onProductSelect(item.id)}
                activeOpacity={0.8}
              >
                <Ionicons name="eye-outline" size={18} color={ModernDesignSystem.colors.neutral[700]} />
              </TouchableOpacity>
              
              {/* Wishlist Button */}
              <TouchableOpacity 
                style={styles.wishlistButton} 
                onPress={() => toggleWishlist(item.id)}
                activeOpacity={0.8}
              >
                <Ionicons 
                  name={isInWishlist ? "heart" : "heart-outline"} 
                  size={20} 
                  color={isInWishlist ? "#ff4757" : ModernDesignSystem.colors.neutral[700]} 
                />
              </TouchableOpacity>
              
              {/* Category Badge */}
              <View style={styles.productCategoryBadge}>
                <Text style={styles.productCategoryText}>
                  {typeof item.category === 'string' ? item.category : 
                   (typeof item.category === 'object' && item.category && 'name' in item.category) ? 
                   item.category.name : 'General'}
                </Text>
              </View>
            </View>

            {/* Product Info */}
            <View style={styles.productInfo}>
              <Text style={styles.productName} numberOfLines={2}>
                {item.name}
              </Text>
              
              <View style={styles.productMeta}>
                <View style={styles.ratingContainer}>
                  <Ionicons name="star" size={14} color="#FFD700" />
                  <Text style={styles.productRating}>
                    {item.rating?.toFixed(1) || '4.0'}
                  </Text>
                  <Text style={styles.ratingCount}>({item.reviews ? item.reviews.length : 0})</Text>
                </View>
              </View>
              
              <View style={styles.priceContainer}>
                <View>
                  <Text style={styles.productPrice}>
                    ₱{typeof item.price === 'number' ? item.price.toFixed(2) : parseFloat(item.price || '0').toFixed(2)}
                  </Text>
                  {item.originalPrice && (
                    <Text style={styles.originalPrice}>
                      ₱{item.originalPrice.toFixed(2)}
                    </Text>
                  )}
                </View>
                
                <TouchableOpacity 
                  style={[
                    styles.addToCartButton,
                    isAdding && styles.addToCartButtonDisabled
                  ]} 
                  onPress={() => handleAddToCart(item)}
                  disabled={isAdding}
                  activeOpacity={0.8}
                >
                  {isAdding ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Ionicons name="cart-outline" size={20} color="white" />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <LinearGradient
        colors={['#f8fafc', '#ffffff']}
        style={styles.emptyStateGradient}
      >
        <Ionicons name="search-outline" size={60} color={ModernDesignSystem.colors.neutral[400]} />
        <Text style={styles.emptyStateTitle}>
          {isSearchMode ? 'No search results found' : 'No products found'}
        </Text>
        <Text style={styles.emptyStateText}>
          {isSearchMode ? 
            `No products found for "${searchQuery}"` : 
            'Try adjusting your search or filters'}
        </Text>
        <TouchableOpacity 
          style={styles.clearFiltersButton} 
          onPress={() => { clearSearch(); setSelectedCategory('All'); }}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh-outline" size={18} color="white" />
          <Text style={styles.clearFiltersText}>
            {isSearchMode ? 'Clear Search' : 'Clear Filters'}
          </Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  const renderFiltersPanel = () => (
    <Animated.View 
      style={[
        styles.filtersPanel,
        {
          opacity: filterAnim,
          transform: [{
            translateY: filterAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [-20, 0]
            })
          }]
        }
      ]}
    >
      <View style={styles.filtersBlur}>
        <View style={styles.filtersContent}>
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Price Range</Text>
            {/* Price range slider would go here */}
          </View>
          
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Minimum Rating</Text>
            {/* Rating filter would go here */}
          </View>
        </View>
      </View>
    </Animated.View>
  );

  if (loading) return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <LinearGradient
        colors={['#ffffff', '#f8fafc']}
        style={styles.loadingContainer}
      >
        <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
        <Text style={styles.loadingText}>Loading Products...</Text>
        <Text style={styles.loadingSubtext}>Discovering authentic Yakan crafts</Text>
      </LinearGradient>
    </View>
  );

  if (error && products.length === 0) return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <LinearGradient
        colors={['#ffffff', '#f8fafc']}
        style={styles.errorContainer}
      >
        <Ionicons name="cloud-offline-outline" size={80} color={ModernDesignSystem.colors.neutral[400]} />
        <Text style={styles.errorTitle}>Connection Error</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        
        {isOfflineMode && (
          <View style={styles.offlineBadge}>
            <Ionicons name="wifi-outline" size={16} color="white" />
            <Text style={styles.offlineBadgeText}>Offline Mode</Text>
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={() => loadProducts()}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh-outline" size={20} color="white" />
          <Text style={styles.retryButtonText}>Retry Connection</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  const filteredProducts = filteredAndSortedProducts();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      <Animated.ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={ModernDesignSystem.colors.primary[500]}
            colors={[ModernDesignSystem.colors.primary[500]]}
            progressBackgroundColor="#ffffff"
          />
        }
        scrollEventThrottle={16}
        onScroll={handleScroll}
      >
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <LinearGradient
            colors={[ModernDesignSystem.colors.primary[500], ModernDesignSystem.colors.primary[600]]}
            style={styles.heroGradient}
          >
            <Text style={styles.heroTitle}>Yakan Artistry</Text>
            <Text style={styles.heroSubtitle}>Handcrafted with tradition and passion</Text>
          </LinearGradient>
        </View>

        <View style={styles.mainContent}>
          {renderSearchBar()}
          {renderCategories()}
          {renderSortOptions()}
          
          {showFilters && renderFiltersPanel()}
          
          <View style={styles.resultsHeader}>
            <View>
              <Text style={styles.resultsCount}>
                {isSearchMode ? 
                  `${searchResults.length} result${searchResults.length !== 1 ? 's' : ''} for "${searchQuery}"` : 
                  `${filteredProducts.length} product${filteredProducts.length !== 1 ? 's' : ''} available`}
              </Text>
              {selectedCategory !== 'All' && (
                <Text style={styles.resultsCategory}>
                  in <Text style={styles.resultsCategoryHighlight}>{selectedCategory}</Text>
                </Text>
              )}
            </View>
            
            {isSearchMode && (
              <TouchableOpacity 
                style={styles.clearSearchButton}
                onPress={clearSearch}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle-outline" size={20} color={ModernDesignSystem.colors.primary[500]} />
                <Text style={styles.clearSearchLink}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {filteredProducts.length === 0 ? (
            renderEmptyState()
          ) : (
            <FlatList
              data={filteredProducts}
              renderItem={renderProduct}
              keyExtractor={item => item.id.toString()}
              scrollEnabled={false}
              numColumns={numColumns}
              contentContainerStyle={[
                styles.productsList,
                numColumns > 1 && { paddingHorizontal: cardMargin }
              ]}
              columnWrapperStyle={numColumns > 1 ? styles.productsRow : undefined}
            />
          )}
        </View>
      </Animated.ScrollView>
      
      {renderHeader()}
      
      {/* Floating Action Button */}
      {onCartPress && (
        <TouchableOpacity 
          style={styles.floatingCartButton}
          onPress={onCartPress}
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
      )}
    </SafeAreaView>
  );
};

const ProductCatalogScreen: React.FC<ProductCatalogScreenProps> = (props) => {
  try { 
    return <ProductCatalogScreenInner {...props} />; 
  } catch (error) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <LinearGradient
          colors={['#ffffff', '#f8fafc']}
          style={styles.errorContainer}
        >
          <Ionicons name="alert-circle-outline" size={80} color={ModernDesignSystem.colors.neutral[400]} />
          <Text style={styles.errorTitle}>Screen Error</Text>
          <Text style={styles.errorMessage}>
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </Text>
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={() => props.onBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back-outline" size={20} color="white" />
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    );
  }
};

export default ProductCatalogScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e293b',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
  },
  content: {
    flex: 1,
  },
  heroSection: {
    height: 180,
    marginBottom: 20,
  },
  heroGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: 'white',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  mainContent: {
    paddingBottom: 120,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginBottom: 8,
  },
  searchBlur: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchInputFocused: {
    borderColor: ModernDesignSystem.colors.primary[500],
    backgroundColor: 'white',
    shadowColor: ModernDesignSystem.colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    height: 20,
    fontSize: 16,
    color: '#1e293b',
    marginLeft: 8,
    marginRight: 8,
  },
  clearButton: {
    padding: 4,
  },
  searchLoadingIndicator: {
    marginLeft: 8,
  },
  categoriesContainer: {
    paddingVertical: 8,
    marginBottom: 8,
  },
  categoriesScrollContent: {
    paddingHorizontal: 20,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  firstCategoryChip: {
    marginLeft: 0,
  },
  lastCategoryChip: {
    marginRight: 20,
  },
  categoryChipActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    borderColor: ModernDesignSystem.colors.primary[500],
  },
  categoryIcon: {
    marginRight: 6,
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
    marginBottom: 16,
  },
  sortHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sortLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginLeft: 8,
  },
  filterToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
  },
  filterToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: ModernDesignSystem.colors.primary[600],
    marginLeft: 4,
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
  sortArrow: {
    marginLeft: 2,
  },
  filtersPanel: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filtersBlur: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  filtersContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 16,
    borderRadius: 16,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterSectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  resultsCategory: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  resultsCategoryHighlight: {
    color: ModernDesignSystem.colors.primary[600],
    fontWeight: '600',
  },
  clearSearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clearSearchLink: {
    fontSize: 14,
    fontWeight: '600',
    color: ModernDesignSystem.colors.primary[500],
  },
  productsList: {
    paddingBottom: 20,
  },
  productsRow: {
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: cardMargin,
  },
  productCard: {
    marginHorizontal: cardMargin / 2,
    marginBottom: cardMargin,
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
  productImageContainer: {
    width: '100%',
    height: 200,
    backgroundColor: '#f8fafc',
    position: 'relative',
  },
  productImageStyle: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
  },
  quickViewButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  wishlistButton: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productCategoryBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  productCategoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'white',
  },
  productInfo: {
    padding: 16,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
    lineHeight: 22,
  },
  productMeta: {
    marginBottom: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  productRating: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  ratingCount: {
    fontSize: 12,
    color: '#94a3b8',
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: ModernDesignSystem.colors.primary[600],
  },
  originalPrice: {
    fontSize: 14,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
    marginTop: 2,
  },
  addToCartButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: ModernDesignSystem.colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  addToCartButtonDisabled: {
    opacity: 0.7,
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
  clearFiltersButton: {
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
  clearFiltersText: {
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
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f59e0b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
    marginBottom: 24,
  },
  offlineBadgeText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 13,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    shadowColor: ModernDesignSystem.colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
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
});