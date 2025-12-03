/**
 * Modern E-Commerce Product Card
 * Inspired by Amazon, Shopify, and Instagram Shopping
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../theme/Colors';
import { Typography } from '../theme/Typography';
import { Spacing, BorderRadius, Shadows } from '../theme/Spacing';
import { Product } from '../services/apiTypes';

interface ModernProductCardProps {
  product: Product;
  onPress: (productId: number) => void;
  onAddToCart: (productId: number) => void;
  onBuyNow: (productId: number) => void;
  addingToCart?: boolean;
  buyingNow?: boolean;
}

const ModernProductCard: React.FC<ModernProductCardProps> = ({
  product,
  onPress,
  onAddToCart,
  onBuyNow,
  addingToCart = false,
  buyingNow = false,
}) => {
  const [scaleAnim] = useState(new Animated.Value(1));
  const [opacityAnim] = useState(new Animated.Value(1));

  const handlePressIn = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.98,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.9,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleCardPress = () => {
    onPress(product.id);
  };

  const handleAddToCart = (e: any) => {
    e.stopPropagation();
    onAddToCart(product.id);
  };

  const handleBuyNow = (e: any) => {
    e.stopPropagation();
    onBuyNow(product.id);
  };

  const renderBadge = () => {
    if (product.is_featured) {
      return (
        <View style={[styles.badge, styles.featuredBadge]}>
          <Text style={styles.badgeText}>FEATURED</Text>
        </View>
      );
    }
    if (product.discount_price) {
      const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
      const discountPrice = typeof product.discount_price === 'string' ? parseFloat(product.discount_price) : product.discount_price;
      const discount = Math.round(
        ((price - discountPrice) / price) * 100
      );
      return (
        <View style={[styles.badge, styles.discountBadge]}>
          <Text style={styles.badgeText}>-{discount}%</Text>
        </View>
      );
    }
    return null;
  };

  const renderRating = () => {
    const rating = 4.2; // Default rating
    return (
      <View style={styles.ratingContainer}>
        <Text style={styles.ratingStars}>{'★'.repeat(5)}</Text>
        <Text style={styles.ratingValue}>{rating}</Text>
      </View>
    );
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.card}
        onPress={handleCardPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        {/* Product Image */}
        <View style={styles.imageContainer}>
          {renderBadge()}
          {product.image ? (
            <Image source={{ uri: product.image }} style={styles.productImage} />
          ) : (
            <View style={styles.placeholderImage}>
              <Text style={styles.placeholderIcon}>📦</Text>
            </View>
          )}
        </View>

        {/* Product Info */}
        <View style={styles.content}>
          {/* Product Name */}
          <Text style={styles.productName} numberOfLines={2}>
            {product.name}
          </Text>

          {/* Product Description */}
          <Text style={styles.productDescription} numberOfLines={2}>
            {typeof product.description === 'string' 
              ? product.description 
              : 'Premium quality product with exceptional craftsmanship'
            }
          </Text>

          {/* Rating */}
          {renderRating()}

          {/* Price Section */}
          <View style={styles.priceSection}>
            <Text style={styles.currentPrice}>
              ₱{typeof product.price === 'number' 
                ? product.price.toFixed(2) 
                : typeof product.price === 'string'
                ? parseFloat(product.price).toFixed(2)
                : '0.00'
              }
            </Text>
            {product.discount_price && (
              <Text style={styles.originalPrice}>
                ₱{typeof product.discount_price === 'number' 
                  ? product.discount_price.toFixed(2) 
                  : typeof product.discount_price === 'string'
                  ? parseFloat(product.discount_price).toFixed(2)
                  : '0.00'
                }
              </Text>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[
                styles.buyNowButton,
                (buyingNow || addingToCart) && styles.buttonDisabled,
              ]}
              onPress={handleBuyNow}
              disabled={buyingNow || addingToCart}
            >
              {buyingNow ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.buyNowText}>Buy Now</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.addToCartButton,
                (buyingNow || addingToCart) && styles.buttonDisabled,
              ]}
              onPress={handleAddToCart}
              disabled={buyingNow || addingToCart}
            >
              {addingToCart ? (
                <ActivityIndicator size="small" color={Colors.primary[500]} />
              ) : (
                <Text style={styles.addToCartText}>🛒</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '48%',
    marginBottom: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface.default,
    borderRadius: BorderRadius.card,
    ...Shadows.card,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    height: 180,
    backgroundColor: Colors.neutral[100],
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderImage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.neutral[100],
  },
  placeholderIcon: {
    fontSize: 48,
    color: Colors.neutral[400],
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.badge,
    zIndex: 1,
  },
  featuredBadge: {
    backgroundColor: Colors.ecommerce.premium,
  },
  discountBadge: {
    backgroundColor: Colors.ecommerce.discount,
  },
  badgeText: {
    ...Typography.badge,
    fontSize: 9,
    fontWeight: '700',
  },
  content: {
    padding: Spacing.md,
  },
  productName: {
    ...Typography.h4,
    fontSize: 16,
    marginBottom: 4,
    color: Colors.neutral[900],
  },
  productDescription: {
    ...Typography.body3,
    marginBottom: 8,
    color: Colors.neutral[600],
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  ratingStars: {
    fontSize: 12,
    color: '#FBBF24',
    marginRight: 4,
  },
  ratingValue: {
    ...Typography.caption,
    color: Colors.neutral[600],
  },
  priceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  currentPrice: {
    ...Typography.price,
    fontSize: 18,
    color: Colors.primary[600],
  },
  originalPrice: {
    ...Typography.discountPrice,
    marginLeft: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  buyNowButton: {
    flex: 2,
    backgroundColor: Colors.primary[500],
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.button,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.button,
  },
  buyNowText: {
    ...Typography.button,
    fontSize: 14,
    color: '#FFFFFF',
  },
  addToCartButton: {
    flex: 1,
    backgroundColor: Colors.neutral[100],
    borderWidth: 1,
    borderColor: Colors.primary[200],
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addToCartText: {
    fontSize: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

export default ModernProductCard;
