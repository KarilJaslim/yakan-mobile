import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Image, ImageSourcePropType, ImageStyle, ViewStyle } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { FlatList, FlatListProps } from 'react-native';

interface CachedImage {
  uri: string;
  localPath?: string;
  timestamp: number;
  size: number;
  lastAccessed: number;
}

interface CacheStats {
  totalSize: number;
  itemCount: number;
  oldestItem: number;
  newestItem: number;
}

class ImageCacheManager {
  private static instance: ImageCacheManager;
  private cache: Map<string, CachedImage> = new Map();
  private maxCacheSize: number = 50 * 1024 * 1024; // 50MB
  private maxCacheItems: number = 100;
  private cacheStats: CacheStats = {
    totalSize: 0,
    itemCount: 0,
    oldestItem: 0,
    newestItem: 0,
  };

  static getInstance(): ImageCacheManager {
    if (!ImageCacheManager.instance) {
      ImageCacheManager.instance = new ImageCacheManager();
    }
    return ImageCacheManager.instance;
  }

  async initialize(): Promise<void> {
    try {
      await this.loadCacheMetadata();
      this.cleanupExpiredCache();
    } catch (error) {
      console.error('Failed to initialize image cache:', error);
    }
  }

  private async loadCacheMetadata(): Promise<void> {
    try {
      const cached = await AsyncStorage.getItem('image_cache_metadata');
      if (cached) {
        const cacheData = JSON.parse(cached);
        this.cache = new Map(Object.entries(cacheData.cache || {}));
        this.updateCacheStats();
      }
    } catch (error) {
      console.error('Failed to load cache metadata:', error);
    }
  }

  private async saveCacheMetadata(): Promise<void> {
    try {
      const cacheData = {
        cache: Object.fromEntries(this.cache),
        stats: this.cacheStats,
      };
      await AsyncStorage.setItem('image_cache_metadata', JSON.stringify(cacheData));
    } catch (error) {
      console.error('Failed to save cache metadata:', error);
    }
  }

  private updateCacheStats(): void {
    this.cacheStats = {
      totalSize: 0,
      itemCount: this.cache.size,
      oldestItem: 0,
      newestItem: 0,
    };

    let oldest = Date.now();
    let newest = 0;

    for (const cachedImage of this.cache.values()) {
      this.cacheStats.totalSize += cachedImage.size;
      if (cachedImage.timestamp < oldest) {
        oldest = cachedImage.timestamp;
        this.cacheStats.oldestItem = oldest;
      }
      if (cachedImage.timestamp > newest) {
        newest = cachedImage.timestamp;
        this.cacheStats.newestItem = newest;
      }
    }
  }

  async getCachedImage(uri: string): Promise<string | null> {
    try {
      const cached = this.cache.get(uri);
      
      if (cached) {
        // Update last accessed time
        cached.lastAccessed = Date.now();
        await this.saveCacheMetadata();
        
        if (cached.localPath) {
          return cached.localPath;
        }
      }
      
      return null;
    } catch (error) {
      console.error('Failed to get cached image:', error);
      return null;
    }
  }

  async cacheImage(uri: string, localPath: string, size: number): Promise<void> {
    try {
      // Check if we need to make space
      await this.ensureCacheSpace(size);

      const cachedImage: CachedImage = {
        uri,
        localPath,
        timestamp: Date.now(),
        size,
        lastAccessed: Date.now(),
      };

      this.cache.set(uri, cachedImage);
      this.updateCacheStats();
      await this.saveCacheMetadata();
    } catch (error) {
      console.error('Failed to cache image:', error);
    }
  }

  private async ensureCacheSpace(requiredSize: number): Promise<void> {
    const currentSize = this.cacheStats.totalSize;
    
    if (currentSize + requiredSize <= this.maxCacheSize && 
        this.cache.size < this.maxCacheItems) {
      return; // Enough space available
    }

    // Sort by last accessed time (LRU)
    const sortedItems = Array.from(this.cache.entries())
      .sort(([, a], [, b]) => a.lastAccessed - b.lastAccessed);

    let freedSpace = 0;
    let removedItems = 0;

    for (const [uri, cachedImage] of sortedItems) {
      if (currentSize - freedSpace + requiredSize <= this.maxCacheSize &&
          this.cache.size - removedItems < this.maxCacheItems) {
        break;
      }

      // Remove old item
      this.cache.delete(uri);
      freedSpace += cachedImage.size;
      removedItems++;

      // Optionally delete the actual file (platform-specific)
      await this.deleteLocalFile(cachedImage.localPath);
    }

    this.updateCacheStats();
    await this.saveCacheMetadata();
  }

