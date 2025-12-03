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
  AppState
} from 'react-native';
import { Product } from '../services/apiTypes';
import api from '../services/api';
import ModernDesignSystem from '../styles/ModernDesignSystem';
import DesignSystem from '../styles/DesignSystem';
import { normalizeProductsImages } from '../utils/imageUtils';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Responsive calculations - optimized for mobile
const calculateNumColumns = () => {
  if (screenWidth >= 768) return 3;  // Tablet landscape
  if (screenWidth >= 600) return 2;  // Large phone / tablet portrait
  if (screenWidth >= 375) return 2;  // Standard phone
  return 1; // Small phone
};

const cardMargin = screenWidth < 375 ? 8 : 12;
const cardPadding = screenWidth < 375 ? 12 : 16;
const numColumns = calculateNumColumns();
const availableWidth = screenWidth - (cardMargin * 2);
const cardWidth = Math.min(
  (availableWidth - (cardMargin * (numColumns - 1))) / numColumns,
  180 // Max card width for better appearance
);

interface ProductCatalogScreenProps {
  onProductSelect: (productId: number) => void;
  onBack: () => void;
}

const ProductCatalogScreenInner: React.FC<ProductCatalogScreenProps> = ({
  onProductSelect,
  onBack
}) => {
  console.log('🔄 ProductCatalogScreen: Initializing component...');
  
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
  
  console.log('🔄 ProductCatalogScreen: State initialized');
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;
  
  console.log('🔄 ProductCatalogScreen: Animation refs created');
  
  // Auto-refresh refs
  const appState = useRef(AppState.currentState);
  const refreshInterval = useRef<NodeJS.Timeout | null>(null);

  // Initial load
  useEffect(() => {
    loadProducts();
  }, []);
  
  // Auto-refresh when app comes to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        console.log('🔄 App has come to foreground - refreshing products');
        loadProducts(true); // Silent refresh
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);
  
  // Auto-refresh every 30 seconds when screen is active
  useEffect(() => {
    refreshInterval.current = setInterval(() => {
      console.log('🔄 Auto-refreshing products (30s interval)');
      loadProducts(true); // Silent refresh
    }, 30000); // 30 seconds

    return () => {
      if (refreshInterval.current) {
        clearInterval(refreshInterval.current);
      }
    };
  }, []);

  useEffect(() => {
    extractCategories();
  }, [products]);

  useEffect(() => {
    // Entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: false,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: false,
      }),
    ]).start();
  }, []);

  // Cleanup search timeout on unmount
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
      console.log('🔄 ProductCatalogScreen: Loading products...', silent ? '(silent refresh)' : '');
      
      const response = await api.get('/products');
      console.log('📦 ProductCatalogScreen API Response:', response.data);
      console.log('📦 Response status:', response.status);
      console.log('📦 Response data type:', typeof response.data);
      console.log('📦 Response data keys:', Object.keys(response.data || {}));
      
      if (response.data.success) {
        // Handle both paginated and non-paginated responses
        const productsData = response.data.data;
        console.log('📋 ProductCatalogScreen products data structure:', productsData);
        console.log('📋 Products data type:', typeof productsData);
        console.log('📋 Is array?', Array.isArray(productsData));
        
        if (Array.isArray(productsData)) {
          // Direct array response - normalize image URLs
          const normalizedProducts = normalizeProductsImages(productsData) as Product[];
          setProducts(normalizedProducts);
          setIsOfflineMode(false);
          console.log(`✅ ProductCatalogScreen: Set ${normalizedProducts.length} products (direct array)`);
          console.log('✅ First product:', normalizedProducts[0]);
        } else if (productsData && productsData.data && Array.isArray(productsData.data)) {
          // Paginated response - extract and normalize the actual products array
          const normalizedProducts = normalizeProductsImages(productsData.data) as Product[];
          setProducts(normalizedProducts);
          setIsOfflineMode(false);
          console.log(`✅ ProductCatalogScreen: Set ${normalizedProducts.length} products from paginated response`);
          console.log('✅ First product:', normalizedProducts[0]);
        } else {
          console.warn('⚠️ ProductCatalogScreen: Unexpected response structure:', productsData);
          console.warn('⚠️ Setting empty products array');
          setProducts([]);
          setError('Unexpected data format from server');
        }
      } else {
        console.warn('⚠️ ProductCatalogScreen: API response indicates failure:', response.data);
        console.warn('⚠️ response.data.success is:', response.data.success);
        setProducts([]);
        setError(response.data.message || 'Failed to load products');
      }
    } catch (error: any) {
      console.error('❌ ProductCatalogScreen: Failed to load products:', error.message);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      
      // Determine error type and set appropriate message
      let errorMessage = 'Unable to load products';
      
      if (!error.response) {
        // Network error - no response from server
        errorMessage = 'Cannot connect to server. Please check your internet connection or ensure the backend server is running.';
        setIsOfflineMode(true);
        console.log('🔌 Network error detected - entering offline mode');
      } else if (error.response.status === 404) {
        errorMessage = 'Products endpoint not found. Please check the API configuration.';
      } else if (error.response.status === 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (error.response.status === 403) {
        errorMessage = 'Access denied. Please check your permissions.';
      } else {
        errorMessage = error.response?.data?.message || error.message || 'An error occurred while loading products';
      }
      
      setError(errorMessage);
      setProducts([]);
    } finally {
      console.log('🏁 ProductCatalogScreen: Load complete, loading=false');
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const extractCategories = useCallback(() => {
    if (!Array.isArray(products)) {
      setCategories(['All']);
      return;
    }
    
    const uniqueCategories = Array.from(
      new Set(products.map(p => 
        typeof p.category === 'string' ? p.category : 
        p.category && typeof p.category === 'object' && p.category.name ? p.category.name : 
        'General'
      ))
    ).sort();
    setCategories(['All', ...uniqueCategories]);
  }, [products]);

  // (Removed duplicate effects to prevent double fetching and repeated animations)

  // Full-stack search functionality
  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setIsSearchMode(false);
      setSearchResults([]);
      return;
    }

    try {
      setSearchLoading(true);
      setIsSearchMode(true);
      console.log('🔍 Searching for:', query);
      
      const response = await api.get(`/products/search?q=${encodeURIComponent(query.trim())}`);
      console.log('📋 Search results:', response.data);
      
      if (response.data.success) {
        const searchData = response.data.data;
        let results: Product[] = [];
        
        if (Array.isArray(searchData)) {
          results = searchData;
        } else if (searchData && searchData.data && Array.isArray(searchData.data)) {
          results = searchData.data;
        }
        
        // Normalize image URLs in search results
        const normalizedResults = normalizeProductsImages(results) as Product[];
        setSearchResults(normalizedResults);
        console.log(`✅ Found ${normalizedResults.length} search results`);
      } else {
        setSearchResults([]);
      }
    } catch (error: any) {
      console.error('❌ Search failed:', error.message);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  // Debounced search
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);

    // Clear existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // Set new timeout for debounced search
    const timeout = setTimeout(() => {
      performSearch(query);
    }, 300); // 300ms debounce

    setSearchTimeout(timeout);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setIsSearchMode(false);
    setSearchResults([]);
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
  };

  const filteredAndSortedProducts = () => {
    // If in search mode, return search results
    if (isSearchMode) {
      return searchResults;
    }

    let filtered = Array.isArray(products) ? [...products] : [];

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(p => 
        (typeof p.category === 'string' && p.category === selectedCategory) ||
        (p.category && typeof p.category === 'object' && p.category.name === selectedCategory)
      );
    }

    // Sort products
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'rating':
          comparison = (a.rating || 0) - (b.rating || 0);
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadProducts();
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
    <Animated.View 
      style={[
        styles.headerContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={styles.headerTop}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={onBack}
          activeOpacity={0.7}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Product Catalog</Text>
        <TouchableOpacity 
          style={styles.refreshButton} 
          onPress={() => loadProducts()}
          activeOpacity={0.7}
        >
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{products.length}</Text>
          <Text style={styles.statLabel}>Products</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{categories.length}</Text>
          <Text style={styles.statLabel}>Categories</Text>
        </View>
      </View>
    </Animated.View>
  );

  const renderSearchBar = () => (
    <Animated.View style={[
      styles.searchContainer,
      {
        transform: [{ scale: searchAnim }]
      }
    ]}>
      <View style={[
        styles.searchInputContainer,
        searchFocused && styles.searchInputFocused
      ]}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products by name..."
          value={searchQuery}
          onChangeText={handleSearchChange}
          onFocus={() => {
            setSearchFocused(true);
            Animated.spring(searchAnim, {
              toValue: 1.02,
              useNativeDriver: false,
            }).start();
          }}
          onBlur={() => {
            setSearchFocused(false);
            Animated.spring(searchAnim, {
              toValue: 1,
              useNativeDriver: false,
            }).start();
          }}
          placeholderTextColor={ModernDesignSystem.colors.neutral[500]}
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={clearSearch}
          >
            <Text style={styles.clearIcon}>✕</Text>
          </TouchableOpacity>
        )}
        {searchLoading && (
          <ActivityIndicator 
            size="small" 
            color={DesignSystem.colors.primary} 
            style={styles.searchLoadingIndicator} 
          />
        )}
      </View>
    </Animated.View>
  );

  const renderCategories = () => (
    <View style={styles.categoriesContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              selectedCategory === category && styles.categoryChipActive
            ]}
            onPress={() => setSelectedCategory(category)}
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
    </View>
  );

  const renderSortOptions = () => (
    <View style={styles.sortContainer}>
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
          >
            <Text style={[
              styles.sortButtonText,
              sortBy === field && styles.sortButtonTextActive
            ]}>
              {field.charAt(0).toUpperCase() + field.slice(1)}
              {sortBy === field && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderProduct = ({ item }: { item: Product }) => (
    <TouchableOpacity 
      style={[
        styles.productCard, 
        { 
          width: cardWidth,
          marginHorizontal: numColumns > 1 ? cardMargin / 2 : 0,
          marginBottom: cardMargin
        }
      ]}
      onPress={() => onProductSelect(item.id)}
      activeOpacity={0.9}
    >
      {/* Product Image */}
      <View style={styles.productImageContainer}>
        <View style={styles.productImage}>
          {item.image ? (
            <Image 
              source={{ uri: item.image }} 
              style={styles.productImageStyle}
              resizeMode="cover"
              onError={() => {
                console.log('Image failed to load:', item.image);
              }}
            />
          ) : (
            <Text style={styles.imagePlaceholder}>📦</Text>
          )}
        </View>
        
        {/* Quick View Button */}
        <TouchableOpacity 
          style={styles.quickViewButton}
          onPress={() => onProductSelect(item.id)}
        >
          <Text style={styles.quickViewIcon}>👁️</Text>
        </TouchableOpacity>
        
        {/* Wishlist Button */}
        <TouchableOpacity 
          style={styles.wishlistButton}
          onPress={() => {
            // TODO: Add wishlist functionality
          }}
        >
          <Text style={styles.wishlistIcon}>❤️</Text>
        </TouchableOpacity>
      </View>
      
      {/* Product Info */}
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        
        <View style={styles.productMeta}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>
              {typeof item.category === 'string' ? item.category : 
               item.category && typeof item.category === 'object' && item.category.name ? item.category.name : 
               'General'}
            </Text>
          </View>
          
          <View style={styles.ratingContainer}>
            <Text style={styles.ratingIcon}>⭐</Text>
            <Text style={styles.productRating}>
              {typeof item.rating === 'number' ? item.rating.toFixed(1) : '4.0'}
            </Text>
          </View>
        </View>
        
        <View style={styles.priceContainer}>
          <Text style={styles.productPrice}>
            ₱{typeof item.price === 'number' ? item.price.toFixed(2) : typeof item.price === 'string' ? parseFloat(item.price).toFixed(2) : '0.00'}
          </Text>
          <TouchableOpacity 
            style={styles.addToCartButton}
            onPress={() => {
              // TODO: Add to cart functionality
              console.log('Add to cart:', item.name);
            }}
          >
            <Text style={styles.addToCartIcon}>🛒</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateIcon}>🔍</Text>
      <Text style={styles.emptyStateTitle}>
        {isSearchMode ? 'No search results found' : 'No products found'}
      </Text>
      <Text style={styles.emptyStateText}>
        {isSearchMode 
          ? `No products found for "${searchQuery}". Try different keywords.`
          : 'Try adjusting your search or filters'
        }
      </Text>
      <TouchableOpacity 
        style={styles.clearFiltersButton}
        onPress={() => {
          clearSearch();
          setSelectedCategory('All');
        }}
      >
        <Text style={styles.clearFiltersText}>
          {isSearchMode ? 'Clear Search' : 'Clear Filters'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        {renderHeader()}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#800000" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      </View>
    );
  }

  // Error state with retry option
  if (error && products.length === 0) {
    return (
      <View style={styles.container}>
        {renderHeader()}
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Connection Error</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          {isOfflineMode && (
            <View style={styles.offlineBadge}>
              <Text style={styles.offlineBadgeText}>🔌 Offline Mode</Text>
            </View>
          )}
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => loadProducts()}
          >
            <Text style={styles.retryButtonText}>🔄 Retry Connection</Text>
          </TouchableOpacity>
          <Text style={styles.errorHint}>
            Make sure your backend server is running and reachable from this device.
          </Text>
        </View>
      </View>
    );
  }

  const filteredProducts = filteredAndSortedProducts();

  return (
    <View style={styles.container}>
      {renderHeader()}
      
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#800000"
            colors={["#800000"]}
          />
        }
      >
        {renderSearchBar()}
        {renderCategories()}
        {renderSortOptions()}
        
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {isSearchMode 
              ? `${searchResults.length} result${searchResults.length !== 1 ? 's' : ''} for "${searchQuery}"`
              : `${filteredProducts.length} product${filteredProducts.length !== 1 ? 's' : ''} found`
            }
          </Text>
          {isSearchMode && (
            <TouchableOpacity onPress={clearSearch}>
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
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            numColumns={numColumns}
            contentContainerStyle={[
              styles.productsList,
              numColumns > 1 && { paddingHorizontal: cardMargin }
            ]}
            columnWrapperStyle={numColumns > 1 ? styles.productsRow : undefined}
          />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  // Enhanced Header Styles
  headerContainer: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    ...ModernDesignSystem.shadows.lg,
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[100],
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[16],
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.sm,
  },
  backIcon: {
    fontSize: 22,
    fontWeight: 'bold',
    color: ModernDesignSystem.colors.primary[600],
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    backgroundColor: ModernDesignSystem.colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.sm,
  },
  refreshIcon: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: DesignSystem.spacing.md,
    backgroundColor: DesignSystem.colors.background,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: DesignSystem.spacing.lg,
  },
  statNumber: {
    ...DesignSystem.typography.h2,
    color: DesignSystem.colors.primary,
    fontWeight: '800',
  },
  statLabel: {
    ...DesignSystem.typography.caption,
    color: DesignSystem.colors.text.muted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: DesignSystem.colors.border.light,
  },

  // Enhanced Search Styles
  searchContainer: {
    paddingHorizontal: DesignSystem.spacing.lg,
    paddingVertical: DesignSystem.spacing.md,
    backgroundColor: DesignSystem.colors.surface,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DesignSystem.colors.background,
    borderRadius: DesignSystem.borderRadius.xl,
    paddingHorizontal: DesignSystem.spacing.md,
    paddingVertical: DesignSystem.spacing.sm,
    borderWidth: 2,
    borderColor: DesignSystem.colors.border.light,
  },
  searchInputFocused: {
    borderColor: DesignSystem.colors.primary,
    ...DesignSystem.shadows.md,
  },
  searchInput: {
    flex: 1,
    ...DesignSystem.typography.body,
    color: DesignSystem.colors.text.primary,
    paddingVertical: DesignSystem.spacing.sm,
    paddingHorizontal: DesignSystem.spacing.sm,
  },
  searchIcon: {
    fontSize: 18,
    color: DesignSystem.colors.text.muted,
    marginRight: DesignSystem.spacing.sm,
  },
  clearButton: {
    padding: DesignSystem.spacing.xs,
    marginLeft: DesignSystem.spacing.xs,
  },
  clearIcon: {
    fontSize: 16,
    color: DesignSystem.colors.text.muted,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
  },
  content: {
    flex: 1,
  },
  searchButton: {
    width: 48,
    height: 48,
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoriesContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  categoryTextActive: {
    color: 'white',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'white',
    marginBottom: 16,
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
    marginRight: 12,
  },
  sortButtons: {
    flexDirection: 'row',
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    marginRight: 8,
  },
  sortButtonActive: {
    backgroundColor: '#e74c3c',
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6c757d',
  },
  sortButtonTextActive: {
    color: 'white',
  },
  resultsHeader: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  resultsCount: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
  productsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  productsRow: {
    justifyContent: 'space-between',
  },
  productCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    ...Platform.select({
      web: {
        boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.1)',
        transition: 'all 0.2s ease',
        ':hover': {
          boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
          transform: 'translateY(-2px)',
        },
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      },
    }),
  },
  productImage: {
    width: '100%',
    height: numColumns > 1 ? 150 : 200,
    backgroundColor: DesignSystem.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: DesignSystem.borderRadius.lg,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  productImageStyle: {
    width: '100%',
    height: '100%',
    borderRadius: DesignSystem.borderRadius.lg,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  productImageContainer: {
    position: 'relative',
  },
  imagePlaceholder: {
    fontSize: 40,
    opacity: 0.6,
  },
  categoryBadge: {
    backgroundColor: DesignSystem.colors.background,
    paddingHorizontal: DesignSystem.spacing.sm,
    paddingVertical: DesignSystem.spacing.xs,
    borderRadius: DesignSystem.borderRadius.sm,
  },
  categoryText: {
    ...DesignSystem.typography.caption,
    color: DesignSystem.colors.text.muted,
    fontWeight: '600',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingIcon: {
    fontSize: 12,
    marginRight: 2,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addToCartButton: {
    width: 36,
    height: 36,
    backgroundColor: DesignSystem.colors.primary,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    ...DesignSystem.shadows.sm,
  },
  addToCartIcon: {
    fontSize: 16,
    color: DesignSystem.colors.text.light,
  },
  wishlistButton: {
    position: 'absolute',
    top: DesignSystem.spacing.sm,
    left: DesignSystem.spacing.sm,
    width: 36,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    ...DesignSystem.shadows.sm,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(10px)',
      },
    }),
  },
  wishlistIcon: {
    fontSize: 16,
  },
  productInfo: {
    padding: DesignSystem.spacing.md,
  },
  productName: {
    ...DesignSystem.typography.h4,
    color: DesignSystem.colors.text.primary,
    fontWeight: '700',
    marginBottom: DesignSystem.spacing.sm,
    lineHeight: 20,
  },
  productMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DesignSystem.spacing.md,
  },
  productCategory: {
    ...DesignSystem.typography.caption,
    color: DesignSystem.colors.text.muted,
    backgroundColor: DesignSystem.colors.background,
    paddingHorizontal: DesignSystem.spacing.sm,
    paddingVertical: DesignSystem.spacing.xs,
    borderRadius: DesignSystem.borderRadius.sm,
  },
  productRating: {
    ...DesignSystem.typography.caption,
    color: DesignSystem.colors.warning,
    fontWeight: '600',
  },
  productPrice: {
    ...DesignSystem.typography.h3,
    color: DesignSystem.colors.primary,
    fontWeight: '800',
    marginTop: DesignSystem.spacing.sm,
  },
  quickViewButton: {
    position: 'absolute',
    top: DesignSystem.spacing.sm,
    right: DesignSystem.spacing.sm,
    width: 36,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    ...DesignSystem.shadows.sm,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(10px)',
      },
    }),
  },
  quickViewIcon: {
    fontSize: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: DesignSystem.spacing.xxl,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: DesignSystem.spacing.lg,
  },
  emptyStateTitle: {
    ...DesignSystem.typography.h3,
    color: DesignSystem.colors.text.primary,
    fontWeight: '700',
    marginBottom: DesignSystem.spacing.sm,
  },
  emptyStateText: {
    ...DesignSystem.typography.body,
    color: DesignSystem.colors.text.muted,
    textAlign: 'center',
    marginBottom: DesignSystem.spacing.lg,
  },
  clearFiltersButton: {
    backgroundColor: DesignSystem.colors.primary,
    paddingHorizontal: DesignSystem.spacing.lg,
    paddingVertical: DesignSystem.spacing.md,
    borderRadius: DesignSystem.borderRadius.md,
    ...DesignSystem.shadows.sm,
  },
  clearFiltersText: {
    ...DesignSystem.typography.body,
    color: DesignSystem.colors.text.light,
    fontWeight: '600',
  },
  searchLoadingIndicator: {
    marginLeft: DesignSystem.spacing.sm,
  },
  clearSearchLink: {
    ...DesignSystem.typography.body,
    color: DesignSystem.colors.primary,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: DesignSystem.spacing.xl,
    paddingVertical: DesignSystem.spacing.xxl,
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: DesignSystem.spacing.lg,
  },
  errorTitle: {
    ...DesignSystem.typography.h2,
    color: DesignSystem.colors.error,
    fontWeight: '700',
    marginBottom: DesignSystem.spacing.md,
    textAlign: 'center',
  },
  errorMessage: {
    ...DesignSystem.typography.body,
    color: DesignSystem.colors.text.secondary,
    textAlign: 'center',
    marginBottom: DesignSystem.spacing.lg,
    lineHeight: 22,
  },
  errorHint: {
    ...DesignSystem.typography.caption,
    color: DesignSystem.colors.text.muted,
    textAlign: 'center',
    marginTop: DesignSystem.spacing.md,
    fontStyle: 'italic',
  },
  retryButton: {
    backgroundColor: DesignSystem.colors.primary,
    paddingHorizontal: DesignSystem.spacing.xl,
    paddingVertical: DesignSystem.spacing.md,
    borderRadius: DesignSystem.borderRadius.lg,
    ...DesignSystem.shadows.md,
    marginTop: DesignSystem.spacing.lg,
  },
  retryButtonText: {
    ...DesignSystem.typography.body,
    color: DesignSystem.colors.text.light,
    fontWeight: '700',
    fontSize: 16,
  },
  offlineBadge: {
    backgroundColor: DesignSystem.colors.warning,
    paddingHorizontal: DesignSystem.spacing.md,
    paddingVertical: DesignSystem.spacing.sm,
    borderRadius: DesignSystem.borderRadius.md,
    marginTop: DesignSystem.spacing.md,
  },
  offlineBadgeText: {
    ...DesignSystem.typography.caption,
    color: 'white',
    fontWeight: '600',
  },
});

// Error boundary wrapper for ProductCatalogScreen
const ProductCatalogScreen: React.FC<ProductCatalogScreenProps> = (props) => {
  try {
    return <ProductCatalogScreenInner {...props} />;
  } catch (error) {
    console.error('❌ ProductCatalogScreen crashed:', error);
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Screen Error</Text>
          <Text style={styles.errorMessage}>
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => props.onBack()}
          >
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
};

export default ProductCatalogScreen;
