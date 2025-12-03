import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Image,
  Alert,
} from 'react-native';
import { Product } from '../services/apiTypes';
import { productApi } from '../services/apiEndpoints';
import ModernDesignSystem from '../styles/ModernDesignSystem';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface WishlistScreenProps {
  onProductSelect: (productId: number) => void;
  onBack: () => void;
}

const WishlistScreen: React.FC<WishlistScreenProps> = ({ onProductSelect, onBack }) => {
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWishlist();
  }, []);

  const loadWishlist = async () => {
    try {
      setLoading(true);
      const wishlistIds = await AsyncStorage.getItem('wishlist');
      if (wishlistIds) {
        const ids: number[] = JSON.parse(wishlistIds);
        const products = await Promise.all(
          ids.map(async (id) => {
            try {
              const response = await productApi.getProduct(id);
              return response.data.data;
            } catch (error) {
              console.error(`Failed to load product ${id}:`, error);
              return null;
            }
          })
        );
        setWishlistItems(products.filter((p): p is Product => p !== null));
      }
    } catch (error) {
      console.error('Failed to load wishlist:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const removeFromWishlist = async (productId: number) => {
    try {
      const wishlistIds = await AsyncStorage.getItem('wishlist');
      if (wishlistIds) {
        const ids: number[] = JSON.parse(wishlistIds);
        const updatedIds = ids.filter((id) => id !== productId);
        await AsyncStorage.setItem('wishlist', JSON.stringify(updatedIds));
        setWishlistItems(wishlistItems.filter((item) => item.id !== productId));
        Alert.alert('Success', 'Removed from wishlist');
      }
    } catch (error) {
      console.error('Failed to remove from wishlist:', error);
      Alert.alert('Error', 'Failed to remove from wishlist');
    }
  };

  const renderProduct = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => onProductSelect(item.id)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={styles.productImage} />
        ) : (
          <View style={styles.noImage}>
            <Text style={styles.noImageText}>📦</Text>
          </View>
        )}
      </View>

      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.productPrice}>
          ₱{typeof item.price === 'number' ? item.price.toFixed(2) : '0.00'}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removeFromWishlist(item.id)}
      >
        <Text style={styles.removeIcon}>❌</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Wishlist</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.loadingText}>Loading wishlist...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Wishlist</Text>
        <View style={styles.placeholder} />
      </View>

      {wishlistItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💝</Text>
          <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
          <Text style={styles.emptyText}>
            Start adding products you love to your wishlist
          </Text>
          <TouchableOpacity style={styles.shopButton} onPress={onBack}>
            <Text style={styles.shopButtonText}>Start Shopping</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={wishlistItems}
          renderItem={renderProduct}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadWishlist();
              }}
              tintColor={ModernDesignSystem.colors.primary[500]}
            />
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[16],
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ModernDesignSystem.colors.neutral[900],
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
  },
  placeholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: ModernDesignSystem.spacing[16],
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
  },
  listContainer: {
    padding: ModernDesignSystem.spacing[16],
  },
  productCard: {
    flexDirection: 'row',
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[12],
    marginBottom: ModernDesignSystem.spacing[12],
    ...ModernDesignSystem.shadows.md,
  },
  imageContainer: {
    width: 80,
    height: 80,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: ModernDesignSystem.colors.neutral[100],
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  noImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noImageText: {
    fontSize: 32,
  },
  productInfo: {
    flex: 1,
    marginLeft: ModernDesignSystem.spacing[12],
    justifyContent: 'center',
  },
  productName: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
  },
  productPrice: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
  },
  removeButton: {
    padding: ModernDesignSystem.spacing[8],
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeIcon: {
    fontSize: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: ModernDesignSystem.spacing[16],
  },
  emptyTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
    textAlign: 'center',
  },
  emptyText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    textAlign: 'center',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  shopButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: ModernDesignSystem.spacing[24],
    paddingVertical: ModernDesignSystem.spacing[12],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    ...ModernDesignSystem.shadows.md,
  },
  shopButtonText: {
    color: 'white',
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
  },
});

export default WishlistScreen;

// Ensure proper module export for lazy loading
export { WishlistScreen };
