import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, Animated, Alert } from 'react-native';
import { Product } from '../../services/apiTypes';
import api from '../../services/api';
import { normalizeProductsImages } from '../../utils/imageUtils';

interface UseProductCatalogReturn {
  products: Product[];
  categories: string[];
  selectedCategory: string;
  searchQuery: string;
  loading: boolean;
  refreshing: boolean;
  searchLoading: boolean;
  isSearchMode: boolean;
  searchResults: Product[];
  sortBy: 'name' | 'price' | 'rating';
  sortOrder: 'asc' | 'desc';
  searchFocused: boolean;
  error: string | null;
  isOfflineMode: boolean;
  activeTab: string;
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  searchAnim: Animated.Value;
  setSelectedCategory: (category: string) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sort: 'name' | 'price' | 'rating') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
  setSearchFocused: (focused: boolean) => void;
  setActiveTab: (tab: string) => void;
  performSearch: (query: string) => void;
  refreshProducts: () => void;
  onRefresh: () => void;
}

export const useProductCatalog = (): UseProductCatalogReturn => {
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
  const [error, setError] = useState<string | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [activeTab, setActiveTab] = useState('products');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);
  const appState = useRef(AppState.currentState);
  const refreshInterval = useRef<NodeJS.Timeout | null>(null);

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
    
    setSearchLoading(true);
    setIsSearchMode(true);
    
    try {
      const response = await api.get(`/products/search?q=${encodeURIComponent(query)}`);
      if (response.data.success) {
        const searchResultsData = Array.isArray(response.data.data) ? response.data.data : [];
        setSearchResults(normalizeProductsImages(searchResultsData) as Product[]);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const refreshProducts = () => loadProducts(true);
  const onRefresh = () => { setRefreshing(true); loadProducts(); };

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
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
    };
  }, [searchTimeout]);

  return {
    products,
    categories,
    selectedCategory,
    searchQuery,
    loading,
    refreshing,
    searchLoading,
    isSearchMode,
    searchResults,
    sortBy,
    sortOrder,
    searchFocused,
    error,
    isOfflineMode,
    activeTab,
    fadeAnim,
    slideAnim,
    searchAnim,
    setSelectedCategory,
    setSearchQuery,
    setSortBy,
    setSortOrder,
    setSearchFocused,
    setActiveTab,
    performSearch,
    refreshProducts,
    onRefresh,
  };
};
