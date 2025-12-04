import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Modal,
  Dimensions,
  Alert
} from 'react-native';
import { Product } from '../services/apiTypes';
import { productsApi } from '../services/apiEndpoints';

interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: number;
}

interface SearchFilter {
  category: string;
  priceRange: {
    min: number;
    max: number;
  };
  rating: number;
  sortBy: 'name' | 'price' | 'rating' | 'newest';
  sortOrder: 'asc' | 'desc';
}

interface EnhancedSearchScreenProps {
  onBack: () => void;
  onProductSelect: (productId: number) => void;
}

const { width: screenWidth } = Dimensions.get('window');

const CATEGORIES = [
  'All',
  'Clothing',
  'Accessories',
  'Home Decor',
  'Crafts',
  'Textiles',
  'Food',
  'Others'
];

const PRICE_RANGES = [
  { label: 'All Prices', min: 0, max: 10000 },
  { label: 'Under ₱500', min: 0, max: 500 },
  { label: '₱500 - ₱1,000', min: 500, max: 1000 },
  { label: '₱1,000 - ₱2,000', min: 1000, max: 2000 },
  { label: '₱2,000 - ₱5,000', min: 2000, max: 5000 },
  { label: 'Over ₱5,000', min: 5000, max: 10000 }
];

const EnhancedSearchScreen: React.FC<EnhancedSearchScreenProps> = ({
  onBack,
  onProductSelect
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchHistoryVisible, setSearchHistoryVisible] = useState(true);
  
  const [filters, setFilters] = useState<SearchFilter>({
    category: 'All',
    priceRange: { min: 0, max: 10000 },
    rating: 0,
    sortBy: 'name',
    sortOrder: 'asc'
  });

  const [tempFilters, setTempFilters] = useState<SearchFilter>(filters);

  useEffect(() => {
    loadSearchHistory();
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      const debounceTimer = setTimeout(() => {
        fetchSuggestions(searchQuery);
        setShowSuggestions(true);
        setSearchHistoryVisible(false);
      }, 300);
      
      return () => clearTimeout(debounceTimer);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
      setSearchHistoryVisible(true);
    }
  }, [searchQuery]);

  const loadSearchHistory = async () => {
    try {
      // In a real app, you'd load this from storage
      const mockHistory: SearchHistoryItem[] = [
        { id: '1', query: 'yakan weave', timestamp: Date.now() - 86400000 },
        { id: '2', query: 'philippine crafts', timestamp: Date.now() - 172800000 },
        { id: '3', query: 'traditional clothing', timestamp: Date.now() - 259200000 }
      ];
      setSearchHistory(mockHistory);
    } catch (error) {
      console.error('Failed to load search history:', error);
    }
  };

  const fetchSuggestions = async (query: string) => {
    try {
      // In a real app, you'd fetch this from API
      const mockSuggestions = [
        'yakan weave bag',
        'yakan weave clothing',
        'yakan traditional patterns',
        'yakan accessories',
        'philippine yakan crafts'
      ].filter(suggestion => 
        suggestion.toLowerCase().includes(query.toLowerCase())
      );
      setSuggestions(mockSuggestions.slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
    }
  };

  const performSearch = useCallback(async (query: string = searchQuery) => {
    if (!query.trim()) return;

    try {
      setLoading(true);
      const response = await productsApi.getProducts();
      
      if (response.data.success) {
        let filtered = response.data.data;

        // Apply text search
        filtered = filtered.filter((product: Product) =>
          product.name.toLowerCase().includes(query.toLowerCase()) ||
          (product.description && product.description.toLowerCase().includes(query.toLowerCase())) ||
          (typeof product.category === 'string' && product.category.toLowerCase().includes(query.toLowerCase()))
        );

        // Apply filters
        if (filters.category !== 'All') {
          filtered = filtered.filter((product: Product) =>
            (typeof product.category === 'string' && product.category === filters.category) ||
            (product.category && typeof product.category === 'object' && product.category.name === filters.category)
          );
        }

        filtered = filtered.filter((product: Product) =>
          product.price >= filters.priceRange.min && product.price <= filters.priceRange.max
        );

        if (filters.rating > 0) {
          filtered = filtered.filter((product: Product) =>
            (product.rating || 0) >= filters.rating
          );
        }

        // Apply sorting
        filtered.sort((a: Product, b: Product) => {
          let comparison = 0;
          
          switch (filters.sortBy) {
            case 'name':
              comparison = a.name.localeCompare(b.name);
              break;
            case 'price':
              comparison = a.price - b.price;
              break;
            case 'rating':
              comparison = (a.rating || 0) - (b.rating || 0);
              break;
            case 'newest':
              comparison = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
              break;
          }
          
          return filters.sortOrder === 'asc' ? comparison : -comparison;
        });

        setSearchResults(filtered);
        addToSearchHistory(query);
        setShowSuggestions(false);
        setSearchHistoryVisible(false);
      }
    } catch (error: any) {
      console.error('Search failed:', error.message);
      Alert.alert('Error', 'Failed to perform search');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filters]);

  const addToSearchHistory = (query: string) => {
    const newItem: SearchHistoryItem = {
      id: Date.now().toString(),
      query,
      timestamp: Date.now()
    };

    setSearchHistory(prev => {
      const filtered = prev.filter(item => item.query !== query);
      return [newItem, ...filtered].slice(0, 10);
    });
  };

  const removeFromHistory = (id: string) => {
    setSearchHistory(prev => prev.filter(item => item.id !== id));
  };

  const clearHistory = () => {
    Alert.alert(
      'Clear History',
      'Are you sure you want to clear all search history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => setSearchHistory([])
        }
      ]
    );
  };

  const applyFilters = () => {
    setFilters(tempFilters);
    setShowFilters(false);
    if (searchQuery.trim()) {
      performSearch();
    }
  };

  const resetFilters = () => {
    const defaultFilters: SearchFilter = {
      category: 'All',
      priceRange: { min: 0, max: 10000 },
      rating: 0,
      sortBy: 'name',
      sortOrder: 'asc'
    };
    setTempFilters(defaultFilters);
    setFilters(defaultFilters);
  };

  const renderSearchBar = () => (
    <View style={styles.searchBar}>
      <View style={styles.searchInputContainer}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => performSearch()}
          autoFocus
          returnKeyType="search"
        />
        {searchQuery.trim() && (
          <TouchableOpacity
            onPress={() => {
              setSearchQuery('');
              setSearchResults([]);
              setSearchHistoryVisible(true);
            }}
            style={styles.clearButton}
          >
            <Text style={styles.clearButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <TouchableOpacity
        onPress={() => setShowFilters(true)}
        style={styles.filterButton}
      >
        <Text style={styles.filterButtonText}>🔍 Filters</Text>
      </TouchableOpacity>
    </View>
  );

  const renderSuggestions = () => (
    showSuggestions && suggestions.length > 0 && (
      <View style={styles.suggestionsContainer}>
        {suggestions.map((suggestion, index) => (
          <TouchableOpacity
            key={index}
            style={styles.suggestionItem}
            onPress={() => {
              setSearchQuery(suggestion);
              performSearch(suggestion);
            }}
          >
            <Text style={styles.suggestionText}>🔍 {suggestion}</Text>
          </TouchableOpacity>
        ))}
      </View>
    )
  );

  const renderSearchHistory = () => (
    searchHistoryVisible && searchHistory.length > 0 && (
      <View style={styles.historyContainer}>
        <View style={styles.historyHeader}>
          <Text style={styles.historyTitle}>Recent Searches</Text>
          <TouchableOpacity onPress={clearHistory}>
            <Text style={styles.clearHistoryText}>Clear</Text>
          </TouchableOpacity>
        </View>
        {searchHistory.map((item) => (
          <View key={item.id} style={styles.historyItem}>
            <TouchableOpacity
              style={styles.historyItemContent}
              onPress={() => {
                setSearchQuery(item.query);
                performSearch(item.query);
              }}
            >
              <Text style={styles.historyIcon}>🕐</Text>
              <Text style={styles.historyText}>{item.query}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => removeFromHistory(item.id)}
              style={styles.removeHistoryButton}
            >
              <Text style={styles.removeHistoryText}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    )
  );

  const renderProductItem = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productItem}
      onPress={() => onProductSelect(item.id)}
    >
      <View style={styles.productImage}>
        <Text style={styles.productImagePlaceholder}>📦</Text>
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.productCategory}>
          {typeof item.category === 'string' ? item.category : 
           item.category && typeof item.category === 'object' && item.category.name ? item.category.name : 
           'General'}
        </Text>
        <Text style={styles.productPrice}>
          ₱{typeof item.price === 'number' ? item.price.toFixed(2) : '0.00'}
        </Text>
        {item.rating && (
          <Text style={styles.productRating}>
            ⭐ {item.rating.toFixed(1)}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderFiltersModal = () => (
    <Modal
      visible={showFilters}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowFilters(false)}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Filters</Text>
          <TouchableOpacity onPress={resetFilters}>
            <Text style={styles.modalResetText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Category Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Category</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryChip,
                    tempFilters.category === category && styles.categoryChipActive
                  ]}
                  onPress={() => setTempFilters({ ...tempFilters, category })}
                >
                  <Text style={[
                    styles.categoryChipText,
                    tempFilters.category === category && styles.categoryChipTextActive
                  ]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Price Range Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Price Range</Text>
            {PRICE_RANGES.map((range) => (
              <TouchableOpacity
                key={range.label}
                style={[
                  styles.priceRangeItem,
                  tempFilters.priceRange.min === range.min && tempFilters.priceRange.max === range.max && styles.priceRangeItemActive
                ]}
                onPress={() => setTempFilters({ ...tempFilters, priceRange: { min: range.min, max: range.max } })}
              >
                <Text style={[
                  styles.priceRangeText,
                  tempFilters.priceRange.min === range.min && tempFilters.priceRange.max === range.max && styles.priceRangeTextActive
                ]}>
                  {range.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Rating Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Minimum Rating</Text>
            <View style={styles.ratingOptions}>
              {[0, 3, 4, 4.5].map((rating) => (
                <TouchableOpacity
                  key={rating}
                  style={[
                    styles.ratingOption,
                    tempFilters.rating === rating && styles.ratingOptionActive
                  ]}
                  onPress={() => setTempFilters({ ...tempFilters, rating })}
                >
                  <Text style={[
                    styles.ratingOptionText,
                    tempFilters.rating === rating && styles.ratingOptionTextActive
                  ]}>
                    {rating === 0 ? 'All Ratings' : `⭐ ${rating}+`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Sort Options */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Sort By</Text>
            <View style={styles.sortOptions}>
              {[
                { key: 'name', label: 'Name' },
                { key: 'price', label: 'Price' },
                { key: 'rating', label: 'Rating' },
                { key: 'newest', label: 'Newest' }
              ].map((sort) => (
                <TouchableOpacity
                  key={sort.key}
                  style={[
                    styles.sortOption,
                    tempFilters.sortBy === sort.key && styles.sortOptionActive
                  ]}
                  onPress={() => setTempFilters({ ...tempFilters, sortBy: sort.key as any })}
                >
                  <Text style={[
                    styles.sortOptionText,
                    tempFilters.sortBy === sort.key && styles.sortOptionTextActive
                  ]}>
                    {sort.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        <TouchableOpacity style={styles.applyButton} onPress={applyFilters}>
          <Text style={styles.applyButtonText}>Apply Filters</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {renderSearchBar()}
      
      <ScrollView style={styles.content}>
        {renderSuggestions()}
        {renderSearchHistory()}
        
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#e74c3c" />
            <Text style={styles.loadingText}>Searching...</Text>
          </View>
        )}

        {!loading && searchResults.length > 0 && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsCount}>
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found
            </Text>
            <FlatList
              data={searchResults}
              renderItem={renderProductItem}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
            />
          </View>
        )}

        {!loading && searchQuery.trim() && searchResults.length === 0 && (
          <View style={styles.noResultsContainer}>
            <Text style={styles.noResultsIcon}>🔍</Text>
            <Text style={styles.noResultsTitle}>No results found</Text>
            <Text style={styles.noResultsText}>
              Try adjusting your search or filters
            </Text>
          </View>
        )}
      </ScrollView>

      {renderFiltersModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginRight: 12,
  },
  backButton: {
    padding: 4,
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
  },
  searchInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
  },
  clearButton: {
    padding: 4,
  },
  clearButtonText: {
    fontSize: 16,
    color: '#6c757d',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#e74c3c',
    borderRadius: 12,
  },
  filterButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  suggestionsContainer: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  suggestionItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f4',
  },
  suggestionText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  historyContainer: {
    backgroundColor: 'white',
    marginTop: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
  },
  clearHistoryText: {
    fontSize: 14,
    color: '#e74c3c',
    fontWeight: '600',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f4',
  },
  historyItemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyIcon: {
    fontSize: 16,
    marginRight: 12,
    color: '#6c757d',
  },
  historyText: {
    flex: 1,
    fontSize: 16,
    color: '#2c3e50',
  },
  removeHistoryButton: {
    padding: 4,
  },
  removeHistoryText: {
    fontSize: 16,
    color: '#6c757d',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
  },
  resultsContainer: {
    padding: 16,
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
    marginBottom: 16,
  },
  productItem: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productImage: {
    width: 80,
    height: 80,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  productImagePlaceholder: {
    fontSize: 32,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: '#e74c3c',
    marginBottom: 4,
  },
  productRating: {
    fontSize: 12,
    color: '#6c757d',
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  noResultsIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  noResultsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
  },
  noResultsText: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6c757d',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
  },
  modalResetText: {
    fontSize: 16,
    color: '#e74c3c',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  categoryChipActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
  },
  categoryChipTextActive: {
    color: 'white',
  },
  priceRangeItem: {
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  priceRangeItemActive: {
    backgroundColor: '#fee',
    borderColor: '#e74c3c',
  },
  priceRangeText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  priceRangeTextActive: {
    color: '#e74c3c',
    fontWeight: '600',
  },
  ratingOptions: {
    gap: 8,
  },
  ratingOption: {
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  ratingOptionActive: {
    backgroundColor: '#fee',
    borderColor: '#e74c3c',
  },
  ratingOptionText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  ratingOptionTextActive: {
    color: '#e74c3c',
    fontWeight: '600',
  },
  sortOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  sortOptionActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  sortOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
  },
  sortOptionTextActive: {
    color: 'white',
  },
  applyButton: {
    margin: 20,
    padding: 16,
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default EnhancedSearchScreen;
