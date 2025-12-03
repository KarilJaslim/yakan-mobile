import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
  Animated,
  Dimensions,
  TextInput,
  ActivityIndicator,
  FlatList,
  Image,
} from 'react-native';
import { orderApi, Pattern } from '../services/apiTypes';
import { LazyImage, OptimizedImageGrid, ImageMemoryManager } from '../utils/ImageCache';

const { width: screenWidth } = Dimensions.get('window');

interface PatternCatalogScreenProps {
  onPatternSelect?: (pattern: Pattern) => void;
  selectedPatterns?: Pattern[];
  allowMultiple?: boolean;
  onClose?: () => void;
}

const PatternCatalogScreen: React.FC<PatternCatalogScreenProps> = ({
  onPatternSelect,
  selectedPatterns = [],
  allowMultiple = false,
  onClose,
}) => {
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [filteredPatterns, setFilteredPatterns] = useState<Pattern[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPattern, setSelectedPattern] = useState<Pattern | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [fadeAnimation] = useState(new Animated.Value(0));

  const categories = [
    { id: 'all', name: 'All Patterns' },
    { id: 'geometric', name: 'Geometric' },
    { id: 'organic', name: 'Organic' },
    { id: 'traditional', name: 'Traditional' },
    { id: 'modern', name: 'Modern' },
  ];

  useEffect(() => {
    loadPatterns();
    // Optimize memory when component mounts
    ImageMemoryManager.optimizeMemory();
  }, []);

  useEffect(() => {
    // Preload critical images when patterns are loaded
    if (patterns.length > 0) {
      const criticalUris = patterns.slice(0, 6).map(p => p.image).filter((uri): uri is string => Boolean(uri));
      ImageMemoryManager.preloadCriticalImages(criticalUris);
    }
  }, [patterns]);

  useEffect(() => {
    filterPatterns();
  }, [patterns, selectedCategory, searchQuery]);

  const loadPatterns = async () => {
    try {
      setLoading(true);
      const response = await orderApi.getPatternCatalog();
      if (response.data.success) {
        setPatterns(response.data.data);
      } else {
        // Use mock patterns if API fails
        setPatterns(getMockPatterns());
      }
    } catch (error) {
      console.error('Failed to load patterns:', error);
      setPatterns(getMockPatterns());
    } finally {
      setLoading(false);
    }
  };

  const getMockPatterns = (): Pattern[] => [
    {
      id: 'diamond',
      name: 'Geometric Diamond',
      description: 'Traditional diamond pattern symbolizing strength and unity',
      colors: ['#dc2626', '#ea580c', '#f59e0b', '#fbbf24'],
      category: 'geometric',
      difficulty: 'easy',
      estimated_time: '2-3 hours',
      price_multiplier: 1.0,
      image: 'https://picsum.photos/seed/diamond/300/300.jpg',
    },
    {
      id: 'wave',
      name: 'Ocean Wave',
      description: 'Flowing wave design representing the ocean\'s rhythm',
      colors: ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'],
      category: 'organic',
      difficulty: 'medium',
      estimated_time: '3-4 hours',
      price_multiplier: 1.2,
      image: 'https://picsum.photos/seed/wave/300/300.jpg',
    },
    {
      id: 'spiral',
      name: 'Spiral',
      description: 'Circular spiral motif representing eternity and continuity',
      colors: ['#7c3aed', '#8b5cf6', '#a78bfa', '#c4b5fd'],
      category: 'geometric',
      difficulty: 'hard',
      estimated_time: '4-5 hours',
      price_multiplier: 1.5,
      image: 'https://picsum.photos/seed/spiral/300/300.jpg',
    },
    {
      id: 'flower',
      name: 'Tropical Flower',
      description: 'Exotic flower pattern inspired by Yakan flora',
      colors: ['#dc2626', '#f59e0b', '#10b981', '#3b82f6'],
      category: 'organic',
      difficulty: 'medium',
      estimated_time: '3-4 hours',
      price_multiplier: 1.3,
      image: 'https://picsum.photos/seed/flower/300/300.jpg',
    },
    {
      id: 'zigzag',
      name: 'Lightning Zigzag',
      description: 'Dynamic zigzag pattern representing energy and power',
      colors: ['#1f2937', '#6b7280', '#d1d5db', '#f3f4f6'],
      category: 'geometric',
      difficulty: 'easy',
      estimated_time: '2-3 hours',
      price_multiplier: 1.1,
      image: 'https://picsum.photos/seed/zigzag/300/300.jpg',
    },
    {
      id: 'star',
      name: 'Morning Star',
      description: 'Eight-pointed star pattern symbolizing guidance',
      colors: ['#fbbf24', '#f59e0b', '#d97706', '#92400e'],
      category: 'traditional',
      difficulty: 'medium',
      estimated_time: '3-4 hours',
      price_multiplier: 1.2,
      image: 'https://picsum.photos/seed/star/300/300.jpg',
    },
    {
      id: 'leaf',
      name: 'Palm Leaf',
      description: 'Elegant leaf pattern representing growth and nature',
      colors: ['#059669', '#10b981', '#34d399', '#6ee7b7'],
      category: 'organic',
      difficulty: 'easy',
      estimated_time: '2-3 hours',
      price_multiplier: 1.0,
      image: 'https://picsum.photos/seed/leaf/300/300.jpg',
    },
    {
      id: 'triangle',
      name: 'Sacred Triangle',
      description: 'Triangular pattern representing balance and harmony',
      colors: ['#7c2d12', '#ea580c', '#fb923c', '#fed7aa'],
      category: 'geometric',
      difficulty: 'medium',
      estimated_time: '3-4 hours',
      price_multiplier: 1.2,
      image: 'https://picsum.photos/seed/triangle/300/300.jpg',
    },
  ];

  const filterPatterns = () => {
    let filtered = patterns;
  const handlePatternPress = (pattern: Pattern) => {
    if (allowMultiple) {
      // For multiple selection, just call the callback
      onPatternSelect?.(pattern);
    } else {
      // For single selection, show modal
      setSelectedPattern(pattern);
      setModalVisible(true);
      // Animate modal appearance
      Animated.timing(fadeAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePatternSelect = () => {
    if (selectedPattern) {
      onPatternSelect?.(selectedPattern);
      closeModal();
    }
  };

  const closeModal = () => {
    Animated.timing(fadeAnimation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
      setSelectedPattern(null);
    });
  };

  const isPatternSelected = (pattern: Pattern) => {
    return selectedPatterns.some(p => p.id === pattern.id);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#10b981';
      case 'medium': return '#f59e0b';
      case 'hard': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const renderPatternCard = (pattern: Pattern) => {
    const isSelected = isPatternSelected(pattern);
    
    return (
      <TouchableOpacity
        key={pattern.id}
        style={[
          styles.patternCard,
          isSelected && styles.patternCardSelected,
        ]}
        onPress={() => handlePatternPress(pattern)}
      >
        <View style={styles.patternImageContainer}>
          <LazyImage
            uri={pattern.image || 'https://picsum.photos/seed/default/300/300.jpg'}
            style={styles.patternImage}
            fadeDuration={300}
            placeholder={
              <View style={[styles.patternImage, styles.patternImagePlaceholder]}>
                <ActivityIndicator size="small" color="#e74c3c" />
              </View>
            }
          />
          {isSelected && (
            <View style={styles.selectedOverlay}>
              <Text style={styles.selectedIcon}>✓</Text>
            </View>
          )}
        </View>
        
        <View style={styles.patternInfo}>
          <Text style={styles.patternName}>{pattern.name}</Text>
          <Text style={styles.patternDescription} numberOfLines={2}>
            {pattern.description}
          </Text>
          
          <View style={styles.patternMeta}>
            <View style={styles.patternColors}>
              {pattern.colors?.slice(0, 3).map((color, index) => (
                <View
                  key={index}
                  style={[styles.colorDot, { backgroundColor: color }]}
                />
              ))}
            </View>
            
            <View style={styles.patternStats}>
              <Text style={[
                styles.difficulty,
                { color: getDifficultyColor(pattern.difficulty || 'easy') }
              ]}>
                {pattern.difficulty}
              </Text>
              <Text style={styles.estimatedTime}>
                {pattern.estimated_time}
              </Text>
            </View>
          </View>
          
          {pattern.price_multiplier && pattern.price_multiplier > 1 && (
            <Text style={styles.priceMultiplier}>
              +{Math.round((pattern.price_multiplier - 1) * 100)}% price
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderCategoryFilter = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoryFilter}
    >
      {categories.map((category) => (
        <TouchableOpacity
          key={category.id}
          style={[
            styles.categoryChip,
            selectedCategory === category.id && styles.categoryChipSelected,
          ]}
          onPress={() => setSelectedCategory(category.id)}
        >
          <Text style={[
            styles.categoryText,
            selectedCategory === category.id && styles.categoryTextSelected,
          ]}>
            {category.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search patterns..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
    </View>
  );

  const renderPatternModal = () => (
    <Modal
      visible={modalVisible}
      transparent
      animationType="fade"
      onRequestClose={closeModal}
    >
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnimation }]}>
        <View style={styles.modalContent}>
          {selectedPattern && (
            <>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedPattern.name}</Text>
                <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.modalBody}>
                <Image
                  source={{ uri: selectedPattern.image || 'https://picsum.photos/seed/default/400/400.jpg' }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
                
                <Text style={styles.modalDescription}>
                  {selectedPattern.description}
                </Text>
                
                <View style={styles.modalDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Category:</Text>
                    <Text style={styles.detailValue}>
                      {selectedPattern.category ? selectedPattern.category.charAt(0).toUpperCase() + selectedPattern.category.slice(1) : 'N/A'}
                    </Text>
                  </View>
                  
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Difficulty:</Text>
                    <Text style={[
                      styles.detailValue,
                      { color: getDifficultyColor(selectedPattern.difficulty || 'easy') }
                    ]}>
                      {selectedPattern.difficulty}
                    </Text>
                  </View>
                  
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Estimated Time:</Text>
                    <Text style={styles.detailValue}>{selectedPattern.estimated_time}</Text>
                  </View>
                  
                  {selectedPattern.price_multiplier && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Price Impact:</Text>
                      <Text style={styles.detailValue}>
                        {selectedPattern.price_multiplier === 1 
                          ? 'No additional cost'
                          : `+${Math.round((selectedPattern.price_multiplier - 1) * 100)}%`
                        }
                      </Text>
                    </View>
                  )}
                </View>
                
                <View style={styles.colorPalette}>
                  <Text style={styles.colorPaletteTitle}>Color Palette</Text>
                  <View style={styles.colorPaletteColors}>
                    {selectedPattern.colors?.map((color, index) => (
                      <View key={index} style={styles.colorPaletteItem}>
                        <View
                          style={[styles.colorPaletteDot, { backgroundColor: color }]}
                        />
                        <Text style={styles.colorPaletteText}>{color}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </ScrollView>
              
              <TouchableOpacity
                style={styles.selectButton}
                onPress={handlePatternSelect}
              >
                <Text style={styles.selectButtonText}>Select Pattern</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Animated.View>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={styles.loadingText}>Loading patterns...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pattern Catalog</Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeHeaderButton}>
            <Text style={styles.closeHeaderButtonText}>Close</Text>
          </TouchableOpacity>
        )}
      </View>

      {renderSearchBar()}
      {renderCategoryFilter()}

      <ScrollView style={styles.patternsList}>
        {filteredPatterns.length > 0 ? (
          filteredPatterns.map(renderPatternCard)
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No patterns found</Text>
            <Text style={styles.emptyStateSubtext}>
              Try adjusting your search or category filter
            </Text>
          </View>
        )}
      </ScrollView>

      {renderPatternModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
  },
  closeHeaderButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e74c3c',
  },
  closeHeaderButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  categoryFilter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  categoryChipSelected: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6c757d',
  },
  categoryTextSelected: {
    color: 'white',
  },
  patternsList: {
    flex: 1,
    padding: 16,
  },
  patternCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  patternCardSelected: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  patternImageContainer: {
    height: 200,
    position: 'relative',
  },
  patternImage: {
    width: '100%',
    height: '100%',
  },
  selectedOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e74c3c',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIcon: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  patternInfo: {
    padding: 16,
  },
  patternName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  patternDescription: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 12,
    lineHeight: 20,
  },
  patternMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  patternColors: {
    flexDirection: 'row',
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 4,
  },
  patternStats: {
    alignItems: 'flex-end',
  },
  difficulty: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  estimatedTime: {
    fontSize: 12,
    color: '#6c757d',
  },
  priceMultiplier: {
    fontSize: 12,
    color: '#e74c3c',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6c757d',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: screenWidth - 32,
    maxHeight: '80%',
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#6c757d',
    fontWeight: '600',
  },
  modalBody: {
    flex: 1,
    padding: 20,
  },
  patternImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },
  patternImagePlaceholder: {
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalDescription: {
    fontSize: 16,
    color: '#6c757d',
    lineHeight: 24,
    marginBottom: 20,
  },
  modalImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 20,
  },
  modalDetails: {
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  detailValue: {
    fontSize: 14,
    color: '#6c757d',
  },
  colorPalette: {
    marginBottom: 20,
  },
  colorPaletteTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  colorPaletteColors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorPaletteItem: {
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 8,
  },
  colorPaletteDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginBottom: 4,
  },
  colorPaletteText: {
    fontSize: 10,
    color: '#6c757d',
  },
  selectButton: {
    margin: 20,
    paddingVertical: 16,
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PatternCatalogScreen;