  private async deleteLocalFile(localPath?: string): Promise<void> {
    if (!localPath) return;

    try {
      // Platform-specific file deletion would go here
      // This would require additional native modules
    } catch (error) {
      console.error('Failed to delete local file:', error);
    }
  }

  async cleanupExpiredCache(): Promise<void> {
    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    let removedItems = 0;

    for (const [uri, cachedImage] of this.cache.entries()) {
      if (now - cachedImage.timestamp > maxAge) {
        this.cache.delete(uri);
        await this.deleteLocalFile(cachedImage.localPath);
        removedItems++;
      }
    }

    if (removedItems > 0) {
      this.updateCacheStats();
      await this.saveCacheMetadata();
    }
  }

  async clearCache(): Promise<void> {
    try {
      // Delete all local files
      for (const cachedImage of this.cache.values()) {
        await this.deleteLocalFile(cachedImage.localPath);
      }

      // Clear cache
      this.cache.clear();
      this.updateCacheStats();
      await this.saveCacheMetadata();
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  getCacheStats(): CacheStats {
    return { ...this.cacheStats };
  }

  async preloadImages(uris: string[]): Promise<void> {
    const promises = uris.map(uri => this.preloadImage(uri));
    await Promise.allSettled(promises);
  }

  private async preloadImage(uri: string): Promise<void> {
    try {
      // Check if already cached
      if (this.cache.has(uri)) {
        return;
      }

      // Preload the image using React Native's Image component
      return new Promise((resolve, reject) => {
        Image.prefetch(uri)
          .then(() => {
            // Image is now cached by the system
            resolve();
          })
          .catch((error) => {
            console.warn('Failed to preload image:', uri, error);
            reject(error);
          });
      });
    } catch (error) {
      console.error('Failed to preload image:', error);
    }
  }
}

// Lazy loading image component
interface LazyImageProps {
  uri: string;
  style?: ViewStyle;
  placeholder?: React.ReactNode;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
  onError?: (error: any) => void;
  fadeDuration?: number;
  blurRadius?: number;
}

const lazyImageStyles = StyleSheet.create({
  container: {
    // Container inherits all styles from the style prop
  },
  placeholder: {
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loader: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -12 }, { translateY: -12 }],
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 8,
  },
});

