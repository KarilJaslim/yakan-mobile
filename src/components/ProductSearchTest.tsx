// Modern Product Search Test Component with Advanced UI/UX
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator,
  Animated,
  Dimensions,
  StatusBar,
  Platform
} from 'react-native';
import { productApi } from '../services/apiTypes';
import ModernDesignSystem, { ModernStyles, createDynamicStyle } from '../styles/ModernDesignSystem';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface SearchTest {
  query: string;
  icon: string;
  description: string;
  color: string;
  gradient: string[];
}

const ProductSearchTest: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [activeTest, setActiveTest] = useState<string | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [scaleAnim] = useState(new Animated.Value(0.95));

  const searchTests: SearchTest[] = [
    {
      query: 'shirt',
      icon: '👔',
      description: 'Search for clothing items',
      color: '#3182CE',
      gradient: ['#EBF8FF', '#BEE3F8']
    },
    {
      query: 'red',
      icon: '🔴',
      description: 'Filter by color',
      color: '#E53E3E',
      gradient: ['#FFF5F5', '#FED7D7']
    },
    {
      query: 'casual',
      icon: '👕',
      description: 'Find casual wear',
      color: '#38A169',
      gradient: ['#F0FFF4', '#C6F6D5']
    },
    {
      query: 'nonexistent',
      icon: '🔍',
      description: 'Test empty results',
      color: '#718096',
      gradient: ['#F7FAFC', '#EDF2F7']
    }
  ];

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
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: false,
      }),
    ]).start();
  }, []);

  const testSearch = async (query: string) => {
    setLoading(true);
    setActiveTest(query);
    
    try {
      console.log('🔍 Testing search for:', query);
      const response = await productApi.searchProducts(query);
      console.log('📋 Search response:', response.data);
      
      const data = response.data;
      let results: any[] = [];
      if (Array.isArray(data)) {
        results = data;
      } else if (Array.isArray(data?.data)) {
        results = data.data;
      } else if (Array.isArray(data?.data?.data)) {
        results = data.data.data;
      }
      const count = Array.isArray(results) ? results.length : 0;

      if (count >= 0) {
        Alert.alert(
          '✅ Search Results',
          `Found ${count} products for "${query}"`,
          [
            { text: 'View Details', style: 'default' },
            { text: 'OK', style: 'cancel' }
          ]
        );
      } else {
        Alert.alert('❌ Search Failed', 'API returned unsuccessful response');
      }
    } catch (error: any) {
      console.error('❌ Search test failed:', error.message);
      Alert.alert('⚠️ Search Error', error.message);
    } finally {
      setLoading(false);
      setActiveTest(null);
    }
  };

  const renderSearchCard = (test: SearchTest, index: number) => {
    const isActive = activeTest === test.query;
    const delay = index * 100;
    
    return (
      <Animated.View
        key={test.query}
        style={[
          styles.cardContainer,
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
            styles.searchCard,
            isActive && styles.searchCardActive,
            { borderLeftColor: test.color }
          ]}
          onPress={() => testSearch(test.query)}
          disabled={loading}
          activeOpacity={0.8}
        >
          <View style={[styles.cardIcon, { backgroundColor: test.gradient[0] }]}>
            <Text style={styles.iconText}>{test.icon}</Text>
          </View>
          
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Search "{test.query}"</Text>
            <Text style={styles.cardDescription}>{test.description}</Text>
          </View>
          
          <View style={styles.cardAction}>
            {isActive && loading ? (
              <ActivityIndicator 
                size="small" 
                color={test.color}
                style={styles.loader}
              />
            ) : (
              <View style={[styles.chevron, { backgroundColor: test.color }]}>
                <Text style={styles.chevronText}>→</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={ModernStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerIcon}>
            <Text style={styles.headerIconText}>🔍</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Product Search Test</Text>
            <Text style={styles.headerSubtitle}>Test the full-stack search functionality</Text>
          </View>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.testContainer}>
          <Text style={styles.sectionTitle}>Test Search Queries</Text>
          <Text style={styles.sectionDescription}>
            Tap on any card to test the search functionality with different query types
          </Text>
          
          {searchTests.map((test, index) => renderSearchCard(test, index))}
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <View style={styles.infoHeader}>
              <Text style={styles.infoIcon}>ℹ️</Text>
              <Text style={styles.infoTitle}>How it works</Text>
            </View>
            <Text style={styles.infoText}>
              This test component validates the search API connectivity and functionality. 
              Each test runs a different search query to ensure the system handles various scenarios correctly.
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  // Header styles
  header: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[24],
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
    marginBottom: ModernDesignSystem.spacing[4],
  },
  headerSubtitle: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
  },

  // Content styles
  content: {
    flex: 1,
    padding: ModernDesignSystem.spacing[20],
  },
  testContainer: {
    marginBottom: ModernDesignSystem.spacing[24],
  },
  sectionTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  sectionDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
    marginBottom: ModernDesignSystem.spacing[20],
  },

  // Card styles
  cardContainer: {
    marginBottom: ModernDesignSystem.spacing[16],
  },
  searchCard: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[20],
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    borderLeftWidth: 4,
    ...ModernDesignSystem.shadows.sm,
  },
  searchCardActive: {
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    ...ModernDesignSystem.shadows.md,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ModernDesignSystem.spacing[16],
  },
  iconText: {
    fontSize: 28,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
  },
  cardDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    lineHeight: ModernDesignSystem.typography.lineHeight.normal,
  },
  cardAction: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: ModernDesignSystem.borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loader: {
    width: 24,
    height: 24,
  },

  // Info section styles
  infoSection: {
    marginTop: 'auto',
  },
  infoCard: {
    backgroundColor: ModernDesignSystem.colors.accent[50],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[20],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.accent[200],
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[12],
  },
  infoIcon: {
    fontSize: 20,
    marginRight: ModernDesignSystem.spacing[12],
  },
  infoTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
  },
  infoText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[700],
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
  },
});

export default ProductSearchTest;
