// Premium Product Detail Screen with Enhanced UI/UX
import React, { useState, useEffect, useRef } from 'react';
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
  StatusBar,
  SafeAreaView,
  Easing,
  PanResponder
} from 'react-native';
import { Product } from '../services/apiTypes';
import api from '../services/api';
import ReviewScreen from './ReviewScreen';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';
import { normalizeProductImages } from '../utils/imageUtils';
import { addToWishlist, removeFromWishlist, isInWishlist } from '../utils/wishlistUtils';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, FontAwesome5, Feather, AntDesign } from '@expo/vector-icons';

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
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  
  // Animations
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerHeight = useRef(100).current;
  const imageScale = useRef(new Animated.Value(1)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(50)).current;
  const parallax = useRef(new Animated.Value(0)).current;
  
  // Parallax effect for image
  const imageTranslateY = parallax.interpolate({
    inputRange: [0, 100],
    outputRange: [0, -50],
    extrapolate: 'clamp'
  });

  // Header animation on scroll
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [0, -headerHeight],
    extrapolate: 'clamp'
  });

  const headerBackgroundOpacity = scrollY.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [0, 1],
    extrapolate: 'clamp'
  });

  // Simple scroll handler to update scrollY
  const handleScroll = (event: any) => {
    const y = event.nativeEvent?.contentOffset?.y ?? 0;
    scrollY.setValue(y);
  };

  useEffect(() => {
    // Initial animation
    Animated.parallel([
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideUp, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    ]).start();

    loadProduct();
    checkWishlistStatus();
  }, [productId]);

  const checkWishlistStatus = async () => {
    const inWishlist = await isInWishlist(productId);
    setIsFavorite(inWishlist);
  };

  const loadProduct = async () => {
    try {
      setLoading(true);
      setImageLoaded(false);
      setLoadingImages(new Set());
      
      console.log('Loading product with ID:', productId);
      const response = await api.get(`/products/${productId}`);
      console.log('Product detail response:', response.data);
      
      if (response.data.success && response.data.data) {
        const normalizedProduct = normalizeProductImages(response.data.data) as Product;
        setProduct(normalizedProduct);
        
        // Animation when product loads
        Animated.spring(imageScale, {
          toValue: 1,
          tension: 150,
          friction: 8,
          useNativeDriver: true,
        }).start();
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
    
    try {
      setAddingToCart(true);
      
      // Button animation
      Animated.sequence([
        Animated.timing(buttonScale, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(buttonScale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
      
      await api.post('/cart/add', { product_id: product.id, quantity: selectedQuantity });
      
      // Success animation
      Animated.parallel([
        Animated.timing(imageScale, {
          toValue: 1.05,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(imageScale, {
          toValue: 1,
          duration: 300,
          delay: 300,
          useNativeDriver: true,
        }),
      ]).start();
      
      Alert.alert(
        '🎉 Success!',
        `${selectedQuantity} ${selectedQuantity === 1 ? 'item' : 'items'} of ${product.name} added to cart!`,
        [
          {
            text: 'Continue Shopping',
            style: 'default'
          },
          {
            text: 'View Cart',
            onPress: () => onAddToCart(product.id),
            style: 'cancel'
          }
        ]
      );
      
      onAddToCart(product.id);
    } catch (error: any) {
      console.error('Failed to add to cart:', error);
      
      let errorMessage = 'Failed to add to cart';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      if (errorMessage.toLowerCase().includes('stock')) {
        Alert.alert(
          '⚠️ Out of Stock',
          'Sorry, this product is currently out of stock or has insufficient quantity available.',
          [{ text: 'OK', style: 'default' }]
        );
      } else if (errorMessage.toLowerCase().includes('unauthorized')) {
        Alert.alert(
          '🔐 Login Required',
          'Please log in to add items to your cart.',
          [{ text: 'OK', style: 'default' }]
        );
      } else {
        Alert.alert('❌ Error', errorMessage);
      }
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product) return;
    
    try {
      setBuyingNow(true);
      
      // Button animation
      Animated.sequence([
        Animated.timing(buttonScale, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(buttonScale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
      
      await api.post('/cart/add', { product_id: product.id, quantity: selectedQuantity });
      
      console.log('Product added to cart, navigating to checkout');
      onCheckout();
      
      setTimeout(() => {
        Alert.alert(
          '🚀 Order Started!',
          `${product.name} added to cart. You're now in checkout.`,
          [{ text: 'OK', style: 'default' }]
        );
      }, 500);
      
    } catch (error: any) {
      console.error('Buy Now error:', error);
      
      let errorMessage = 'Failed to process order';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      if (errorMessage.toLowerCase().includes('stock')) {
        Alert.alert(
          '⚠️ Out of Stock',
          'Sorry, this product is currently out of stock or has insufficient quantity available. Please try a smaller quantity or check back later.',
          [{ text: 'OK', style: 'default' }]
        );
      } else if (errorMessage.toLowerCase().includes('unauthorized')) {
        Alert.alert(
          '🔐 Login Required',
          'Please log in to purchase this product.',
          [{ text: 'OK', style: 'default' }]
        );
      } else {
        Alert.alert('❌ Error', errorMessage);
      }
    } finally {
      setBuyingNow(false);
    }
  };

  const handleShare = async () => {
    if (!product) return;
    
    try {
      await Share.share({
        message: `🌟 Check out ${product.name} - ₱${typeof product.price === 'number' ? product.price.toFixed(2) : typeof product.price === 'string' ? parseFloat(product.price).toFixed(2) : '0.00'}\n\nAuthentic Yakan craftsmanship!`,
        url: `https://yakan-app.com/product/${product.id}`,
        title: `✨ ${product.name} | Yakan Crafts`,
      });
    } catch (error) {
      // Share cancelled or failed
    }
  };

  const toggleFavorite = async () => {
    if (!product) return;
    
    const newFavoriteState = !isFavorite;
    setIsFavorite(newFavoriteState);
    
    // Heart animation
    Animated.sequence([
      Animated.timing(imageScale, {
        toValue: 1.1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(imageScale, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
    
    if (newFavoriteState) {
      const success = await addToWishlist(product.id);
      if (success) {
        Alert.alert('❤️ Added to Wishlist', `${product.name} has been added to your wishlist`);
      } else {
        setIsFavorite(false);
        Alert.alert('❌ Error', 'Failed to add to wishlist');
      }
    } else {
      const success = await removeFromWishlist(product.id);
      if (success) {
        Alert.alert('💔 Removed', `${product.name} has been removed from your wishlist`);
      } else {
        setIsFavorite(true);
        Alert.alert('❌ Error', 'Failed to remove from wishlist');
      }
    }
  };

  const renderImageGallery = () => {
    if (!product) return null;
    
    const images = [
      product.image,
      // Add more images if available in the future
    ].filter(Boolean);

    return (
      <Animated.View 
        style={[
          styles.imageSection,
          {
            transform: [
              { scale: imageScale },
              { translateY: imageTranslateY }
            ]
          }
        ]}
      >
        <LinearGradient
          colors={['#f8fafc', '#ffffff']}
          style={styles.imageBackground}
        >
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
            {images.length > 0 ? images.map((image, index) => (
              <View key={index} style={styles.imageWrapper}>
                <View style={styles.imageBlur}>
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
                        setImageLoaded(false);
                      }}
                      onLoadStart={() => {
                        setLoadingImages(prev => new Set(prev).add(index));
                      }}
                    />
                    
                    {loadingImages.has(index) && (
                      <View style={styles.imageLoadingOverlay}>
                        <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
                        <Text style={styles.imageLoadingText}>Loading image...</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            )) : (
              <View style={styles.imageWrapper}>
                <LinearGradient
                  colors={['#f1f5f9', '#e2e8f0']}
                  style={styles.noImageGradient}
                >
                  <View style={styles.noImageContainer}>
                    <Ionicons name="image-outline" size={60} color={ModernDesignSystem.colors.neutral[400]} />
                    <Text style={styles.noImageText}>Product Image</Text>
                    <Text style={styles.noImageSubtext}>Coming soon</Text>
                  </View>
                </LinearGradient>
              </View>
            )}
          </ScrollView>
          
          {/* Image Navigation Dots */}
          {images.length > 1 && (
            <View style={styles.imageDotsContainer}>
              {images.map((_, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.imageDot,
                    selectedImageIndex === index && styles.imageDotActive
                  ]}
                  onPress={() => {
                    setSelectedImageIndex(index);
                  }}
                />
              ))}
            </View>
          )}
          
          {/* Image Overlay Buttons */}
          <View style={styles.imageOverlayButtons}>
            <TouchableOpacity 
              style={styles.overlayButton}
              onPress={toggleFavorite}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={isFavorite ? ['#ff4757', '#ff6b81'] : ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.7)']}
                style={styles.overlayButtonGradient}
              >
                <Ionicons 
                  name={isFavorite ? "heart" : "heart-outline"} 
                  size={20} 
                  color={isFavorite ? "white" : ModernDesignSystem.colors.neutral[700]} 
                />
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.overlayButton}
              onPress={handleShare}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.7)']}
                style={styles.overlayButtonGradient}
              >
                <Ionicons name="share-outline" size={20} color={ModernDesignSystem.colors.neutral[700]} />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  };

  const renderProductHeader = () => {
    if (!product) return null;

    return (
      <Animated.View 
        style={[
          styles.productHeaderSection,
          {
            opacity: fadeIn,
            transform: [{ translateY: slideUp }]
          }
        ]}
      >
        <LinearGradient
          colors={['#ffffff', '#f8fafc']}
          style={styles.headerGradient}
        >
          <View style={styles.titleRow}>
            <View style={styles.titleContainer}>
              <Text style={styles.productBrand}>Yakan Crafts</Text>
              <Text style={styles.productName}>{product.name}</Text>
            </View>
            
            <TouchableOpacity 
              style={styles.priceBadge}
              activeOpacity={0.8}
            >
              <Text style={styles.priceBadgeText}>Best Seller</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.ratingRow}>
            <View style={styles.ratingContainer}>
              <View style={styles.starsContainer}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Ionicons name="star" size={16} color="#FFD700" />
                <Ionicons name="star" size={16} color="#FFD700" />
                <Ionicons name="star" size={16} color="#FFD700" />
                <Ionicons name="star-half" size={16} color="#FFD700" />
              </View>
              <Text style={styles.ratingText}>4.5</Text>
              <Text style={styles.reviewCount}>(128 reviews)</Text>
            </View>
            
            <View style={styles.stockStatus}>
              {product.stock && product.stock > 0 ? (
                <View style={[styles.stockIndicator, product.stock < 5 && styles.stockIndicatorLow]}>
                  <Ionicons 
                    name={product.stock < 5 ? "alert-circle-outline" : "checkmark-circle-outline"} 
                    size={16} 
                    color="white" 
                  />
                  <Text style={styles.stockText}>
                    {product.stock < 5 ? `Only ${product.stock} left` : 'In Stock'}
                  </Text>
                </View>
              ) : (
                <View style={[styles.stockIndicator, styles.stockIndicatorOut]}>
                  <Ionicons name="close-circle-outline" size={16} color="white" />
                  <Text style={styles.stockText}>Out of Stock</Text>
                </View>
              )}
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  };

  const renderPriceSection = () => {
    if (!product) return null;

    return (
      <Animated.View 
        style={[
          styles.priceSection,
          {
            opacity: fadeIn,
            transform: [{ translateY: slideUp }]
          }
        ]}
      >
        <LinearGradient
          colors={[ModernDesignSystem.colors.primary[50], '#f8fafc']}
          style={styles.priceGradient}
        >
          <View style={styles.priceRow}>
            <View>
              <Text style={styles.priceLabel}>Total Price</Text>
              <Text style={styles.price}>
                ₱{(typeof product.price === 'number' ? product.price : parseFloat(product.price || '0')) * selectedQuantity}
              </Text>
              <Text style={styles.priceSubtext}>
                ₱{typeof product.price === 'number' ? product.price.toFixed(2) : typeof product.price === 'string' ? parseFloat(product.price).toFixed(2) : '0.00'} × {selectedQuantity} {selectedQuantity === 1 ? 'item' : 'items'}
              </Text>
            </View>
            
            {product.originalPrice && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>
                  Save ₱{(product.originalPrice - (typeof product.price === 'number' ? product.price : parseFloat(product.price || '0'))).toFixed(2)}
                </Text>
              </View>
            )}
          </View>
        </LinearGradient>
      </Animated.View>
    );
  };

  const renderCustomizationOptions = () => {
    const sizes = ['XS', 'S', 'M', 'L', 'XL'];
    const colors = ['#dc2626', '#0284c7', '#059669', '#7c3aed', '#f59e0b'];

    return (
      <Animated.View 
        style={[
          styles.customizationSection,
          {
            opacity: fadeIn,
            transform: [{ translateY: slideUp }]
          }
        ]}
      >
        <View style={styles.sectionHeader}>
          <MaterialIcons name="palette" size={24} color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.sectionTitle}>Customize Your Product</Text>
        </View>
        
        <View style={styles.customizationOptions}>
          {/* Size Selection */}
          <View style={styles.optionGroup}>
            <Text style={styles.optionLabel}>Size</Text>
            <View style={styles.sizeGrid}>
              {sizes.map(size => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.sizeButton,
                    selectedSize === size && styles.sizeButtonSelected
                  ]}
                  onPress={() => setSelectedSize(size)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.sizeText,
                    selectedSize === size && styles.sizeTextSelected
                  ]}>
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          {/* Color Selection */}
          <View style={styles.optionGroup}>
            <Text style={styles.optionLabel}>Color</Text>
            <View style={styles.colorGrid}>
              {colors.map((color, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.colorButton,
                    { backgroundColor: color },
                    selectedColor === color && styles.colorButtonSelected
                  ]}
                  onPress={() => setSelectedColor(color)}
                  activeOpacity={0.7}
                >
                  {selectedColor === color && (
                    <Ionicons name="checkmark" size={16} color="white" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderQuantitySelector = () => {
    return (
      <Animated.View 
        style={[
          styles.quantitySection,
          {
            opacity: fadeIn,
            transform: [{ translateY: slideUp }]
          }
        ]}
      >
        <View style={styles.sectionHeader}>
          <MaterialIcons name="numbers" size={24} color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.sectionTitle}>Quantity</Text>
        </View>
        
        <View style={styles.quantityContainer}>
          <TouchableOpacity 
            style={styles.quantityButton}
            onPress={() => setSelectedQuantity(Math.max(1, selectedQuantity - 1))}
            activeOpacity={0.7}
          >
            <Ionicons name="remove-outline" size={24} color={ModernDesignSystem.colors.neutral[700]} />
          </TouchableOpacity>
          
          <View style={styles.quantityDisplay}>
            <Text style={styles.quantityText}>{selectedQuantity}</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.quantityButton}
            onPress={() => setSelectedQuantity(selectedQuantity + 1)}
            activeOpacity={0.7}
          >
            <Ionicons name="add-outline" size={24} color={ModernDesignSystem.colors.neutral[700]} />
          </TouchableOpacity>
          
          <View style={styles.quantityInfo}>
            <Text style={styles.quantityInfoText}>
              {product?.stock ? `${product.stock} available` : 'Stock limited'}
            </Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderActionButtons = () => {
    const isOutOfStock = !product?.stock || product.stock <= 0;
    
    return (
      <Animated.View 
        style={[
          styles.actionButtonsSection,
          {
            opacity: fadeIn,
            transform: [{ translateY: slideUp }]
          }
        ]}
      >
        <View style={styles.buttonsContainer}>
          <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
            <TouchableOpacity 
              style={[
                styles.cartButton,
                (addingToCart || isOutOfStock) && styles.buttonDisabled
              ]}
              onPress={handleAddToCart}
              disabled={addingToCart || isOutOfStock}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isOutOfStock ? 
                  ['#94a3b8', '#64748b'] : 
                  [ModernDesignSystem.colors.primary[500], ModernDesignSystem.colors.primary[600]]
                }
                style={styles.buttonGradient}
              >
                {addingToCart ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <View style={styles.buttonContent}>
                    <Ionicons 
                      name={isOutOfStock ? "cart-outline" : "cart"} 
                      size={22} 
                      color="white" 
                    />
                    <Text style={styles.buttonText}>
                      {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                    </Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
          
          <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
            <TouchableOpacity 
              style={[
                styles.buyButton,
                (buyingNow || isOutOfStock) && styles.buttonDisabled
              ]}
              onPress={handleBuyNow}
              disabled={buyingNow || isOutOfStock}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isOutOfStock ? 
                  ['#94a3b8', '#64748b'] : 
                  ['#059669', '#10b981']
                }
                style={styles.buttonGradient}
              >
                {buyingNow ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <View style={styles.buttonContent}>
                    <Ionicons 
                      name={isOutOfStock ? "flash-off-outline" : "flash"} 
                      size={22} 
                      color="white" 
                    />
                    <Text style={styles.buttonText}>
                      {isOutOfStock ? 'Unavailable' : 'Buy Now'}
                    </Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
        
        {isOutOfStock && (
          <View style={styles.notifyContainer}>
            <Ionicons name="notifications-outline" size={16} color={ModernDesignSystem.colors.primary[500]} />
            <Text style={styles.notifyText}>Notify me when available</Text>
          </View>
        )}
      </Animated.View>
    );
  };

  const renderTabs = () => {
    const tabs = [
      { id: 'description', icon: 'document-text-outline', label: 'Details' },
      { id: 'reviews', icon: 'star-outline', label: 'Reviews' },
      { id: 'shipping', icon: 'cube-outline', label: 'Shipping' },
      { id: 'specs', icon: 'information-circle-outline', label: 'Specs' },
    ];

    return (
      <Animated.View 
        style={[
          styles.tabsSection,
          {
            opacity: fadeIn,
            transform: [{ translateY: slideUp }]
          }
        ]}
      >
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}
        >
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tabButton,
                activeTab === tab.id && styles.tabButtonActive
              ]}
              onPress={() => setActiveTab(tab.id as any)}
              activeOpacity={0.7}
            >
              <Ionicons 
                name={tab.icon as any} 
                size={20} 
                color={activeTab === tab.id ? 'white' : ModernDesignSystem.colors.neutral[600]} 
              />
              <Text style={[
                styles.tabText,
                activeTab === tab.id && styles.tabTextActive
              ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>
    );
  };

  const renderTabContent = () => {
    if (!product) return null;

    const renderDescription = () => (
      <View style={styles.tabContent}>
        <Text style={styles.descriptionText}>
          {product.description || 'No description available for this product.'}
          {!showFullDescription && (product.description || '').length > 200 && '...'}
        </Text>
        
        {(product.description || '').length > 200 && (
          <TouchableOpacity 
            style={styles.readMoreButton}
            onPress={() => setShowFullDescription(!showFullDescription)}
            activeOpacity={0.7}
          >
            <Text style={styles.readMoreText}>
              {showFullDescription ? 'Show Less' : 'Read More'}
            </Text>
            <Ionicons 
              name={showFullDescription ? "chevron-up" : "chevron-down"} 
              size={16} 
              color={ModernDesignSystem.colors.primary[500]} 
            />
          </TouchableOpacity>
        )}
        
        <View style={styles.featuresGrid}>
          {[
            { icon: 'shield-checkmark-outline', label: 'Premium Quality', color: '#059669' },
            { icon: 'hand-left-outline', label: 'Handcrafted', color: '#7c3aed' },
            { icon: 'color-palette-outline', label: 'Authentic Design', color: '#dc2626' },
            { icon: 'time-outline', label: 'Made to Order', color: '#f59e0b' },
          ].map((feature, index) => (
            <View key={index} style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: `${feature.color}15` }]}>
                <Ionicons name={feature.icon as any} size={24} color={feature.color} />
              </View>
              <Text style={styles.featureLabel}>{feature.label}</Text>
            </View>
          ))}
        </View>
      </View>
    );

    const renderReviews = () => (
      <View style={styles.tabContent}>
        <View style={styles.reviewsSummary}>
          <Text style={styles.overallRating}>4.5</Text>
          <View style={styles.ratingDetails}>
            <View style={styles.starsLarge}>
              <Ionicons name="star" size={24} color="#FFD700" />
              <Ionicons name="star" size={24} color="#FFD700" />
              <Ionicons name="star" size={24} color="#FFD700" />
              <Ionicons name="star" size={24} color="#FFD700" />
              <Ionicons name="star-half" size={24} color="#FFD700" />
            </View>
            <Text style={styles.totalReviews}>128 reviews</Text>
          </View>
        </View>
        
        <TouchableOpacity 
          style={styles.viewAllReviewsButton}
          onPress={() => setShowReviewScreen(true)}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={[ModernDesignSystem.colors.primary[50], '#f8fafc']}
            style={styles.viewAllReviewsGradient}
          >
            <Text style={styles.viewAllReviewsText}>View All Reviews</Text>
            <Ionicons name="arrow-forward" size={20} color={ModernDesignSystem.colors.primary[500]} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );

    const renderShipping = () => (
      <View style={styles.tabContent}>
        {[
          {
            icon: 'rocket-outline',
            title: 'Express Shipping',
            time: '1-2 business days',
            price: '₱50',
            color: '#7c3aed'
          },
          {
            icon: 'car-outline',
            title: 'Standard Shipping',
            time: '3-5 business days',
            price: 'Free',
            color: '#059669'
          },
          {
            icon: 'location-outline',
            title: 'Nationwide Coverage',
            details: 'Available across Philippines',
            color: '#0284c7'
          }
        ].map((item, index) => (
          <View key={index} style={styles.shippingCard}>
            <View style={[styles.shippingIcon, { backgroundColor: `${item.color}15` }]}>
              <Ionicons name={item.icon as any} size={24} color={item.color} />
            </View>
            <View style={styles.shippingInfo}>
              <Text style={styles.shippingTitle}>{item.title}</Text>
              {item.time && (
                <Text style={styles.shippingDetails}>
                  {item.time} • {item.price}
                </Text>
              )}
              {item.details && (
                <Text style={styles.shippingDetails}>{item.details}</Text>
              )}
            </View>
          </View>
        ))}
      </View>
    );

    switch (activeTab) {
      case 'description':
        return renderDescription();
      case 'reviews':
        return renderReviews();
      case 'shipping':
        return renderShipping();
      default:
        return renderDescription();
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <LinearGradient
          colors={['#ffffff', '#f8fafc']}
          style={styles.loadingContainer}
        >
          <ActivityIndicator size="large" color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.loadingText}>Loading Product Details</Text>
          <Text style={styles.loadingSubtext}>Discovering the beauty of Yakan craftsmanship</Text>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <LinearGradient
          colors={['#ffffff', '#f8fafc']}
          style={styles.errorContainer}
        >
          <Ionicons name="cube-outline" size={80} color={ModernDesignSystem.colors.neutral[400]} />
          <Text style={styles.errorTitle}>Product Not Found</Text>
          <Text style={styles.errorMessage}>The product you're looking for doesn't exist or has been removed.</Text>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={onBack}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back-outline" size={20} color="white" />
            <Text style={styles.backButtonText}>Back to Products</Text>
          </TouchableOpacity>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Animated Header */}
      <Animated.View 
        style={[
          styles.animatedHeader,
          {
            transform: [{ translateY: headerTranslateY }],
            opacity: headerBackgroundOpacity
          }
        ]}
      >
        <View style={styles.headerBlur}>
          <View style={styles.headerContent}>
            <TouchableOpacity 
              style={styles.headerBackButton}
              onPress={onBack}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={24} color={ModernDesignSystem.colors.neutral[700]} />
            </TouchableOpacity>
            
            <Text style={styles.headerTitle} numberOfLines={1}>
              {product.name}
            </Text>
            
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={styles.headerActionButton}
                onPress={toggleFavorite}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name={isFavorite ? "heart" : "heart-outline"} 
                  size={22} 
                  color={isFavorite ? "#ff4757" : ModernDesignSystem.colors.neutral[700]} 
                />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.headerActionButton}
                onPress={handleShare}
                activeOpacity={0.7}
              >
                <Ionicons name="share-outline" size={22} color={ModernDesignSystem.colors.neutral[700]} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Animated.View>
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
      >
        {renderImageGallery()}
        {renderProductHeader()}
        {renderPriceSection()}
        {renderCustomizationOptions()}
        {renderQuantitySelector()}
        {renderTabs()}
        {renderTabContent()}
        
        {/* Spacer for bottom buttons */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
      
      {/* Fixed Action Buttons */}
      {renderActionButtons()}
      
      {/* Floating Back Button */}
      <TouchableOpacity 
        style={styles.floatingBackButton}
        onPress={onBack}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.7)']}
          style={styles.floatingBackButtonGradient}
        >
          <Ionicons name="chevron-back" size={24} color={ModernDesignSystem.colors.neutral[700]} />
        </LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default ProductDetailScreen;

const { width: screenWidth } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  animatedHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    height: 100,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    height: 100,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
  },
  headerBlur: {
    flex: 1,
    justifyContent: 'center',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  headerBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
    marginHorizontal: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scrollView: {
    flex: 1,
  },
  imageSection: {
    height: 400,
  },
  imageBackground: {
    flex: 1,
  },
  imageScroll: {
    flex: 1,
  },
  imageWrapper: {
    width: screenWidth,
    height: 400,
  },
  imageBlur: {
    flex: 1,
  },
  imageInnerWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productImage: {
    width: screenWidth,
    height: 400,
    resizeMode: 'contain',
  },
  imageLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  imageLoadingText: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 12,
  },
  noImageGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noImageContainer: {
    alignItems: 'center',
  },
  noImageText: {
    fontSize: 16,
    color: '#475569',
    fontWeight: '600',
    marginTop: 12,
  },
  noImageSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  imageDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
  },
  imageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 4,
  },
  imageDotActive: {
    width: 24,
    backgroundColor: '#ffffff',
  },
  imageOverlayButtons: {
    position: 'absolute',
    top: 20,
    right: 20,
    flexDirection: 'row',
    gap: 8,
  },
  overlayButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  overlayButtonGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productHeaderSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerGradient: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
  },
  productBrand: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 4,
  },
  productName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    lineHeight: 30,
  },
  priceBadge: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  priceBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  reviewCount: {
    fontSize: 14,
    color: '#64748b',
  },
  stockStatus: {
    alignItems: 'flex-end',
  },
  stockIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#10b981',
  },
  stockIndicatorLow: {
    backgroundColor: '#f59e0b',
  },
  stockIndicatorOut: {
    backgroundColor: '#ef4444',
  },
  stockText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  priceSection: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  priceGradient: {
    borderRadius: 16,
    padding: 20,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  price: {
    fontSize: 32,
    fontWeight: '800',
    color: ModernDesignSystem.colors.primary[600],
    marginTop: 4,
  },
  priceSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 2,
  },
  discountBadge: {
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  discountText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  customizationSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  customizationOptions: {
    gap: 20,
  },
  optionGroup: {
    gap: 12,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
  },
  sizeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sizeButton: {
    width: 50,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  sizeButtonSelected: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    borderColor: ModernDesignSystem.colors.primary[500],
  },
  sizeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  sizeTextSelected: {
    color: 'white',
  },
  colorGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  colorButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorButtonSelected: {
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  quantitySection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantityButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  quantityDisplay: {
    width: 60,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  quantityInfo: {
    flex: 1,
  },
  quantityInfoText: {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
  },
  actionButtonsSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  cartButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buyButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  notifyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  notifyText: {
    fontSize: 14,
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '600',
  },
  tabsSection: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  tabsContainer: {
    paddingRight: 20,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    marginRight: 8,
  },
  tabButtonActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  tabTextActive: {
    color: 'white',
  },
  tabContent: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 24,
  },
  descriptionText: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 24,
  },
  readMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  readMoreText: {
    fontSize: 14,
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '600',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featureCard: {
    width: (screenWidth - 52) / 2,
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  featureIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
  },
  reviewsSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    padding: 20,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
  },
  overallRating: {
    fontSize: 48,
    fontWeight: '800',
    color: '#1e293b',
  },
  ratingDetails: {
    flex: 1,
  },
  starsLarge: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 4,
  },
  totalReviews: {
    fontSize: 14,
    color: '#64748b',
  },
  viewAllReviewsButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  viewAllReviewsGradient: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewAllReviewsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  shippingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  shippingIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shippingInfo: {
    flex: 1,
  },
  shippingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  shippingDetails: {
    fontSize: 14,
    color: '#64748b',
  },
  bottomSpacer: {
    height: 120,
  },
  floatingBackButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    zIndex: 101,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  floatingBackButtonGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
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
    textAlign: 'center',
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
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: ModernDesignSystem.colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});