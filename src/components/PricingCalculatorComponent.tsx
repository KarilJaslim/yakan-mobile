import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { CustomOrderRequest, PricingEstimate } from '../services/apiTypes';
import api from '../services/api';

interface PricingCalculatorComponentProps {
  orderData: Partial<CustomOrderRequest>;
  onPriceCalculated?: (estimate: PricingEstimate) => void;
  showBreakdown?: boolean;
  compact?: boolean;
}

interface PricingFactors {
  complexity: 'low' | 'medium' | 'high';
  colors_count: number;
  quantity: number;
  timeline: 'normal' | 'rush';
  pattern_count: number;
  has_design_upload: boolean;
}

const PricingCalculatorComponent: React.FC<PricingCalculatorComponentProps> = ({
  orderData,
  onPriceCalculated,
  showBreakdown = true,
  compact = false,
}) => {
  const [pricingEstimate, setPricingEstimate] = useState<PricingEstimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fadeAnimation] = useState(new Animated.Value(0));

  // Base pricing configuration
  const BASE_PRICE = 1500; // Base price in PHP
  const COMPLEXITY_MULTIPLIERS = {
    low: 1.0,
    medium: 1.3,
    high: 1.6,
  };
  const COLOR_FEES = {
    1: 0,
    2: 100,
    3: 200,
    4: 350,
    5: 500,
  };
  const QUANTITY_DISCOUNTS = {
    1: 0,
    2: 0.05,
    3: 0.10,
    5: 0.15,
    10: 0.20,
  };
  const RUSH_FEE = 0.3; // 30% rush fee
  const PATTERN_FEES = {
    0: 0,
    1: 200,
    2: 350,
    3: 450,
    4: 500,
  };
  const DESIGN_UPLOAD_FEE = 100;

  useEffect(() => {
    calculatePricing();
  }, [orderData]);

  const calculatePricing = async () => {
    setLoading(true);
    setError(null);

    try {
      // First try to get pricing from API
      const response = await api.post('/pricing/estimate', orderData);
      
      if (response.data.success) {
        setPricingEstimate(response.data.data);
        onPriceCalculated?.(response.data.data);
      } else {
        // Fallback to client-side calculation
        const clientEstimate = calculateClientSidePricing();
        setPricingEstimate(clientEstimate);
        onPriceCalculated?.(clientEstimate);
      }
    } catch (apiError) {
      console.log('API pricing failed, using client-side calculation:', apiError);
      // Fallback to client-side calculation
      const clientEstimate = calculateClientSidePricing();
      setPricingEstimate(clientEstimate);
      onPriceCalculated?.(clientEstimate);
    } finally {
      setLoading(false);
      
      // Animate the result
      Animated.timing(fadeAnimation, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  };

  const calculateClientSidePricing = (): PricingEstimate => {
    const factors = analyzePricingFactors();
    
    let basePrice = BASE_PRICE;
    let complexityFee = 0;
    let colorFee = 0;
    let quantityDiscount = 0;
    let rushFee = 0;
    let patternFee = 0;
    let designUploadFee = 0;

    // Calculate complexity fee
    const complexityMultiplier = COMPLEXITY_MULTIPLIERS[factors.complexity];
    complexityFee = basePrice * (complexityMultiplier - 1);

    // Calculate color fee
    colorFee = COLOR_FEES[factors.colors_count as keyof typeof COLOR_FEES] || 500;

    // Calculate quantity discount
    const discountRate = Object.entries(QUANTITY_DISCOUNTS)
      .reverse()
      .find(([threshold]) => factors.quantity >= parseInt(threshold))?.[1] || 0;
    quantityDiscount = basePrice * discountRate;

    // Calculate rush fee if needed
    if (factors.timeline === 'rush') {
      rushFee = basePrice * RUSH_FEE;
    }

    // Calculate pattern fee
    patternFee = PATTERN_FEES[factors.pattern_count as keyof typeof PATTERN_FEES] || 500;

    // Calculate design upload fee
    if (factors.has_design_upload) {
      designUploadFee = DESIGN_UPLOAD_FEE;
    }

    // Calculate total
    let totalPrice = basePrice + complexityFee + colorFee + patternFee + designUploadFee + rushFee;
    totalPrice = totalPrice - quantityDiscount;

    // Determine estimated time based on complexity and quantity
    let estimatedTime = '';
    if (factors.complexity === 'low') {
      estimatedTime = factors.quantity <= 2 ? '2-3 days' : factors.quantity <= 5 ? '4-5 days' : '1-2 weeks';
    } else if (factors.complexity === 'medium') {
      estimatedTime = factors.quantity <= 2 ? '3-4 days' : factors.quantity <= 5 ? '5-7 days' : '2-3 weeks';
    } else {
      estimatedTime = factors.quantity <= 2 ? '4-5 days' : factors.quantity <= 5 ? '1-2 weeks' : '3-4 weeks';
    }

    if (factors.timeline === 'rush') {
      estimatedTime = 'Express: ' + estimatedTime;
    }

    return {
      estimated_price: Math.max(totalPrice, BASE_PRICE), // Ensure minimum price
      breakdown: {
        base_price: basePrice,
        complexity_fee: complexityFee,
        color_fee: colorFee,
        quantity_discount: quantityDiscount,
        rush_fee: rushFee,
      },
      estimated_time: estimatedTime,
      factors,
    };
  };

  const analyzePricingFactors = (): PricingFactors => {
    // Analyze complexity based on specifications
    let complexity: 'low' | 'medium' | 'high' = 'low';
    const specs = orderData.specifications || '';
    const specsLength = specs.length;
    
    if (specsLength < 50) {
      complexity = 'low';
    } else if (specsLength < 200) {
      complexity = 'medium';
    } else {
      complexity = 'high';
    }

    // Count colors
    const colors = [
      orderData.primary_color,
      orderData.secondary_color,
      orderData.accent_color,
    ].filter(Boolean).length;

    // Determine timeline
    const timeline: 'normal' | 'rush' = 'normal'; // Could be determined from expected_date

    // Count patterns
    const patternCount = orderData.patterns?.length || 0;

    // Check for design upload
    const hasDesignUpload = !!orderData.design_upload;

    return {
      complexity,
      colors_count: colors,
      quantity: orderData.quantity || 1,
      timeline,
      pattern_count: patternCount,
      has_design_upload: hasDesignUpload,
    };
  };

  const renderCompactView = () => (
    <Animated.View style={[styles.compactContainer, { opacity: fadeAnimation }]}>
      {loading ? (
        <View style={styles.compactLoading}>
          <ActivityIndicator size="small" color="#e74c3c" />
          <Text style={styles.compactLoadingText}>Calculating...</Text>
        </View>
      ) : pricingEstimate ? (
        <View style={styles.compactContent}>
          <View style={styles.compactPriceRow}>
            <Text style={styles.compactLabel}>Estimated Price:</Text>
            <Text style={styles.compactPrice}>₱{pricingEstimate.estimated_price.toFixed(2)}</Text>
          </View>
          <Text style={styles.compactTime}>{pricingEstimate.estimated_time}</Text>
        </View>
      ) : (
        <Text style={styles.compactError}>Unable to calculate price</Text>
      )}
    </Animated.View>
  );

  const renderDetailedView = () => (
    <Animated.View style={[styles.container, { opacity: fadeAnimation }]}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#e74c3c" />
          <Text style={styles.loadingText}>Calculating price estimate...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : pricingEstimate ? (
        <ScrollView style={styles.content}>
          <View style={styles.priceSection}>
            <Text style={styles.priceLabel}>Estimated Price</Text>
            <Text style={styles.price}>₱{pricingEstimate.estimated_price.toFixed(2)}</Text>
            <Text style={styles.estimatedTime}>Estimated Time: {pricingEstimate.estimated_time}</Text>
          </View>

          {showBreakdown && (
            <View style={styles.breakdownSection}>
              <Text style={styles.breakdownTitle}>Price Breakdown</Text>
              
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Base Price</Text>
                <Text style={styles.breakdownValue}>₱{pricingEstimate.breakdown.base_price.toFixed(2)}</Text>
              </View>
              
              {pricingEstimate.breakdown.complexity_fee > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Complexity Fee</Text>
                  <Text style={styles.breakdownValue}>+₱{pricingEstimate.breakdown.complexity_fee.toFixed(2)}</Text>
                </View>
              )}
              
              {pricingEstimate.breakdown.color_fee > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Color Fee</Text>
                  <Text style={styles.breakdownValue}>+₱{pricingEstimate.breakdown.color_fee.toFixed(2)}</Text>
                </View>
              )}
              
              {pricingEstimate.breakdown.rush_fee && pricingEstimate.breakdown.rush_fee > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Rush Fee</Text>
                  <Text style={styles.breakdownValue}>+₱{pricingEstimate.breakdown.rush_fee.toFixed(2)}</Text>
                </View>
              )}
              
              {pricingEstimate.breakdown.quantity_discount > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Quantity Discount</Text>
                  <Text style={[styles.breakdownValue, styles.discountValue]}>-₱{pricingEstimate.breakdown.quantity_discount.toFixed(2)}</Text>
                </View>
              )}
              
              <View style={[styles.breakdownRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>₱{pricingEstimate.estimated_price.toFixed(2)}</Text>
              </View>
            </View>
          )}

          <View style={styles.factorsSection}>
            <Text style={styles.factorsTitle}>Pricing Factors</Text>
            
            <View style={styles.factorRow}>
              <Text style={styles.factorLabel}>Complexity</Text>
              <View style={[styles.factorBadge, getComplexityStyle(pricingEstimate.factors.complexity)]}>
                <Text style={styles.factorBadgeText}>{pricingEstimate.factors.complexity}</Text>
              </View>
            </View>
            
            <View style={styles.factorRow}>
              <Text style={styles.factorLabel}>Colors</Text>
              <Text style={styles.factorValue}>{pricingEstimate.factors.colors_count} colors</Text>
            </View>
            
            <View style={styles.factorRow}>
              <Text style={styles.factorLabel}>Quantity</Text>
              <Text style={styles.factorValue}>{pricingEstimate.factors.quantity} items</Text>
            </View>
            
            <View style={styles.factorRow}>
              <Text style={styles.factorLabel}>Timeline</Text>
              <Text style={styles.factorValue}>{pricingEstimate.factors.timeline}</Text>
            </View>
            
            <View style={styles.factorRow}>
              <Text style={styles.factorLabel}>Patterns</Text>
              <Text style={styles.factorValue}>{pricingEstimate.factors.pattern_count} selected</Text>
            </View>
            
            <View style={styles.factorRow}>
              <Text style={styles.factorLabel}>Design Upload</Text>
              <Text style={styles.factorValue}>
                {pricingEstimate.factors.has_design_upload ? 'Yes' : 'No'}
              </Text>
            </View>
          </View>
        </ScrollView>
      ) : null}
    </Animated.View>
  );

  const getComplexityStyle = (complexity: string) => {
    switch (complexity) {
      case 'low': return styles.complexityLow;
      case 'medium': return styles.complexityMedium;
      case 'high': return styles.complexityHigh;
      default: return styles.complexityLow;
    }
  };

  return compact ? renderCompactView() : renderDetailedView();
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#e74c3c',
    textAlign: 'center',
  },
  priceSection: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 20,
  },
  priceLabel: {
    fontSize: 16,
    color: '#6c757d',
    marginBottom: 8,
  },
  price: {
    fontSize: 32,
    fontWeight: '700',
    color: '#27ae60',
    marginBottom: 8,
  },
  estimatedTime: {
    fontSize: 14,
    color: '#6c757d',
  },
  breakdownSection: {
    marginBottom: 20,
  },
  breakdownTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#6c757d',
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
  discountValue: {
    color: '#27ae60',
  },
  totalRow: {
    borderTopWidth: 2,
    borderTopColor: '#e9ecef',
    paddingTop: 16,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#27ae60',
  },
  factorsSection: {
    marginBottom: 20,
  },
  factorsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  factorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  factorLabel: {
    fontSize: 14,
    color: '#6c757d',
  },
  factorValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
  factorBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  factorBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  complexityLow: {
    backgroundColor: '#10b981',
  },
  complexityMedium: {
    backgroundColor: '#f59e0b',
  },
  complexityHigh: {
    backgroundColor: '#ef4444',
  },
  // Compact styles
  compactContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  compactLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  compactLoadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6c757d',
  },
  compactContent: {
    alignItems: 'center',
  },
  compactPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  compactLabel: {
    fontSize: 14,
    color: '#6c757d',
    marginRight: 8,
  },
  compactPrice: {
    fontSize: 18,
    fontWeight: '600',
    color: '#27ae60',
  },
  compactTime: {
    fontSize: 12,
    color: '#6c757d',
  },
  compactError: {
    fontSize: 14,
    color: '#e74c3c',
    textAlign: 'center',
  },
});

export default PricingCalculatorComponent;