export const LazyImage: React.FC<LazyImageProps> = ({
  uri,
  style,
  placeholder,
  onLoadStart,
  onLoadEnd,
  onError,
  fadeDuration = 300,
  blurRadius = 0,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const [imageSource, setImageSource] = useState<ImageSourcePropType | null>(null);
  const cacheManager = ImageCacheManager.getInstance();

  useEffect(() => {
    setIsInView(true);
  }, []);

  useEffect(() => {
    if (isInView && uri) {
      loadImage();
    }
  }, [isInView, uri]);

  const loadImage = async () => {
    try {
      onLoadStart?.();
      const cachedPath = await cacheManager.getCachedImage(uri);
      
      if (cachedPath) {
        setImageSource({ uri: cachedPath });
        setIsLoading(false);
        onLoadEnd?.();
        return;
      }

      setImageSource({ uri });
    } catch (error) {
      console.error('Failed to load image:', error);
      onError?.(error);
    } finally {
      setIsLoading(false);
      onLoadEnd?.();
    }
  };

  const handleLoad = () => {
    setIsLoading(false);
    onLoadEnd?.();
  };

  const handleError = (error: any) => {
    setIsLoading(false);
    onError?.(error);
  };

  const containerStyle = [
    lazyImageStyles.container,
    style
  ];

  return React.createElement(
    View,
    { style: containerStyle },
    !isInView && React.createElement(
      View,
      { style: lazyImageStyles.placeholder },
      placeholder
    ),
    isInView && isLoading && React.createElement(
      View,
      { style: lazyImageStyles.placeholder },
      placeholder || React.createElement(ActivityIndicator, { style: lazyImageStyles.loader })
    ),
    isInView && imageSource && React.createElement(
      Image,
      {
        source: imageSource,
        style: lazyImageStyles.image,
        onLoad: handleLoad,
        onError: handleError,
        fadeDuration: fadeDuration,
        blurRadius: blurRadius
      }
    )
  );
};

// Optimized image grid component for pattern catalogs

interface OptimizedImageGridProps {
  data: Array<{ uri: string; id: string }>;
  numColumns?: number;
  itemHeight?: number;
  renderItem: (item: any, index: number) => React.ReactElement | null;
  onEndReachedThreshold?: number;
  onEndReached?: () => void;
}

export const OptimizedImageGrid: React.FC<OptimizedImageGridProps> = ({
  data,
  numColumns = 2,
  itemHeight = 200,
  renderItem,
  onEndReachedThreshold = 0.5,
  onEndReached,
}) => {
  const cacheManager = ImageCacheManager.getInstance();

  useEffect(() => {
    // Preload first few images
    const preloadUris = data.slice(0, 6).map(item => item.uri);
    cacheManager.preloadImages(preloadUris);
  }, [data]);

  const getItemLayout = (_: any, index: number) => ({
    length: itemHeight,
    offset: itemHeight * Math.floor(index / numColumns),
    index,
  });

  const keyExtractor = (item: any) => item.id;

  const renderGridItem = ({ item, index }: { item: any; index: number }) => {
    return renderItem(item, index);
  };

  return React.createElement(
    FlatList,
    {
      data: data,
      numColumns: numColumns,
      getItemLayout: getItemLayout,
      keyExtractor: keyExtractor,
      renderItem: renderGridItem,
      onEndReached: onEndReached,
      onEndReachedThreshold: onEndReachedThreshold,
      removeClippedSubviews: true,
      maxToRenderPerBatch: 10,
      updateCellsBatchingPeriod: 50,
      initialNumToRender: 6,
      windowSize: 10,
    }
  );
};

// Memory management utilities
export const ImageMemoryManager = {
  async optimizeMemory(): Promise<void> {
    try {
      const cacheManager = ImageCacheManager.getInstance();
      const stats = cacheManager.getCacheStats();
      
      // If cache is too large, clean up old items
      if (stats.totalSize > 40 * 1024 * 1024) { // 40MB
        await cacheManager.cleanupExpiredCache();
      }
      
      // Trigger garbage collection hint (if available)
      if (global.gc) {
        global.gc();
      }
    } catch (error) {
      console.error('Failed to optimize memory:', error);
    }
  },

  async preloadCriticalImages(uris: string[]): Promise<void> {
    const cacheManager = ImageCacheManager.getInstance();
    
    // Prioritize critical images (first few)
    const criticalUris = uris.slice(0, 3);
    await cacheManager.preloadImages(criticalUris);
    
    // Preload remaining images in background
    setTimeout(() => {
      const remainingUris = uris.slice(3);
      cacheManager.preloadImages(remainingUris);
    }, 1000);
  },
};

// Performance monitoring
export const ImagePerformanceMonitor = {
  logCacheStats(): void {
    const cacheManager = ImageCacheManager.getInstance();
    const stats = cacheManager.getCacheStats();
    
    console.log('Image Cache Stats:', {
      totalSize: `${(stats.totalSize / 1024 / 1024).toFixed(2)}MB`,
      itemCount: stats.itemCount,
      oldestItem: new Date(stats.oldestItem).toLocaleDateString(),
      newestItem: new Date(stats.newestItem).toLocaleDateString(),
    });
  },

  async checkCacheHealth(): Promise<boolean> {
    const cacheManager = ImageCacheManager.getInstance();
    const stats = cacheManager.getCacheStats();
    
    // Check if cache is healthy
    const isHealthy = stats.totalSize < 50 * 1024 * 1024 && stats.itemCount < 100;
    
    if (!isHealthy) {
      console.warn('Image cache health check failed:', stats);
    }
    
    return isHealthy;
  },
};

export default ImageCacheManager;
