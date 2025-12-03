// Modern Product Detail Screen Component with Advanced UI/UX
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator, 
  Image, 
  Alert, 
  Dimensions,
  Share,
  Animated,
  Platform,
  StatusBar
} from 'react-native';
import { Product } from '../services/apiTypes';
import api from '../services/api';
import ReviewScreen from './ReviewScreen';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import { normalizeProductImages } from '../utils/imageUtils';
import { addToWishlist, removeFromWishlist, isInWishlist } from '../utils/wishlistUtils';

interface ProductDetailScreenProps {
  productId: number;
  onBack: () => void;
  onAddToCart: (productId: number) => void;
  onBuyNow: (productId: number) => void;
  onCheckout: () => void;
}

const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  productId,
  onBack,
  onAddToCart,
  onBuyNow,
  onCheckout
}) => {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [activeTab, setActiveTab] = useState<'description' | 'reviews' | 'shipping'>('description');
  const [showReviewScreen, setShowReviewScreen] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [loadingImages, setLoadingImages] = useState<Set<number>>(new Set());
  const [scrollY] = useState(new Animated.Value(0));

  useEffect(() => {
    loadProduct();
    checkWishlistStatus();
  }, [productId]);

  const checkWishlistStatus = async () => {
    const inWishlist = await isInWishlist(productId);
    setIsFavorite(inWishlist);
  };

  // Timeout mechanism to prevent infinite loading
  useEffect(() => {
    const timer = setTimeout(() => {
      // Clear any images that have been loading for more than 10 seconds
      setLoadingImages(new Set());
      setImageLoaded(true); // Assume loaded after timeout
    }, 10000); // 10 second timeout

    return () => clearTimeout(timer);
  }, [productId]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      setImageLoaded(false); // Reset image loaded state
      setLoadingImages(new Set()); // Reset individual image loading states
      
      console.log('Loading product with ID:', productId);
      const response = await api.get(`/products/${productId}`);
      console.log('Product detail response:', response.data);
      
      if (response.data.success && response.data.data) {
        const normalizedProduct = normalizeProductImages(response.data.data) as Product;
        setProduct(normalizedProduct);
      } else {
        console.log('API returned success: false');
        Alert.alert('Error', 'Product not found');
      }
    } catch (error: any) {
      console.log('API Error:', error);
      Alert.alert('Error', 'Failed to load product details');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;
    
    try{
      setAddingToCart(true);
      
      // Add all quantity at once instead of looping
      await api.post('/cart/add', { product_id: product.id, quantity: selectedQuantity });
      
      Alert.alert('Success', `${selectedQuantity} item(s) added to cart!`);
      onAddToCart(product.id);
    } catch (error: any) {
      console.error('Failed to add to cart:', error);
      
      // Extract error message from response
      let errorMessage = 'Failed to add to cart';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // Check for specific error types
      if (errorMessage.toLowerCase().includes('stock')) {
        Alert.alert(
          'Out of Stock',
          'Sorry, this product is currently out of stock or has insufficient quantity available.',
          [{ text: 'OK' }]
        );
      } else if (errorMessage.toLowerCase().includes('unauthorized')) {
        Alert.alert(
          'Login Required',
          'Please log in to add items to your cart.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product) return;
    
    try{
      setBuyingNow(true);
      
      // Add product to cart first
      await api.post('/cart/add', { product_id: product.id, quantity: selectedQuantity });
      
      // Navigate directly to checkout without blocking alert
      console.log('Product added to cart, navigating to checkout');
      onCheckout();
      
      // Show success message after navigation
      setTimeout(() => {
        Alert.alert(
          'Success!', 
          `${product.name} added to cart. You're now in checkout.`,
          [{ text: 'OK' }]
        );
      }, 500);
      
    } catch (error: any) {
      console.error('Buy Now error:', error);
      
      // Extract error message from response
      let errorMessage = 'Failed to process order';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // Check for specific error types
      if (errorMessage.toLowerCase().includes('stock')) {
        Alert.alert(
          'Out of Stock',
          'Sorry, this product is currently out of stock or has insufficient quantity available. Please try a smaller quantity or check back later.',
          [{ text: 'OK' }]
        );
      } else if (errorMessage.toLowerCase().includes('unauthorized')) {
        Alert.alert(
          'Login Required',
          'Please log in to purchase this product.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setBuyingNow(false);
    }
  };

  const handleShare = async () => {
    if (!product) return;
    
    try {
      await Share.share({
        message: `Check out ${product.name} - ₱${typeof product.price === 'number' ? product.price.toFixed(2) : typeof product.price === 'string' ? parseFloat(product.price).toFixed(2) : '0.00'}`,
        url: `https://yakan-app.com/product/${product.id}`,
        title: product.name,
      });
    } catch (error) {
      // Share cancelled or failed
    }
  };

  const toggleFavorite = async () => {
    if (!product) return;
    
    const newFavoriteState = !isFavorite;
    setIsFavorite(newFavoriteState);
    
    if (newFavoriteState) {
      const success = await addToWishlist(product.id);
      if (success) {
        Alert.alert('Added to Wishlist', `${product.name} has been added to your wishlist`);
      } else {
        setIsFavorite(false);
        Alert.alert('Error', 'Failed to add to wishlist');
      }
    } else {
      const success = await removeFromWishlist(product.id);
      if (success) {
        Alert.alert('Removed from Wishlist', `${product.name} has been removed from your wishlist`);
      } else {
        setIsFavorite(true);
        Alert.alert('Error', 'Failed to remove from wishlist');
      }
    }
  };

  const renderImages = () => {
    if (!product) return null;
    
    const images = [
      product.image,
      // Add more images if available in the future
    ].filter(Boolean);

    return (
      <View style={styles.imageSection}>
        <View style={styles.imageContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.imageScroll}
            pagingEnabled
            onMomentumScrollEnd={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
              setSelectedImageIndex(index);
            }}
          >
            {images.map((image, index) => (
              <View key={index} style={styles.imageWrapper}>
                {image ? (
                  <View style={styles.imageInnerWrapper}>
                    <Image 
                      source={{ uri: image }} 
                      style={styles.productImage}
                      resizeMode="contain"
                      onLoad={() => {
                        setImageLoaded(true);
                        setLoadingImages(prev => {
                          const newSet = new Set(prev);
                          newSet.delete(index);
                          return newSet;
                        });
                      }}
                      onError={(error) => {
                        console.error('Image load error:', error);
                        console.error('Failed image URL:', image);
                        setImageLoaded(false);
                        setLoadingImages(prev => {
                          const newSet = new Set(prev);
                          newSet.delete(index);
                          return newSet;
                        });
                      }}
                      onLoadStart={() => {
                        setLoadingImages(prev => new Set(prev).add(index));
                      }}
                    />
                    {loadingImages.has(index) && (
                      <View style={styles.imageLoading}>
                        <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
                        <Text style={styles.imageLoadingText}>Loading image...</Text>
                      </View>
                    )}
                    {!imageLoaded && !loadingImages.has(index) && (
                      <View style={styles.noImageContainer}>
                        <Text style={styles.noImageIcon}>📦</Text>
                        <Text style={styles.noImageText}>Product Image</Text>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={styles.noImageContainer}>
                    <Text style={styles.noImageIcon}>📦</Text>
                    <Text style={styles.noImageText}>No Image Available</Text>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
          
          {/* Image overlay buttons */}
          <View style={styles.imageOverlay}>
            <TouchableOpacity 
              style={styles.overlayButton}
              onPress={handleShare}
            >
              <Text style={styles.overlayIcon}>🔗</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {images.length > 1 && (
          <View style={styles.imageDots}>
            {images.map((_, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.dot,
                  selectedImageIndex === index && styles.dotActive
                ]}
                onPress={() => {
                  setSelectedImageIndex(index);
                }}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderProductInfo = () => {
    if (!product) {
      return null;
    }

    return (
      <View style={styles.productInfoSection}>
        <View style={styles.productHeader}>
          <View style={styles.titleContainer}>
            <Text style={styles.productName}>{product.name}</Text>
            <View style={styles.badgeContainer}>
              {product.stock && product.stock > 0 ? (
                <View style={[styles.stockBadge, product.stock < 5 && styles.stockBadgeLow]}>
                  <Text style={styles.stockText}>
                    {product.stock < 5 ? `Only ${product.stock} left!` : 'In Stock'}
                  </Text>
                </View>
              ) : (
                <View style={[styles.stockBadge, styles.stockBadgeOut]}>
                  <Text style={styles.stockText}>Out of Stock</Text>
                </View>
              )}
            </View>
          </View>
        </View>
        
        <View style={styles.priceRow}>
          <View style={styles.priceContainer}>
            <Text style={styles.price}>₱{typeof product.price === 'number' ? product.price.toFixed(2) : typeof product.price === 'string' ? parseFloat(product.price).toFixed(2) : '0.00'}</Text>
            <Text style={styles.priceLabel}>per item</Text>
          </View>
          
          <View style={styles.ratingContainer}>
            <View style={styles.starsContainer}>
              <Text style={styles.ratingStars}>⭐⭐⭐⭐⭐</Text>
            </View>
            <Text style={styles.ratingText}>(4.5)</Text>
            <Text style={styles.reviewCount}>128 reviews</Text>
          </View>
        </View>

        <View style={styles.productMeta}>
          <View style={styles.metaItem}>
            <Text style={styles.metaIcon}>📦</Text>
            <View style={styles.metaContent}>
              <Text style={styles.metaLabel}>Category</Text>
              <Text style={styles.metaValue}>
  {typeof product.category === 'string' ? product.category : 
   product.category && typeof product.category === 'object' && product.category.name ? product.category.name : 
   'General'}
</Text>
            </View>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaIcon}>🚚</Text>
            <View style={styles.metaContent}>
              <Text style={styles.metaLabel}>Shipping</Text>
              <Text style={styles.metaValue}>Free delivery</Text>
            </View>
          </View>
        </View>

        <View style={styles.quantitySelector}>
          <Text style={styles.quantityLabel}>Quantity</Text>
          <View style={styles.quantityControls}>
            <TouchableOpacity 
              style={styles.quantityButton}
              onPress={() => setSelectedQuantity(Math.max(1, selectedQuantity - 1))}
              activeOpacity={0.7}
            >
              <Text style={styles.quantityButtonText}>-</Text>
            </TouchableOpacity>
            <View style={styles.quantityDisplay}>
              <Text style={styles.quantityText}>{selectedQuantity}</Text>
            </View>
            <TouchableOpacity 
              style={styles.quantityButton}
              onPress={() => setSelectedQuantity(selectedQuantity + 1)}
              activeOpacity={0.7}
            >
              <Text style={styles.quantityButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[
              styles.addToCartButton,
              (addingToCart || !product.stock || product.stock <= 0) && styles.buttonDisabled
            ]}
            onPress={handleAddToCart}
            disabled={addingToCart || !product.stock || product.stock <= 0}
            activeOpacity={0.8}
          >
            {addingToCart ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.buttonIcon}>🛒</Text>
                <Text style={styles.buttonText}>
                  {!product.stock || product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[
              styles.buyNowButton,
              (buyingNow || !product.stock || product.stock <= 0) && styles.buttonDisabled
            ]}
            onPress={handleBuyNow}
            disabled={buyingNow || !product.stock || product.stock <= 0}
            activeOpacity={0.8}
          >
            {buyingNow ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.buttonIcon}>⚡</Text>
                <Text style={styles.buttonText}>
                  {!product.stock || product.stock <= 0 ? 'Unavailable' : 'Buy Now'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  function renderTabs() {
    return (
      <View style={styles.tabContainer}>
        {['description', 'reviews', 'shipping'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && styles.tabActive
            ]}
            onPress={() => setActiveTab(tab as any)}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.tabText,
              activeTab === tab && styles.tabTextActive
            ]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderTabContent = () => {
    if (!product) return null;

    switch (activeTab) {
      case 'description':
        return (
          <View style={styles.tabContent}>
            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>Product Description</Text>
              <Text style={styles.description}>
                {product.description || 'No description available for this product.'}
              </Text>
            </View>
            
            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>Key Features</Text>
              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <Text style={styles.featureIcon}>✓</Text>
                  <Text style={styles.featureText}>Premium Quality Materials</Text>
                </View>
                <View style={styles.featureItem}>
                  <Text style={styles.featureIcon}>✓</Text>
                  <Text style={styles.featureText}>Handcrafted Excellence</Text>
                </View>
                <View style={styles.featureItem}>
                  <Text style={styles.featureIcon}>✓</Text>
                  <Text style={styles.featureText}>Traditional Yakan Design</Text>
                </View>
                <View style={styles.featureItem}>
                  <Text style={styles.featureIcon}>✓</Text>
                  <Text style={styles.featureText}>Authentic Philippine Craftsmanship</Text>
                </View>
              </View>
            </View>
          </View>
        );
      
      case 'reviews':
        return (
          <View style={styles.tabContent}>
            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>Customer Reviews</Text>
              <View style={styles.reviewSummary}>
                <View style={styles.ratingSummary}>
                  <Text style={styles.ratingBig}>4.5</Text>
                  <View style={styles.starsBig}>
                    <Text style={styles.ratingStarsBig}>⭐⭐⭐⭐⭐</Text>
                    <Text style={styles.totalReviews}>128 reviews</Text>
                  </View>
                </View>
              </View>
              
              <TouchableOpacity 
                style={styles.viewAllReviewsButton}
                onPress={() => setShowReviewScreen(true)}
              >
                <Text style={styles.viewAllReviewsText}>View All Reviews</Text>
                <Text style={styles.arrowIcon}>→</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      
      case 'shipping':
        return (
          <View style={styles.tabContent}>
            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>Shipping & Delivery</Text>
              <View style={styles.shippingInfo}>
                <View style={styles.shippingItem}>
                  <Text style={styles.shippingIcon}>🚚</Text>
                  <View style={styles.shippingContent}>
                    <Text style={styles.shippingTitle}>Standard Delivery</Text>
                    <Text style={styles.shippingText}>3-5 business days • Free</Text>
                  </View>
                </View>
                <View style={styles.shippingItem}>
                  <Text style={styles.shippingIcon}>⚡</Text>
                  <View style={styles.shippingContent}>
                    <Text style={styles.shippingTitle}>Express Delivery</Text>
                    <Text style={styles.shippingText}>1-2 business days • ₱50</Text>
                  </View>
                </View>
                <View style={styles.shippingItem}>
                  <Text style={styles.shippingIcon}>📍</Text>
                  <View style={styles.shippingContent}>
                    <Text style={styles.shippingTitle}>Nationwide Coverage</Text>
                    <Text style={styles.shippingText}>Available across all Philippines</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        );
      
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
        <Text style={styles.loadingText}>Loading product details...</Text>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>❌</Text>
        <Text style={styles.errorText}>Product not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={ModernStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={toggleFavorite}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>{isFavorite ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleShare}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>📤</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.productContent}>
          {renderImages()}
          {renderProductInfo()}
          {renderTabs()}
          {renderTabContent()}
        </View>
      </ScrollView>
    </View>
  );
};

export default ProductDetailScreen;

const { width: screenWidth } = Dimensions.get('window');

const styles = StyleSheet.create({
  // Header styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ModernDesignSystem.spacing[20],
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
  backButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[700],
  },
  headerActions: {
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[8],
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 18,
  },

  // Content styles
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: ModernDesignSystem.spacing[32],
  },
  productContent: {
    flex: 1,
  },

  // Loading and error styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    marginTop: ModernDesignSystem.spacing[16],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[32],
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: ModernDesignSystem.spacing[24],
  },
  errorText: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[24],
  },

  // Image styles
  imageSection: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    marginBottom: ModernDesignSystem.spacing[16],
    ...ModernDesignSystem.shadows.md,
  },
  imageContainer: {
    position: 'relative',
  },
  imageScroll: {
    height: 350,
  },
  imageWrapper: {
    width: screenWidth,
    height: 350,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
  imageInnerWrapper: {
    width: screenWidth,
    height: 350,
    position: 'relative',
  },
  productImage: {
    width: screenWidth,
    height: 350,
    resizeMode: 'contain',
    backgroundColor: ModernDesignSystem.colors.surface.default,
  },
  placeholderImage: {
    width: screenWidth,
    height: 350,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
  },
  placeholderText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[500],
    textAlign: 'center',
  },
  imageLoading: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    width: screenWidth,
    height: 350,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    zIndex: 1,
  },
  imageLoadingText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
    marginTop: ModernDesignSystem.spacing[8],
  },
  noImageContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: screenWidth,
    height: 350,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  noImageIcon: {
    fontSize: 64,
    opacity: 0.5,
  },
  noImageText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[500],
    marginTop: ModernDesignSystem.spacing[8],
  },
  imageOverlay: {
    position: 'absolute',
    top: ModernDesignSystem.spacing[16],
    right: ModernDesignSystem.spacing[16],
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[8],
  },
  overlayButton: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.sm,
  },
  overlayIcon: {
    fontSize: 18,
  },
  favoriteActive: {
    color: ModernDesignSystem.colors.semantic.error[500],
  },
  imageDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: ModernDesignSystem.spacing[12],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ModernDesignSystem.colors.neutral[300],
    marginHorizontal: 4,
  },
  dotActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    width: 20,
  },

  // Product info styles
  productInfoSection: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    padding: ModernDesignSystem.spacing[20],
    marginBottom: ModernDesignSystem.spacing[16],
    ...ModernDesignSystem.shadows.md,
  },
  productHeader: {
    marginBottom: ModernDesignSystem.spacing[16],
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: ModernDesignSystem.spacing[8],
  },
  productName: {
    fontSize: 22,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '700',
    flex: 1,
    marginRight: ModernDesignSystem.spacing[12],
    lineHeight: 28,
    flexWrap: 'wrap',
  },
  badgeContainer: {
    alignItems: 'flex-end',
  },
  stockBadge: {
    backgroundColor: ModernDesignSystem.colors.semantic.success[500],
    paddingHorizontal: ModernDesignSystem.spacing[8],
    paddingVertical: ModernDesignSystem.spacing[4],
    borderRadius: ModernDesignSystem.borderRadius.sm,
  },
  stockBadgeLow: {
    backgroundColor: ModernDesignSystem.colors.semantic.warning[500],
  },
  stockBadgeOut: {
    backgroundColor: ModernDesignSystem.colors.semantic.error[500],
  },
  stockText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: 'white',
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[20],
  },
  priceContainer: {
    flexDirection: 'column',
  },
  price: {
    fontSize: ModernDesignSystem.typography.fontSize['3xl'],
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '900',
  },
  priceLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
    marginTop: 2,
  },
  ratingContainer: {
    alignItems: 'flex-end',
  },
  starsContainer: {
    flexDirection: 'row',
  },
  ratingStars: {
    fontSize: 14,
  },
  ratingText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
    marginLeft: 4,
  },
  reviewCount: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
  },
  productMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: ModernDesignSystem.spacing[20],
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metaIcon: {
    fontSize: 20,
    marginRight: ModernDesignSystem.spacing[8],
  },
  metaContent: {
    flex: 1,
  },
  metaLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
  },
  metaValue: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '600',
  },

  // Quantity selector
  quantitySelector: {
    marginBottom: ModernDesignSystem.spacing[32],
  },
  quantityLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '700',
    marginBottom: ModernDesignSystem.spacing[12],
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityButton: {
    width: 40,
    height: 40,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.neutral[300],
  },
  quantityButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '700',
  },
  quantityDisplay: {
    width: 60,
    height: 40,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: ModernDesignSystem.spacing[8],
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.neutral[300],
  },
  quantityText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '700',
  },

  // Action buttons
  actionButtons: {
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[16],
  },
  addToCartButton: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingVertical: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.md,
  },
  buyNowButton: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.accent[500],
    paddingVertical: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    ...ModernDesignSystem.shadows.md,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ModernDesignSystem.spacing[8],
  },
  buttonIcon: {
    fontSize: 18,
  },
  buttonText: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    color: 'white',
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: ModernDesignSystem.colors.surface.default,
    marginHorizontal: ModernDesignSystem.spacing[16],
    marginBottom: ModernDesignSystem.spacing[8],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[4],
    ...ModernDesignSystem.shadows.sm,
  },
  tab: {
    flex: 1,
    paddingVertical: ModernDesignSystem.spacing[12],
    paddingHorizontal: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
  },
  tabText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    fontWeight: '600',
  },
  tabTextActive: {
    color: 'white',
  },
  tabContent: {
    padding: ModernDesignSystem.spacing[20],
  },
  contentSection: {
    marginBottom: ModernDesignSystem.spacing[32],
  },
  sectionTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '700',
    marginBottom: ModernDesignSystem.spacing[16],
  },
  description: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[700],
    lineHeight: ModernDesignSystem.typography.lineHeight.relaxed,
  },
  featuresList: {
    gap: ModernDesignSystem.spacing[12],
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIcon: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    color: ModernDesignSystem.colors.semantic.success[500],
    fontWeight: '700',
    marginRight: ModernDesignSystem.spacing[8],
  },
  featureText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[700],
  },

  // Reviews
  reviewSummary: {
    alignItems: 'center',
    paddingVertical: ModernDesignSystem.spacing[20],
  },
  ratingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ModernDesignSystem.spacing[20],
  },
  ratingBig: {
    fontSize: ModernDesignSystem.typography.fontSize['3xl'],
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '900',
  },
  starsBig: {
    alignItems: 'center',
  },
  ratingStarsBig: {
    fontSize: 24,
  },
  totalReviews: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
  },
  viewAllReviewsButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    padding: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
  },
  viewAllReviewsText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '600',
  },
  arrowIcon: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    color: ModernDesignSystem.colors.primary[500],
  },

  // Shipping
  shippingInfo: {
    gap: ModernDesignSystem.spacing[20],
  },
  shippingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ModernDesignSystem.spacing[16],
  },
  shippingIcon: {
    fontSize: 24,
  },
  shippingContent: {
    flex: 1,
  },
  shippingTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '700',
  },
  shippingText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
  },
});
