// Modern Custom Order Create Screen Component with Advanced UI/UX
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert, 
  TextInput, 
  Image, 
  ActivityIndicator,
  StatusBar,
  Animated
} from 'react-native';
import { orderApi } from '../services/apiTypes';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';

interface YakanPattern {
  id: string;
  name: string;
  description: string;
  svg: string;
  colors: string[];
}

const CustomOrderCreateScreen: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [quantity, setQuantity] = useState('1');
  const [specifications, setSpecifications] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'online_banking' | 'bank_deposit'>('online_banking');
  const [loading, setLoading] = useState(false);

  // Animation values
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [scaleAnim] = useState(new Animated.Value(0.95));

  // Debug payment method changes
  React.useEffect(() => {
    console.log('Payment method changed to:', selectedPaymentMethod);
  }, [selectedPaymentMethod]);

  // Entrance animation
  React.useEffect(() => {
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

  const yakanPatterns: YakanPattern[] = [
    {
      id: 'diamond',
      name: 'Geometric Diamond',
      description: 'Traditional diamond pattern',
      svg: 'M10,10 L20,10 L15,20 L5,20 Z',
      colors: ['#dc2626', '#ea580c', '#f59e0b', '#eab308']
    },
    {
      id: 'wave',
      name: 'Ocean Wave',
      description: 'Flowing wave design',
      svg: 'M0,10 Q5,5 10,10 T20,10 T30,10',
      colors: ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc']
    },
    {
      id: 'spiral',
      name: 'Spiral',
      description: 'Circular spiral motif',
      svg: 'M15,15 Q20,10 15,5 Q10,10 15,15',
      colors: ['#7c3aed', '#8b5cf6', '#a78bfa', '#c4b5fd']
    },
    {
      id: 'zigzag',
      name: 'Lightning Bolt',
      description: 'Sharp zigzag lines',
      svg: 'M0,10 L5,5 L10,15 L15,5 L20,10',
      colors: ['#dc2626', '#f59e0b', '#10b981', '#3b82f6']
    },
    {
      id: 'flower',
      name: 'Floral',
      description: 'Delicate flower pattern',
      svg: 'M10,5 Q15,10 10,15 Q5,10 10,5',
      colors: ['#ec4899', '#f472b6', '#f9a8d4', '#fbcfe8']
    },
    {
      id: 'star',
      name: 'Starburst',
      description: 'Radiating star design',
      svg: 'M10,2 L12,8 L18,8 L13,12 L15,18 L10,14 L5,18 L7,12 L2,8 L8,8 Z',
      colors: ['#f59e0b', '#fbbf24', '#fcd34d', '#fde68a']
    },
    {
      id: 'triangle',
      name: 'Triangle',
      description: 'Geometric triangles',
      svg: 'M10,5 L15,15 L5,15 Z',
      colors: ['#059669', '#10b981', '#34d399', '#6ee7b7']
    },
    {
      id: 'cross',
      name: 'Cross',
      description: 'Traditional cross pattern',
      svg: 'M10,5 L10,15 M5,10 L15,10',
      colors: ['#7f1d1d', '#991b1b', '#b91c1c', '#dc2626']
    }
  ];

  const mockProducts = [
    { id: 1, name: 'Yakan Dress', price: 2500, description: 'Traditional woven dress' },
    { id: 2, name: 'Yakan Blouse', price: 1800, description: 'Elegant woven blouse' },
    { id: 3, name: 'Yakan Skirt', price: 1500, description: 'Colorful woven skirt' },
    { id: 4, name: 'Yakan Bag', price: 800, description: 'Handwoven tote bag' },
  ];

  const handleColorToggle = (color: string) => {
    setSelectedColors(prev => 
      prev.includes(color) 
        ? prev.filter(c => c !== color)
        : [...prev, color]
    );
  };

  const handleTestApiCall = async () => {
    console.log('=== Testing API Call Directly ===');
    
    const testData = {
      product_id: 1,
      quantity: 1,
      specifications: ['test specification'],
      patterns: ['test pattern'],
      final_price: 1000,
      payment_method: 'online' as 'online' | 'bank',
    };
    
    console.log('Test data:', JSON.stringify(testData, null, 2));
    
    try {
      const response = await orderApi.createCustomOrder(testData);
      console.log('Test API call successful:', response);
      Alert.alert('Success', 'Test API call worked!');
    } catch (error: any) {
      console.log('Test API call failed:', error.response?.data);
      console.log('Test API call status:', error.response?.status);
      Alert.alert('Error', `Test failed: ${JSON.stringify(error.response?.data?.errors || error.message)}`);
    }
  };

  const handleSubmit = async () => {
    console.log('=== CustomOrderCreateScreen.tsx handleSubmit called ===');
    Alert.alert('DEBUG', 'CustomOrderCreateScreen.tsx handleSubmit called');
    
    if (!selectedProduct) {
      console.log('ERROR: No selected product');
      Alert.alert('Error', 'Please select a product');
      return;
    }

    if (!quantity || parseInt(quantity) < 1) {
      console.log('ERROR: Invalid quantity', quantity);
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    if (!selectedPaymentMethod) {
      console.log('ERROR: No payment method selected');
      Alert.alert('Error', 'Please select a payment method');
      return;
    }

    setLoading(true);
    
    try {
      console.log('=== Custom Order Creation Debug ===');
      console.log('selectedProduct:', selectedProduct);
      console.log('quantity:', quantity);
      console.log('specifications:', specifications);
      console.log('selectedPattern:', selectedPattern);
      console.log('selectedPaymentMethod:', selectedPaymentMethod);
      
      // Calculate a base price (you might want to get this from the product)
      const basePrice = 1000; // Default base price
      const quantityNum = parseInt(quantity);
      const finalPrice = basePrice * quantityNum;
      
      console.log('quantityNum:', quantityNum);
      console.log('finalPrice:', finalPrice);
      
      // Build specifications array
      const specsArray = specifications ? [specifications] : [];
      const patternsArray = selectedPattern ? [selectedPattern] : [];
      
      console.log('specsArray:', specsArray);
      console.log('patternsArray:', patternsArray);
      
      const orderData = {
        product_id: selectedProduct,
        quantity: quantityNum,
        specifications: specsArray,
        patterns: patternsArray,
        final_price: finalPrice,
        payment_method: (selectedPaymentMethod === 'online_banking' ? 'online' : 'bank') as 'online' | 'bank',
      };

      console.log('Final order data being sent:', JSON.stringify(orderData, null, 2));
      console.log('Data types:', {
        product_id: typeof orderData.product_id,
        quantity: typeof orderData.quantity,
        specifications: typeof orderData.specifications,
        patterns: typeof orderData.patterns,
        final_price: typeof orderData.final_price,
        payment_method: typeof orderData.payment_method,
      });

      console.log('About to call orderApi.createCustomOrder...');
      
      // First try with hardcoded correct data to test the API
      const testData = {
        product_id: 1,
        quantity: 1,
        specifications: ['test specification'],
        patterns: ['test pattern'],
        final_price: 1000,
        payment_method: 'online' as 'online' | 'bank',
      };
      
      console.log('Testing with hardcoded data:', JSON.stringify(testData, null, 2));
      
      try {
        const testResponse = await orderApi.createCustomOrder(testData);
        console.log('Test API call successful:', testResponse);
      } catch (testError: any) {
        console.log('Test API call failed:', testError.response?.data);
        console.log('Test API call status:', testError.response?.status);
      }
      
      // Now try with the actual data
      const response = await orderApi.createCustomOrder(orderData);
      console.log('Actual API call completed, response:', response);
      
      if (response.data.success) {
        Alert.alert('Success', 'Custom order created successfully!');
        // Navigate back or to order details
      } else {
        Alert.alert('Error', response.data.message || 'Failed to create custom order');
      }
    } catch (error: any) {
      console.log('=== Custom Order Creation Error ===');
      console.log('Error:', error);
      console.log('Error response:', error.response?.data);
      console.log('Error status:', error.response?.status);
      
      if (error.response?.status === 422) {
        const validationErrors = error.response.data.errors;
        console.log('Validation errors:', validationErrors);
        Alert.alert('Validation Error', `Please check all required fields: ${JSON.stringify(validationErrors)}`);
      } else {
        Alert.alert('Error', 'Failed to create custom order. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {['Details', 'Design', 'Review'].map((step, index) => (
        <View key={index} style={styles.stepItem}>
          <View style={[
            styles.stepCircle,
            currentStep > index + 1 && styles.stepCompleted,
            currentStep === index + 1 && styles.stepActive
          ]}>
            <Text style={[
              styles.stepNumber,
              currentStep > index + 1 && styles.stepNumberCompleted,
              currentStep === index + 1 && styles.stepNumberActive
            ]}>
              {currentStep > index + 1 ? '✓' : index + 1}
            </Text>
          </View>
          <Text style={[
            styles.stepLabel,
            currentStep === index + 1 && styles.stepLabelActive
          ]}>
            {step}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderProductSelection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Select Product</Text>
      <View style={styles.productGrid}>
        {mockProducts.map(product => (
          <TouchableOpacity
            key={product.id}
            style={[
              styles.productCard,
              selectedProduct === product.id && styles.productCardSelected
            ]}
            onPress={() => setSelectedProduct(product.id)}
          >
            <View style={styles.productImage}>
              <Text style={styles.productImageIcon}>👗</Text>
            </View>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productPrice}>₱{product.price}</Text>
            <Text style={styles.productDescription}>{product.description}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderPatternSelection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Yakan Patterns (Optional)</Text>
      <View style={styles.patternGrid}>
        {yakanPatterns.map(pattern => (
          <TouchableOpacity
            key={pattern.id}
            style={[
              styles.patternCard,
              selectedPattern === pattern.id && styles.patternCardSelected
            ]}
            onPress={() => setSelectedPattern(pattern.id)}
          >
            <View style={styles.patternPreview}>
              <Text style={styles.patternIcon}>🎨</Text>
            </View>
            <Text style={styles.patternName}>{pattern.name}</Text>
            <Text style={styles.patternDescription}>{pattern.description}</Text>
            
            {selectedPattern === pattern.id && (
              <View style={styles.colorSelection}>
                <Text style={styles.colorSelectionTitle}>Select Colors:</Text>
                <View style={styles.colorGrid}>
                  {pattern.colors.map(color => (
                    <TouchableOpacity
                      key={color}
                      style={[
                        styles.colorChip,
                        { backgroundColor: color },
                        selectedColors.includes(color) && styles.colorChipSelected
                      ]}
                      onPress={() => handleColorToggle(color)}
                    />
                  ))}
                </View>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderOrderDetails = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Order Details</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Quantity</Text>
        <TextInput
          style={styles.textInput}
          value={quantity}
          onChangeText={setQuantity}
          placeholder="Enter quantity"
          keyboardType="numeric"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Specifications (Optional)</Text>
        <TextInput
          style={[styles.textInput, styles.textArea]}
          value={specifications}
          onChangeText={setSpecifications}
          placeholder="Describe your custom requirements..."
          multiline
          numberOfLines={4}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Payment Method</Text>
        <View style={styles.paymentOptions}>
          <TouchableOpacity
            style={[
              styles.paymentOption,
              selectedPaymentMethod === 'online_banking' && styles.paymentOptionSelected
            ]}
            onPress={() => setSelectedPaymentMethod('online_banking')}
          >
            <Text style={styles.paymentOptionText}>Online Banking</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.paymentOption,
              selectedPaymentMethod === 'bank_deposit' && styles.paymentOptionSelected
            ]}
            onPress={() => setSelectedPaymentMethod('bank_deposit')}
          >
            <Text style={styles.paymentOptionText}>Bank Deposit</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Order Summary</Text>
        {selectedProduct && (
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Product:</Text>
            <Text style={styles.summaryValue}>
              {mockProducts.find(p => p.id === selectedProduct)?.name}
            </Text>
          </View>
        )}
        {selectedPattern && (
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Pattern:</Text>
            <Text style={styles.summaryValue}>
              {yakanPatterns.find(p => p.id === selectedPattern)?.name}
            </Text>
          </View>
        )}
        {selectedColors.length > 0 && (
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Colors:</Text>
            <View style={styles.selectedColors}>
              {selectedColors.map((color, index) => (
                <View key={index} style={[styles.selectedColor, { backgroundColor: color }]} />
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );

  const renderNavigation = () => (
    <View style={styles.navigation}>
      {currentStep > 1 && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentStep(currentStep - 1)}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      )}
      
      {currentStep < 3 ? (
        <TouchableOpacity
          style={styles.nextButton}
          onPress={() => setCurrentStep(currentStep + 1)}
        >
          <Text style={styles.nextButtonText}>Next</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.testButton}
            onPress={handleTestApiCall}
          >
            <Text style={styles.testButtonText}>Test API</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Create Order</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={ModernStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />
      
      <Animated.View style={[
        styles.header,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
        }
      ]}>
        <Text style={styles.headerTitle}>Create Custom Order</Text>
        <Text style={styles.headerSubtitle}>Design your unique Yakan piece</Text>
      </Animated.View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }}>
          {renderStepIndicator()}
          
          {currentStep === 1 && renderProductSelection()}
          {currentStep === 2 && renderPatternSelection()}
          {currentStep === 3 && renderOrderDetails()}
        </Animated.View>
      </ScrollView>

      {renderNavigation()}
    </View>
  );
};

const styles = StyleSheet.create({
  // Header styles
  header: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[24],
    paddingVertical: ModernDesignSystem.spacing[20],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
  },
  headerSubtitle: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
  },

  // Content styles
  content: {
    flex: 1,
    padding: ModernDesignSystem.spacing[16],
  },

  // Step indicator styles
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: ModernDesignSystem.spacing[24],
    paddingHorizontal: ModernDesignSystem.spacing[8],
  },
  step: {
    alignItems: 'center',
    flex: 1,
  },
  stepNumber: {
    width: 40,
    height: 40,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: ModernDesignSystem.colors.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ModernDesignSystem.spacing[8],
  },
  stepNumberActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    ...ModernDesignSystem.shadows.md,
  },
  stepNumberCompleted: {
    backgroundColor: ModernDesignSystem.colors.semantic.success[500],
  },
  stepNumberText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[600],
  },
  stepNumberTextActive: {
    color: 'white',
  },
  stepNumberTextCompleted: {
    color: 'white',
  },
  stepTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    textAlign: 'center',
  },
  stepTitleActive: {
    color: ModernDesignSystem.colors.primary[500],
    fontWeight: '600',
  },
  stepTitleCompleted: {
    color: ModernDesignSystem.colors.semantic.success[500],
    fontWeight: '600',
  },

  // Product selection styles
  sectionTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[16],
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  productCard: {
    width: '48%',
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    marginBottom: ModernDesignSystem.spacing[16],
    overflow: 'hidden',
    ...ModernDesignSystem.shadows.sm,
  },
  productCardSelected: {
    borderColor: ModernDesignSystem.colors.primary[500],
    ...ModernDesignSystem.shadows.md,
  },
  productImage: {
    width: '100%',
    height: 120,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  productImagePlaceholder: {
    fontSize: 40,
    opacity: 0.5,
  },
  productInfo: {
    padding: ModernDesignSystem.spacing[12],
  },
  productName: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
  },
  productDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  productPrice: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
  },

  // Pattern selection styles
  patternGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: ModernDesignSystem.spacing[24],
  },
  patternCard: {
    width: '48%',
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    marginBottom: ModernDesignSystem.spacing[16],
    padding: ModernDesignSystem.spacing[12],
    ...ModernDesignSystem.shadows.sm,
  },
  patternCardSelected: {
    borderColor: ModernDesignSystem.colors.primary[500],
    ...ModernDesignSystem.shadows.md,
  },
  patternPreview: {
    width: '100%',
    height: 80,
    backgroundColor: ModernDesignSystem.colors.neutral[100],
    borderRadius: ModernDesignSystem.borderRadius.md,
    marginBottom: ModernDesignSystem.spacing[8],
    justifyContent: 'center',
    alignItems: 'center',
  },
  patternName: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[4],
  },
  patternDescription: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
  },

  // Color selection styles
  colorPalette: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ModernDesignSystem.spacing[8],
    marginBottom: ModernDesignSystem.spacing[24],
  },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: ModernDesignSystem.borderRadius.full,
    borderWidth: 3,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderColor: ModernDesignSystem.colors.neutral[900],
    ...ModernDesignSystem.shadows.md,
  },
  colorCheck: {
    fontSize: 20,
  },

  // Form styles
  formSection: {
    marginBottom: ModernDesignSystem.spacing[24],
  },
  input: {
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[300],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[12],
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },

  // Payment method styles
  paymentOptions: {
    marginBottom: ModernDesignSystem.spacing[24],
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[16],
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    marginBottom: ModernDesignSystem.spacing[8],
    ...ModernDesignSystem.shadows.sm,
  },
  paymentOptionSelected: {
    borderColor: ModernDesignSystem.colors.primary[500],
    backgroundColor: ModernDesignSystem.colors.primary[50],
  },
  paymentRadio: {
    width: 20,
    height: 20,
    borderRadius: ModernDesignSystem.borderRadius.full,
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.neutral[300],
    marginRight: ModernDesignSystem.spacing[12],
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentRadioSelected: {
    borderColor: ModernDesignSystem.colors.primary[500],
  },
  paymentRadioInner: {
    width: 10,
    height: 10,
    borderRadius: ModernDesignSystem.borderRadius.full,
    backgroundColor: ModernDesignSystem.colors.primary[500],
  },
  paymentText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontWeight: '600',
  },

  // Navigation styles
  navigation: {
    flexDirection: 'row',
    padding: ModernDesignSystem.spacing[20],
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  navButton: {
    flex: 1,
    paddingVertical: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    alignItems: 'center',
    marginHorizontal: ModernDesignSystem.spacing[8],
  },
  backButton: {
    backgroundColor: ModernDesignSystem.colors.neutral[200],
  },
  nextButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    ...ModernDesignSystem.shadows.md,
  },
  submitButton: {
    backgroundColor: ModernDesignSystem.colors.semantic.success[500],
    ...ModernDesignSystem.shadows.md,
  },
  navButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
  },
  backButtonText: {
    color: ModernDesignSystem.colors.neutral[700],
  },
  nextButtonText: {
    color: 'white',
  },
  submitButtonText: {
    color: 'white',
  },
});

export default CustomOrderCreateScreen;
