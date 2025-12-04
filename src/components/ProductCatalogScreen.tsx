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
  Alert
} from 'react-native';
import { Product } from '../services/apiTypes';
import api from '../services/api';
import { cartApi } from '../services/apiEndpoints';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import DesignSystem from '../styles/DesignSystem';
import { normalizeProductsImages } from '../utils/imageUtils';

const { width: screenWidth } = Dimensions.get('window');

const calculateNumColumns = () => {
  if (screenWidth >= 768) return 3;
  if (screenWidth >= 600) return 2;
  return 2;
};

const cardMargin = screenWidth < 375 ? 8 : 12;
const cardPadding = screenWidth < 375 ? 12 : 16;
const numColumns = calculateNumColumns();
const availableWidth = screenWidth - (cardMargin * 2);
const cardWidth = Math.min(
  (availableWidth - (cardMargin * (numColumns - 1))) / numColumns,
  180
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

const ProductCatalogScreenInner: React.FC<ProductCatalogScreenProps> = ({ onProductSelect, onBack, navigation, onAddToCart, onCheckout, showCartIcon, onCartPress }) => {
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

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;

  const appState = useRef(AppState.currentState);
  const refreshInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { loadProducts(); }, []);
  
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
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: false }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: false }),
    ]).start();
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  const loadProducts = useCallback(async (silent: boolean = false) => {
    try {
      if (!silent) { setLoading(true); setError(null); }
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
      if (!error.response) { errorMessage = 'Cannot connect to server'; setIsOfflineMode(true); }
      else if (error.response.status === 404) errorMessage = 'Products endpoint not found';
      else if (error.response.status === 500) errorMessage = 'Server error';
      setError(errorMessage);
      setProducts([]);
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  const extractCategories = useCallback(() => {
    if (!Array.isArray(products)) { setCategories(['All']); return; }
    const uniqueCategories = Array.from(new Set(products.map(p =>
      typeof p.category === 'string' ? p.category :
      (typeof p.category === 'object' && p.category && 'name' in p.category) ? p.category.name :
      'General'
    ))).sort();
    setCategories(['All', ...uniqueCategories]);
  }, [products]);

  const performSearch = async (query: string) => {
    if (!query.trim()) { setIsSearchMode(false); setSearchResults([]); return; }
    try {
      setSearchLoading(true);
      setIsSearchMode(true);
      const response = await api.get(`/products/search?q=${encodeURIComponent(query.trim())}`);
      const searchData = Array.isArray(response.data.data) ? response.data.data : response.data.data?.data || [];
      setSearchResults(normalizeProductsImages(searchData) as Product[]);
    } catch { setSearchResults([]); } finally { setSearchLoading(false); }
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

  const filteredAndSortedProducts = () => {
    let filtered = isSearchMode ? searchResults : [...products];
    if (selectedCategory !== 'All') filtered = filtered.filter(p => p.category === selectedCategory || (typeof p.category === 'object' && p.category && 'name' in p.category && p.category.name === selectedCategory));
    filtered.sort((a, b) => {
      let comparison = sortBy === 'name' ? a.name.localeCompare(b.name) :
                       sortBy === 'price' ? (a.price - b.price) :
                       (a.rating || 0) - (b.rating || 0);
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return filtered;
  };

  const handleRefresh = () => { setRefreshing(true); loadProducts(); };
  
  const handleAddToCart = async (product: Product) => {
    try {
      setAddingToCart(product.id);
      console.log('Adding product to cart:', product.name);
      
      // Add to cart using the cart API
      await cartApi.addToCart(product.id, 1);
      
      console.log('Product added to cart, navigating to checkout');
      console.log('Navigate to checkout');
      
      // Show success message
      Alert.alert('Success', `${product.name} added to cart!`);
      
      // Call parent callback if provided
      if (onAddToCart) {
        onAddToCart(product.id);
      }
      
      // Navigate to checkout if callback provided
      if (onCheckout) {
        setTimeout(() => {
          onCheckout();
        }, 500);
      }
      
    } catch (error: any) {
      console.error('Failed to add to cart:', error);
      Alert.alert('Error', 'Failed to add product to cart. Please try again.');
    } finally {
      setAddingToCart(null);
    }
  };
  
  const toggleSort = (field: 'name' | 'price' | 'rating') => {
    if (sortBy === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortOrder('asc'); }
  };

  const renderHeader = () => (
    <Animated.View style={[styles.headerContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.headerTop}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}><Text style={styles.backIcon}>←</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Product Catalog</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={() => loadProducts()} activeOpacity={0.7}><Text style={styles.refreshIcon}>🔄</Text></TouchableOpacity>
      </View>
      <View style={styles.statsContainer}>
        <View style={styles.statItem}><Text style={styles.statNumber}>{products.length}</Text><Text style={styles.statLabel}>Products</Text></View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}><Text style={styles.statNumber}>{categories.length}</Text><Text style={styles.statLabel}>Categories</Text></View>
      </View>
    </Animated.View>
  );

  const renderSearchBar = () => (
    <Animated.View style={[styles.searchContainer, { transform: [{ scale: searchAnim }] }]}>
      <View style={[styles.searchInputContainer, searchFocused && styles.searchInputFocused]}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          value={searchQuery}
          onChangeText={handleSearchChange}
          onFocus={() => { setSearchFocused(true); Animated.spring(searchAnim, { toValue: 1.02, useNativeDriver: false }).start(); }}
          onBlur={() => { setSearchFocused(false); Animated.spring(searchAnim, { toValue: 1, useNativeDriver: false }).start(); }}
          placeholderTextColor={ModernDesignSystem.colors.neutral[500]}
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && <TouchableOpacity style={styles.clearButton} onPress={clearSearch}><Text style={styles.clearIcon}>✕</Text></TouchableOpacity>}
        {searchLoading && <ActivityIndicator size="small" color={DesignSystem.colors.primary} style={styles.searchLoadingIndicator} />}
      </View>
    </Animated.View>
  );

  const renderCategories = () => (
    <View style={styles.categoriesContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[styles.categoryChip, selectedCategory === category && styles.categoryChipActive]}
            onPress={() => setSelectedCategory(category)}
          >
            <Text style={[styles.categoryText, selectedCategory === category && styles.categoryTextActive]}>{category}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderSortOptions = () => (
    <View style={styles.sortContainer}>
      <Text style={styles.sortLabel}>Sort by:</Text>
      <View style={styles.sortButtons}>
        {(['name','price','rating'] as const).map((field) => (
          <TouchableOpacity key={field} style={[styles.sortButton, sortBy === field && styles.sortButtonActive]} onPress={() => toggleSort(field)}>
            <Text style={[styles.sortButtonText, sortBy === field && styles.sortButtonTextActive]}>
              {field.charAt(0).toUpperCase() + field.slice(1)}{sortBy===field && (sortOrder==='asc'?' ↑':' ↓')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderProduct = ({ item }: { item: Product }) => (
    <TouchableOpacity style={[styles.productCard, { width: cardWidth, marginHorizontal: numColumns>1?cardMargin/2:0, marginBottom: cardMargin }]} onPress={() => onProductSelect(item.id)} activeOpacity={0.9}>
      <View style={styles.productImageContainer}>
        {item.image ? <Image source={{ uri: item.image }} style={styles.productImageStyle} resizeMode="cover" /> : <Text style={styles.imagePlaceholder}>📦</Text>}
        <TouchableOpacity style={styles.quickViewButton} onPress={() => onProductSelect(item.id)}><Text style={styles.quickViewIcon}>👁️</Text></TouchableOpacity>
        <TouchableOpacity style={styles.wishlistButton}><Text style={styles.wishlistIcon}>❤️</Text></TouchableOpacity>
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
        <View style={styles.productMeta}>
          <View style={styles.categoryBadge}><Text style={styles.categoryText}>{typeof item.category === 'string' ? item.category : 
               (typeof item.category === 'object' && item.category && 'name' in item.category) ? item.category.name : 
               'General'}</Text></View>
          <View style={styles.ratingContainer}><Text style={styles.ratingIcon}>⭐</Text><Text style={styles.productRating}>{item.rating?.toFixed(1)||'4.0'}</Text></View>
        </View>
        <View style={styles.priceContainer}>
          <Text style={styles.productPrice}>₱{typeof item.price==='number'?item.price.toFixed(2):parseFloat(item.price||'0').toFixed(2)}</Text>
          <TouchableOpacity style={styles.addToCartButton} onPress={()=>console.log('Add to cart:', item.name)}><Text style={styles.addToCartIcon}>🛒</Text></TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateIcon}>🔍</Text>
      <Text style={styles.emptyStateTitle}>{isSearchMode ? 'No search results found' : 'No products found'}</Text>
      <Text style={styles.emptyStateText}>{isSearchMode ? `No products found for "${searchQuery}"` : 'Try adjusting search or filters'}</Text>
      <TouchableOpacity style={styles.clearFiltersButton} onPress={()=>{ clearSearch(); setSelectedCategory('All'); }}>
        <Text style={styles.clearFiltersText}>{isSearchMode?'Clear Search':'Clear Filters'}</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) return <View style={styles.container}><View style={styles.loadingContainer}><ActivityIndicator size="large" color="#800000" /><Text style={styles.loadingText}>Loading products...</Text></View></View>;

  if (error && products.length===0) return (
    <View style={styles.container}>
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Connection Error</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        {isOfflineMode && <View style={styles.offlineBadge}><Text style={styles.offlineBadgeText}>🔌 Offline Mode</Text></View>}
        <TouchableOpacity style={styles.retryButton} onPress={()=>loadProducts()}><Text style={styles.retryButtonText}>🔄 Retry Connection</Text></TouchableOpacity>
      </View>
    </View>
  );

  const filteredProducts = filteredAndSortedProducts();

  return (
    <View style={styles.container}>
      {renderHeader()}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#800000" colors={["#800000"]} />}>
        {renderSearchBar()}
        {renderCategories()}
        {renderSortOptions()}
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>{isSearchMode ? `${searchResults.length} result${searchResults.length!==1?'s':''} for "${searchQuery}"` : `${filteredProducts.length} product${filteredProducts.length!==1?'s':''} found`}</Text>
          {isSearchMode && <TouchableOpacity onPress={clearSearch}><Text style={styles.clearSearchLink}>Clear</Text></TouchableOpacity>}
        </View>
        {filteredProducts.length===0 ? renderEmptyState() : <FlatList data={filteredProducts} renderItem={renderProduct} keyExtractor={item=>item.id.toString()} scrollEnabled={false} numColumns={numColumns} contentContainerStyle={[styles.productsList, numColumns>1 && {paddingHorizontal: cardMargin}]} columnWrapperStyle={numColumns>1?styles.productsRow:undefined} />}
      </ScrollView>
    </View>
  );
};

const ProductCatalogScreen: React.FC<ProductCatalogScreenProps> = (props) => {
  try { return <ProductCatalogScreenInner {...props} />; }
  catch (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Screen Error</Text>
          <Text style={styles.errorMessage}>{error instanceof Error ? error.message : 'An unexpected error occurred'}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={()=>props.onBack()}><Text style={styles.retryButtonText}>Go Back</Text></TouchableOpacity>
        </View>
      </View>
    );
  }
};

export default ProductCatalogScreen;

const styles = StyleSheet.create({
  container: ModernStyles.container,
  headerContainer: ModernStyles.headerElevated,
  headerTop:{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal: ModernDesignSystem.spacing[20], paddingVertical: ModernDesignSystem.spacing[16] },
  backButton:{ width:44, height:44, borderRadius: ModernDesignSystem.borderRadius.xl, backgroundColor: ModernDesignSystem.colors.neutral[50], justifyContent:'center', alignItems:'center', ...ModernDesignSystem.shadows.sm },
  backIcon:{ fontSize:22, fontWeight:'bold', color: ModernDesignSystem.colors.primary[600] },
  headerTitle:{ fontSize: ModernDesignSystem.typography.fontSize['2xl'], color: ModernDesignSystem.colors.neutral[900], fontWeight:'800', letterSpacing:-0.5 },
  refreshButton:{ width:44, height:44, borderRadius: ModernDesignSystem.borderRadius.xl, backgroundColor: ModernDesignSystem.colors.primary[50], justifyContent:'center', alignItems:'center', ...ModernDesignSystem.shadows.sm },
  refreshIcon:{ fontSize:20, fontWeight:'bold' },
  statsContainer:{ flexDirection:'row', justifyContent:'center', alignItems:'center', paddingVertical:DesignSystem.spacing.md, backgroundColor:DesignSystem.colors.background },
  statItem:{ alignItems:'center', paddingHorizontal:DesignSystem.spacing.lg },
  statNumber:{ ...DesignSystem.typography.h2, color:DesignSystem.colors.primary, fontWeight:'800' },
  statLabel:{ ...DesignSystem.typography.caption, color:DesignSystem.colors.text.muted },
  statDivider:{ width:1, height:'60%', backgroundColor:DesignSystem.colors.border.light, marginHorizontal:8 },
  content:{ flex:1 },
  searchContainer:{ paddingHorizontal:16, paddingVertical:8, backgroundColor:'#fff', ...ModernDesignSystem.shadows.sm, marginVertical:8, borderRadius:12 },
  searchInputContainer:{ flexDirection:'row', alignItems:'center', backgroundColor:'#f8f9fa', borderRadius:12, paddingHorizontal:12, paddingVertical:6, borderWidth:1, borderColor:'#e9ecef' },
  searchInputFocused:{ borderColor:'#e74c3c', ...ModernDesignSystem.shadows.md },
  searchIcon:{ marginRight:6 },
  searchInput:{ flex:1, height:36, fontSize:16, color:ModernDesignSystem.colors.neutral[900] },
  clearButton:{ padding:4 },
  clearIcon:{ fontSize:16 },
  searchLoadingIndicator:{ marginLeft:6 },
  categoriesContainer:{ flexDirection:'row', paddingHorizontal:16, paddingVertical:6 },
  categoryChip:{ paddingHorizontal:16, paddingVertical:6, backgroundColor:'#f8f9fa', borderRadius:20, marginRight:8 },
  categoryChipActive:{ backgroundColor:'#e74c3c' },
  categoryText:{ fontSize:14, color:'#212529', fontWeight:'600' },
  categoryTextActive:{ color:'#fff' },
  sortContainer:{ flexDirection:'row', alignItems:'center', paddingHorizontal:16, marginBottom:12 },
  sortLabel:{ fontSize:14, color:'#495057', fontWeight:'600', marginRight:12 },
  sortButtons:{ flexDirection:'row' },
  sortButton:{ paddingHorizontal:12, paddingVertical:6, backgroundColor:'#f8f9fa', borderRadius:16, marginRight:8 },
  sortButtonActive:{ backgroundColor:'#e74c3c' },
  sortButtonText:{ fontSize:13, fontWeight:'600', color:'#495057' },
  sortButtonTextActive:{ color:'#fff' },
  resultsHeader:{ flexDirection:'row', justifyContent:'space-between', paddingHorizontal:16, marginBottom:8 },
  resultsCount:{ fontSize:14, fontWeight:'600', color:'#495057' },
  clearSearchLink:{ fontSize:14, fontWeight:'600', color:'#e74c3c' },
  productsList:{ paddingBottom:120 },
  productsRow:{ justifyContent:'space-between' },
  productCard: ModernStyles.card,
  productImageContainer:{ width:'100%', height:180, justifyContent:'center', alignItems:'center', backgroundColor:'#f0f0f0' },
  productImageStyle:{ width:'100%', height:'100%' },
  imagePlaceholder:{ fontSize:32 },
  quickViewButton:{ position:'absolute', top:8, right:8, width:36, height:36, borderRadius:18, backgroundColor:'rgba(255,255,255,0.9)', justifyContent:'center', alignItems:'center', ...ModernDesignSystem.shadows.sm },
  quickViewIcon:{ fontSize:16 },
  wishlistButton:{ position:'absolute', top:8, left:8, width:36, height:36, borderRadius:18, backgroundColor:'rgba(255,255,255,0.9)', justifyContent:'center', alignItems:'center', ...ModernDesignSystem.shadows.sm },
  wishlistIcon:{ fontSize:16 },
  productInfo:{ padding:12 },
  productName:{ fontSize:16, fontWeight:'700', color:'#212529', marginBottom:4 },
  productMeta:{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:6 },
  categoryBadge:{ backgroundColor:'#f8f9fa', paddingHorizontal:8, paddingVertical:2, borderRadius:8 },
  ratingContainer:{ flexDirection:'row', alignItems:'center' },
  ratingIcon:{ marginRight:4 },
  productRating:{ fontSize:12, color:'#495057', fontWeight:'600' },
  priceContainer:{ flexDirection:'row', justifyContent:'space-between', alignItems:'center' },
  productPrice:{ fontSize:16, fontWeight:'700', color:'#e74c3c' },
  addToCartButton:{ width:36, height:36, borderRadius:18, backgroundColor:'#e74c3c', justifyContent:'center', alignItems:'center' },
  addToCartIcon:{ color:'#fff' },
  emptyState:{ flex:1, justifyContent:'center', alignItems:'center', paddingVertical:40 },
  emptyStateIcon:{ fontSize:48, marginBottom:12 },
  emptyStateTitle:{ fontSize:18, fontWeight:'700', marginBottom:8 },
  emptyStateText:{ fontSize:14, color:'#6c757d', textAlign:'center', marginBottom:16 },
  clearFiltersButton:{ backgroundColor:'#e74c3c', paddingHorizontal:20, paddingVertical:10, borderRadius:12 },
  clearFiltersText:{ color:'#fff', fontWeight:'700', fontSize:16 },
  loadingContainer:{ flex:1, justifyContent:'center', alignItems:'center', marginTop:40 },
  loadingText:{ marginTop:8, fontSize:14, color:'#495057' },
  errorContainer:{ flex:1, justifyContent:'center', alignItems:'center', padding:16 },
  errorIcon:{ fontSize:48 },
  errorTitle:{ fontSize:20, fontWeight:'700', marginVertical:8 },
  errorMessage:{ fontSize:14, color:'#6c757d', textAlign:'center', marginBottom:12 },
  retryButton:{ backgroundColor:'#e74c3c', paddingHorizontal:20, paddingVertical:10, borderRadius:12 },
  retryButtonText:{ color:'#fff', fontWeight:'700', fontSize:16 },
  offlineBadge:{ marginVertical:6, paddingHorizontal:12, paddingVertical:4, backgroundColor:'#f39c12', borderRadius:8 },
  offlineBadgeText:{ color:'#fff', fontWeight:'700' },
});
