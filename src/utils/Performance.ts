import { Platform } from 'react-native';
import ImageCacheManager from './ImageCache';

// Type declaration for performance.memory
declare global {
  interface Performance {
    memory?: {
      usedJSHeapSize: number;
      totalJSHeapSize: number;
      jsHeapSizeLimit: number;
    };
  }
}

// Performance monitoring and optimization utilities
export class PerformanceManager {
  private static metrics: Record<string, number> = {};
  private static timers: Record<string, number> = {};

  // Start timing an operation
  static startTimer(operation: string): void {
    this.timers[operation] = Date.now();
  }

  // End timing an operation and log the result
  static endTimer(operation: string): number {
    const startTime = this.timers[operation];
    if (startTime) {
      const duration = Date.now() - startTime;
      this.metrics[operation] = duration;
      console.log(`⏱️ ${operation}: ${duration}ms`);
      delete this.timers[operation];
      return duration;
    }
    return 0;
  }

  // Get performance metrics
  static getMetrics(): Record<string, number> {
    return { ...this.metrics };
  }

  // Clear all metrics
  static clearMetrics(): void {
    this.metrics = {};
    this.timers = {};
  }

  // Monitor memory usage (if available)
  static getMemoryInfo(): any {
    if (Platform.OS === 'web' && 'memory' in performance && performance.memory) {
      return {
        used: performance.memory.usedJSHeapSize,
        total: performance.memory.totalJSHeapSize,
        limit: performance.memory.jsHeapSizeLimit,
      };
    }
    return null;
  }

  // Optimize app performance
  static async optimizePerformance(): Promise<void> {
    console.log('🚀 Optimizing app performance...');
    
    try {
      // Clear image cache if it's too large
      let cacheManager: any = null;
      try {
        cacheManager = ImageCacheManager.getInstance();
      } catch (error) {
        console.warn('⚠️ ImageCacheManager not available, skipping cache optimization');
        // Continue with other optimizations
      }

      if (cacheManager) {
        const stats = cacheManager.getCacheStats();
        
        if (stats.totalSize > 40 * 1024 * 1024) { // 40MB
          console.log('🧹 Cleaning up image cache...');
          await cacheManager.cleanupExpiredCache();
        }
      }

      // Trigger garbage collection if available
      if (global.gc) {
        global.gc();
        console.log('🗑️ Garbage collection triggered');
      }

      // Log memory info
      const memoryInfo = this.getMemoryInfo();
      if (memoryInfo) {
        console.log('💾 Memory usage:', {
          used: `${(memoryInfo.used / 1024 / 1024).toFixed(2)}MB`,
          total: `${(memoryInfo.total / 1024 / 1024).toFixed(2)}MB`,
        });
      }

    } catch (error) {
      console.warn('⚠️ Performance optimization failed:', error);
    }
  }

  // Debounce function for performance optimization
  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  // Throttle function for performance optimization
  static throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
}

// Bundle optimization utilities
export class BundleOptimizer {
  private static loadedChunks = new Set<string>();

  // Dynamically load a chunk
  static async loadChunk(chunkName: string, loadFunction: () => Promise<any>): Promise<any> {
    if (this.loadedChunks.has(chunkName)) {
      console.log(`📦 Chunk ${chunkName} already loaded`);
      return;
    }

    PerformanceManager.startTimer(`chunk-${chunkName}`);
    
    try {
      const chunk = await loadFunction();
      this.loadedChunks.add(chunkName);
      PerformanceManager.endTimer(`chunk-${chunkName}`);
      console.log(`✅ Chunk ${chunkName} loaded successfully`);
      return chunk;
    } catch (error) {
      PerformanceManager.endTimer(`chunk-${chunkName}`);
      console.error(`❌ Failed to load chunk ${chunkName}:`, error);
      throw error;
    }
  }

  // Preload critical chunks
  static preloadCriticalChunks(): void {
    const criticalChunks = [
      'auth',
      'products',
      'cart',
    ];

    criticalChunks.forEach(chunk => {
      setTimeout(() => {
        console.log(`🔄 Preloading chunk: ${chunk}`);
        // Chunk preloading logic would go here
      }, 100);
    });
  }

  // Get bundle statistics
  static getBundleStats(): {
    loadedChunks: string[];
    totalChunks: number;
    loadPercentage: number;
  } {
    const totalChunks = 10; // Estimate total number of chunks
    const loadedChunks = Array.from(this.loadedChunks);
    const loadPercentage = (loadedChunks.length / totalChunks) * 100;

    return {
      loadedChunks,
      totalChunks,
      loadPercentage,
    };
  }
}

// Render performance optimization
export class RenderOptimizer {
  private static renderCount = 0;
  private static lastRenderTime = 0;

  // Track render performance
  static trackRender(): void {
    this.renderCount++;
    const now = Date.now();
    
    if (now - this.lastRenderTime > 1000) {
      console.log(`🎨 Renders per second: ${this.renderCount}`);
      this.renderCount = 0;
      this.lastRenderTime = now;
    }
  }

  // Optimize component rendering
  static shouldComponentUpdate(
    prevProps: any,
    nextProps: any,
    prevState: any,
    nextState: any
  ): boolean {
    // Simple shallow comparison
    const propsChanged = JSON.stringify(prevProps) !== JSON.stringify(nextProps);
    const stateChanged = JSON.stringify(prevState) !== JSON.stringify(nextState);
    
    return propsChanged || stateChanged;
  }

  // Memoization helper
  static memoize<T extends (...args: any[]) => any>(fn: T): T {
    const cache = new Map();
    
    return ((...args: Parameters<T>) => {
      const key = JSON.stringify(args);
      
      if (cache.has(key)) {
        return cache.get(key);
      }
      
      const result = fn(...args);
      cache.set(key, result);
      return result;
    }) as T;
  }
}

// Network performance optimization
export class NetworkOptimizer {
  private static requestCache = new Map<string, any>();
  private static pendingRequests = new Map<string, Promise<any>>();

  // Cache API responses
  static async cachedFetch(url: string, options: RequestInit = {}): Promise<any> {
    const cacheKey = `${url}-${JSON.stringify(options)}`;
    
    // Return cached response if available and not expired
    if (this.requestCache.has(cacheKey)) {
      console.log(`📋 Cache hit for: ${url}`);
      return this.requestCache.get(cacheKey);
    }

    // Return existing pending request to avoid duplicates
    if (this.pendingRequests.has(cacheKey)) {
      console.log(`⏳ Request in progress for: ${url}`);
      return this.pendingRequests.get(cacheKey);
    }

    // Make new request
    const request = fetch(url, options)
      .then(response => response.json())
      .then(data => {
        // Cache successful responses
        this.requestCache.set(cacheKey, data);
        this.pendingRequests.delete(cacheKey);
        
        // Clear cache after 5 minutes
        setTimeout(() => {
          this.requestCache.delete(cacheKey);
        }, 5 * 60 * 1000);
        
        return data;
      })
      .catch(error => {
        this.pendingRequests.delete(cacheKey);
        throw error;
      });

    this.pendingRequests.set(cacheKey, request);
    return request;
  }

  // Clear request cache
  static clearCache(): void {
    this.requestCache.clear();
    console.log('🧹 Network cache cleared');
  }

  // Get cache statistics
  static getCacheStats(): {
    size: number;
    pendingRequests: number;
  } {
    return {
      size: this.requestCache.size,
      pendingRequests: this.pendingRequests.size,
    };
  }
}

export default PerformanceManager;
