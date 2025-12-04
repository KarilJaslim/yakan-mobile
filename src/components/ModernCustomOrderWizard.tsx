import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  Dimensions,
  Image,
  FlatList,
  StatusBar
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Product, CustomOrder } from '../services/apiTypes';
import { customOrdersApi } from '../services/apiEndpoints';

interface WizardStep {
  id: number;
  title: string;
  description: string;
  icon: string;
}

interface PatternOption {
  id: string;
  name: string;
  description: string;
  image: string;
  complexity: 'simple' | 'medium' | 'complex';
  priceMultiplier: number;
  estimatedTime: string;
}

interface ColorOption {
  name: string;
  hex: string;
  available: boolean;
}

interface SizeOption {
  name: string;
  dimensions: string;
  basePrice: number;
}

interface MaterialOption {
  name: string;
  description: string;
  pricePerUnit: number;
  inStock: boolean;
}

interface ModernCustomOrderWizardProps {
  onBack: () => void;
  onSubmit: (customOrder: any) => void;
  selectedProduct?: Product;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const ModernCustomOrderWizard: React.FC<ModernCustomOrderWizardProps> = ({
  onBack,
  onSubmit,
  selectedProduct
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [estimatedPrice, setEstimatedPrice] = useState(0);
  
  // Form data
  const [orderData, setOrderData] = useState({
    // Step 1: Product Selection
    productType: selectedProduct?.id || null,
    category: '',
    quantity: 1,
    
    // Step 2: Design & Style
    pattern: null as PatternOption | null,
    customPattern: false,
    customPatternDescription: '',
    uploadedImages: [] as string[],
    primaryColor: '',
    secondaryColor: '',
    accentColor: '',
    style: '',
    
    // Step 3: Specifications
    size: '',
    material: '',
    dimensions: '',
    specialInstructions: '',
    urgency: 'normal' as 'normal' | 'rush' | 'express',
    
    // Step 4: Contact & Delivery
    name: '',
    email: '',
    phone: '',
    deliveryAddress: '',
    deliveryDate: '',
    budgetRange: '',
    preferredContact: 'email' as 'email' | 'phone' | 'whatsapp'
  });

  // Available options
  const [patterns, setPatterns] = useState<PatternOption[]>([]);
  const [colors, setColors] = useState<ColorOption[]>([]);
  const [materials, setMaterials] = useState<MaterialOption[]>([]);
  const [sizes, setSizes] = useState<SizeOption[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const wizardSteps: WizardStep[] = [
    { id: 1, title: 'Product Type', description: 'Choose your product category', icon: '📦' },
    { id: 2, title: 'Design & Style', description: 'Customize patterns and colors', icon: '🎨' },
    { id: 3, title: 'Specifications', description: 'Set size, material, and details', icon: '⚙️' },
    { id: 4, title: 'Contact & Delivery', description: 'Provide delivery information', icon: '📍' }
  ];

  const totalSteps = wizardSteps.length;

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      
      // Load products if not provided
      if (!selectedProduct) {
        const productsResponse = await customOrdersApi.getCustomOrderPatterns();
        if (productsResponse.data.success) {
          setProducts(productsResponse.data.data);
        }
      }

      // Load mock customization options
      setPatterns([
        {
          id: '1',
          name: 'Traditional Yakan Weave',
          description: 'Classic geometric patterns with cultural significance',
          image: 'https://via.placeholder.com/150x150/DC143C/FFFFFF?text=Yakan',
          complexity: 'medium',
          priceMultiplier: 1.5,
          estimatedTime: '7-10 days'
        },
        {
          id: '2',
          name: 'Modern Fusion',
          description: 'Contemporary design with traditional elements',
          image: 'https://via.placeholder.com/150x150/4169E1/FFFFFF?text=Modern',
          complexity: 'complex',
          priceMultiplier: 2.0,
          estimatedTime: '10-14 days'
        },
        {
          id: '3',
          name: 'Minimalist',
          description: 'Clean, simple patterns for modern aesthetics',
          image: 'https://via.placeholder.com/150x150/228B22/FFFFFF?text=Simple',
          complexity: 'simple',
          priceMultiplier: 1.0,
          estimatedTime: '5-7 days'
        }
      ]);

      setColors([
        { name: 'Crimson Red', hex: '#DC143C', available: true },
        { name: 'Ocean Blue', hex: '#4169E1', available: true },
        { name: 'Forest Green', hex: '#228B22', available: true },
        { name: 'Sunset Orange', hex: '#FF6347', available: true },
        { name: 'Royal Purple', hex: '#7851A9', available: true },
        { name: 'Golden Yellow', hex: '#FFD700', available: true }
      ]);

      setMaterials([
        { name: 'Cotton', description: 'Soft, breathable fabric', pricePerUnit: 100, inStock: true },
        { name: 'Silk', description: 'Luxurious, smooth texture', pricePerUnit: 300, inStock: true },
        { name: 'Linen', description: 'Durable, natural fiber', pricePerUnit: 150, inStock: true },
        { name: 'Wool', description: 'Warm, cozy material', pricePerUnit: 200, inStock: true }
      ]);

      setSizes([
        { name: 'Small', dimensions: '30x40 cm', basePrice: 500 },
        { name: 'Medium', dimensions: '50x70 cm', basePrice: 800 },
        { name: 'Large', dimensions: '70x100 cm', basePrice: 1200 },
        { name: 'Extra Large', dimensions: '100x140 cm', basePrice: 1800 }
      ]);

    } catch (error) {
      Alert.alert('Error', 'Failed to load customization options');
    } finally {
      setLoading(false);
    }
  };

  const updateOrderData = (field: string, value: any) => {
    setOrderData(prev => ({ ...prev, [field]: value }));
    calculateEstimatedPrice();
  };

  const calculateEstimatedPrice = () => {
    let basePrice = 0;
    
    // Add base price from size
    const selectedSize = sizes.find(s => s.name === orderData.size);
    if (selectedSize) {
      basePrice = selectedSize.basePrice;
    }

    // Add pattern multiplier
    if (orderData.pattern) {
      basePrice *= orderData.pattern.priceMultiplier;
    }

    // Add material cost
    const selectedMaterial = materials.find(m => m.name === orderData.material);
    if (selectedMaterial) {
      basePrice += selectedMaterial.pricePerUnit;
    }

    // Add quantity
    basePrice *= orderData.quantity;

    // Add urgency surcharge
    if (orderData.urgency === 'rush') {
      basePrice *= 1.3;
    } else if (orderData.urgency === 'express') {
      basePrice *= 1.5;
    }

    setEstimatedPrice(Math.round(basePrice));
  };

  const handleImageUpload = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets) {
        const newImages = result.assets.map(asset => asset.uri);
        setOrderData(prev => ({
          ...prev,
          uploadedImages: [...prev.uploadedImages, ...newImages]
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload images');
    }
  };

  const removeUploadedImage = (index: number) => {
    setOrderData(prev => ({
      ...prev,
      uploadedImages: prev.uploadedImages.filter((_, i) => i !== index)
    }));
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        if (!orderData.productType && !orderData.category) {
          Alert.alert('Validation Error', 'Please select a product type or category');
          return false;
        }
        if (orderData.quantity < 1) {
          Alert.alert('Validation Error', 'Quantity must be at least 1');
          return false;
        }
        break;
      
      case 2:
        if (!orderData.pattern && !orderData.customPattern) {
          Alert.alert('Validation Error', 'Please select a pattern or choose custom design');
          return false;
        }
        if (orderData.customPattern && !orderData.customPatternDescription) {
          Alert.alert('Validation Error', 'Please describe your custom pattern');
          return false;
        }
        break;
      
      case 3:
        if (!orderData.size) {
          Alert.alert('Validation Error', 'Please select a size');
          return false;
        }
        if (!orderData.material) {
          Alert.alert('Validation Error', 'Please select a material');
          return false;
        }
        break;
      
      case 4:
        if (!orderData.name || !orderData.email || !orderData.phone) {
          Alert.alert('Validation Error', 'Please fill in all contact information');
          return false;
        }
        if (!orderData.deliveryAddress) {
          Alert.alert('Validation Error', 'Please provide delivery address');
          return false;
        }
        break;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < totalSteps) {
        setCurrentStep(currentStep + 1);
      } else {
        handleSubmit();
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      
      const customOrderData = {
        product_type: orderData.category,
        specifications: orderData.specialInstructions,
        quantity: orderData.quantity,
        budget_range: orderData.budgetRange,
        primary_color: orderData.primaryColor,
        secondary_color: orderData.secondaryColor,
        accent_color: orderData.accentColor,
        dimensions: orderData.dimensions,
        phone: orderData.phone,
        email: orderData.email,
        delivery_address: orderData.deliveryAddress,
        additional_notes: orderData.customPatternDescription,
        patterns: orderData.pattern ? [orderData.pattern] : [],
        urgency: orderData.urgency,
        estimated_price: estimatedPrice
      };

      const response = await customOrdersApi.createCustomOrder(customOrderData);
      
      if (response.data.success) {
        Alert.alert(
          'Success!',
          'Your custom order has been submitted successfully. We will contact you within 24 hours.',
          [
            { text: 'OK', onPress: () => onSubmit(response.data.data) }
          ]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Failed to submit custom order');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to submit custom order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {wizardSteps.map((step, index) => (
        <TouchableOpacity
          key={step.id}
          style={[
            styles.stepItem,
            currentStep === step.id && styles.activeStep,
            currentStep > step.id && styles.completedStep
          ]}
          onPress={() => currentStep > step.id && setCurrentStep(step.id)}
        >
          <View style={[
            styles.stepNumber,
            currentStep === step.id && styles.activeStepNumber,
            currentStep > step.id && styles.completedStepNumber
          ]}>
            <Text style={[
              styles.stepNumberText,
              currentStep === step.id && styles.activeStepNumberText,
              currentStep > step.id && styles.completedStepNumberText
            ]}>
              {currentStep > step.id ? '✓' : step.id}
            </Text>
          </View>
          <Text style={[
            styles.stepIndicatorTitle,
            currentStep === step.id && styles.activeStepTitle,
            currentStep > step.id && styles.completedStepTitle
          ]}>
            {step.title}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.stepTitle}>Select Product Type</Text>
      <Text style={styles.stepDescription}>Choose the type of product you want to customize</Text>

      {selectedProduct ? (
        <View style={styles.selectedProduct}>
          <Text style={styles.selectedProductText}>Selected: {selectedProduct.name}</Text>
        </View>
      ) : (
        <View style={styles.productGrid}>
          {products.map((product) => (
            <TouchableOpacity
              key={product.id}
              style={[
                styles.productCard,
                orderData.productType === product.id && styles.selectedProductCard
              ]}
              onPress={() => updateOrderData('productType', product.id)}
            >
              <Image
                source={{ uri: product.image || 'https://via.placeholder.com/100x100' }}
                style={styles.productImage}
              />
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.productPrice}>₱{product.price}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.formGroup}>
        <Text style={styles.label}>Category</Text>
        <TextInput
          style={styles.input}
          value={orderData.category}
          onChangeText={(value) => updateOrderData('category', value)}
          placeholder="e.g., Clothing, Home Decor, Accessories"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Quantity</Text>
        <TextInput
          style={styles.input}
          value={orderData.quantity.toString()}
          onChangeText={(value) => updateOrderData('quantity', parseInt(value) || 1)}
          placeholder="1"
          keyboardType="numeric"
        />
      </View>
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.stepTitle}>Design & Style</Text>
      <Text style={styles.stepDescription}>Choose patterns and colors for your custom order</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Pattern Selection</Text>
        <View style={styles.patternGrid}>
          {patterns.map((pattern) => (
            <TouchableOpacity
              key={pattern.id}
              style={[
                styles.patternCard,
                orderData.pattern?.id === pattern.id && styles.selectedPatternCard
              ]}
              onPress={() => updateOrderData('pattern', pattern)}
            >
              <Image source={{ uri: pattern.image }} style={styles.patternImage} />
              <Text style={styles.patternName}>{pattern.name}</Text>
              <Text style={styles.patternDescription}>{pattern.description}</Text>
              <View style={styles.patternMeta}>
                <Text style={styles.patternComplexity}>{pattern.complexity}</Text>
                <Text style={styles.patternTime}>{pattern.estimatedTime}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.customPatternToggle,
          orderData.customPattern && styles.customPatternToggleActive
        ]}
        onPress={() => updateOrderData('customPattern', !orderData.customPattern)}
      >
        <Text style={styles.customPatternToggleText}>
          {orderData.customPattern ? '✓ Custom Pattern Selected' : '+ Create Custom Pattern'}
        </Text>
      </TouchableOpacity>

      {orderData.customPattern && (
        <View style={styles.formGroup}>
          <Text style={styles.label}>Describe Your Custom Pattern</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={orderData.customPatternDescription}
            onChangeText={(value) => updateOrderData('customPatternDescription', value)}
            placeholder="Describe your custom design ideas..."
            multiline
            numberOfLines={4}
          />
        </View>
      )}

      <View style={styles.formGroup}>
        <Text style={styles.label}>Color Scheme</Text>
        <View style={styles.colorGrid}>
          {colors.map((color) => (
            <TouchableOpacity
              key={color.name}
              style={[
                styles.colorCard,
                !color.available && styles.colorCardUnavailable
              ]}
              onPress={() => color.available && updateOrderData('primaryColor', color.hex)}
            >
              <View style={[styles.colorCircle, { backgroundColor: color.hex }]} />
              <Text style={styles.colorName}>{color.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Upload Design Images</Text>
        <TouchableOpacity style={styles.uploadButton} onPress={handleImageUpload}>
          <Text style={styles.uploadButtonText}>+ Add Images</Text>
        </TouchableOpacity>
        
        {orderData.uploadedImages.length > 0 && (
          <View style={styles.uploadedImages}>
            {orderData.uploadedImages.map((image, index) => (
              <View key={index} style={styles.uploadedImageContainer}>
                <Image source={{ uri: image }} style={styles.uploadedImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeUploadedImage(index)}
                >
                  <Text style={styles.removeImageText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.stepTitle}>Specifications</Text>
      <Text style={styles.stepDescription}>Set size, material, and other specifications</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Size</Text>
        <View style={styles.sizeGrid}>
          {sizes.map((size) => (
            <TouchableOpacity
              key={size.name}
              style={[
                styles.sizeCard,
                orderData.size === size.name && styles.selectedSizeCard
              ]}
              onPress={() => updateOrderData('size', size.name)}
            >
              <Text style={styles.sizeName}>{size.name}</Text>
              <Text style={styles.sizeDimensions}>{size.dimensions}</Text>
              <Text style={styles.sizePrice}>₱{size.basePrice}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Material</Text>
        <View style={styles.materialGrid}>
          {materials.map((material) => (
            <TouchableOpacity
              key={material.name}
              style={[
                styles.materialCard,
                !material.inStock && styles.materialCardUnavailable,
                orderData.material === material.name && styles.selectedMaterialCard
              ]}
              onPress={() => material.inStock && updateOrderData('material', material.name)}
            >
              <Text style={styles.materialName}>{material.name}</Text>
              <Text style={styles.materialDescription}>{material.description}</Text>
              <Text style={styles.materialPrice}>₱{material.pricePerUnit}/unit</Text>
              {!material.inStock && (
                <Text style={styles.outOfStockText}>Out of Stock</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Custom Dimensions (optional)</Text>
        <TextInput
          style={styles.input}
          value={orderData.dimensions}
          onChangeText={(value) => updateOrderData('dimensions', value)}
          placeholder="e.g., 60x80 cm"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Special Instructions</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={orderData.specialInstructions}
          onChangeText={(value) => updateOrderData('specialInstructions', value)}
          placeholder="Any special requirements or details..."
          multiline
          numberOfLines={4}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Urgency</Text>
        <View style={styles.urgencyOptions}>
          {['normal', 'rush', 'express'].map((urgency) => (
            <TouchableOpacity
              key={urgency}
              style={[
                styles.urgencyCard,
                orderData.urgency === urgency && styles.selectedUrgencyCard
              ]}
              onPress={() => updateOrderData('urgency', urgency)}
            >
              <Text style={styles.urgencyTitle}>
                {urgency.charAt(0).toUpperCase() + urgency.slice(1)}
              </Text>
              <Text style={styles.urgencyDescription}>
                {urgency === 'normal' ? 'Standard delivery (7-10 days)' :
                 urgency === 'rush' ? 'Fast delivery (5-7 days)' :
                 'Express delivery (3-5 days)'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );

  const renderStep4 = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.stepTitle}>Contact & Delivery</Text>
      <Text style={styles.stepDescription}>Provide your contact and delivery information</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          value={orderData.name}
          onChangeText={(value) => updateOrderData('name', value)}
          placeholder="Enter your full name"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={orderData.email}
          onChangeText={(value) => updateOrderData('email', value)}
          placeholder="your.email@example.com"
          keyboardType="email-address"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Phone</Text>
        <TextInput
          style={styles.input}
          value={orderData.phone}
          onChangeText={(value) => updateOrderData('phone', value)}
          placeholder="+63 XXX XXX XXXX"
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Delivery Address</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={orderData.deliveryAddress}
          onChangeText={(value) => updateOrderData('deliveryAddress', value)}
          placeholder="Enter your complete delivery address"
          multiline
          numberOfLines={3}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Preferred Delivery Date</Text>
        <TextInput
          style={styles.input}
          value={orderData.deliveryDate}
          onChangeText={(value) => updateOrderData('deliveryDate', value)}
          placeholder="MM/DD/YYYY"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Budget Range (optional)</Text>
        <TextInput
          style={styles.input}
          value={orderData.budgetRange}
          onChangeText={(value) => updateOrderData('budgetRange', value)}
          placeholder="e.g., 5000-10000"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Preferred Contact Method</Text>
        <View style={styles.contactOptions}>
          {['email', 'phone', 'whatsapp'].map((method) => (
            <TouchableOpacity
              key={method}
              style={[
                styles.contactCard,
                orderData.preferredContact === method && styles.selectedContactCard
              ]}
              onPress={() => updateOrderData('preferredContact', method)}
            >
              <Text style={styles.contactTitle}>
                {method.charAt(0).toUpperCase() + method.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Price Summary */}
      <View style={styles.priceSummary}>
        <Text style={styles.priceSummaryTitle}>Order Summary</Text>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Estimated Price:</Text>
          <Text style={styles.priceValue}>₱{estimatedPrice}</Text>
        </View>
        <Text style={styles.priceNote}>
          Final price will be confirmed after review
        </Text>
      </View>
    </ScrollView>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#800000" />
        <Text style={styles.loadingText}>Loading customization options...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Custom Order Wizard</Text>
        <TouchableOpacity style={styles.previewButton} onPress={() => setShowPreview(true)}>
          <Text style={styles.previewIcon}>👁️</Text>
        </TouchableOpacity>
      </View>

      {/* Step Indicator */}
      {renderStepIndicator()}

      {/* Current Step Content */}
      {renderCurrentStep()}

      {/* Navigation Buttons */}
      <View style={styles.navigationButtons}>
        {currentStep > 1 && (
          <TouchableOpacity
            style={[styles.navButton, styles.previousButton]}
            onPress={handlePrevious}
          >
            <Text style={styles.previousButtonText}>Previous</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.navButton, styles.nextButton]}
          onPress={handleNext}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.nextButtonText}>
              {currentStep === totalSteps ? 'Submit Order' : 'Next'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Preview Modal */}
      <Modal
        visible={showPreview}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.previewContainer}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewTitle}>Order Preview</Text>
            <TouchableOpacity onPress={() => setShowPreview(false)}>
              <Text style={styles.closePreview}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.previewContent}>
            <Text style={styles.previewSection}>Product Details</Text>
            <Text>Category: {orderData.category || 'Not selected'}</Text>
            <Text>Quantity: {orderData.quantity}</Text>
            <Text>Pattern: {orderData.pattern?.name || 'Custom'}</Text>
            <Text>Size: {orderData.size || 'Not selected'}</Text>
            <Text>Material: {orderData.material || 'Not selected'}</Text>
            <Text>Estimated Price: ₱{estimatedPrice}</Text>
            
            <Text style={styles.previewSection}>Contact Information</Text>
            <Text>Name: {orderData.name || 'Not provided'}</Text>
            <Text>Email: {orderData.email || 'Not provided'}</Text>
            <Text>Phone: {orderData.phone || 'Not provided'}</Text>
            <Text>Delivery Address: {orderData.deliveryAddress || 'Not provided'}</Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#800000',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  previewButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewIcon: {
    fontSize: 18,
  },
  stepIndicator: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
  },
  activeStep: {},
  completedStep: {},
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  activeStepNumber: {
    backgroundColor: '#800000',
  },
  completedStepNumber: {
    backgroundColor: '#28a745',
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
  },
  activeStepNumberText: {
    color: 'white',
  },
  completedStepNumberText: {
    color: 'white',
  },
  stepIndicatorTitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  activeStepTitle: {
    color: '#800000',
    fontWeight: 'bold',
  },
  completedStepTitle: {
    color: '#28a745',
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  stepDescription: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  productCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  selectedProductCard: {
    borderColor: '#800000',
    borderWidth: 2,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginBottom: 8,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 12,
    color: '#800000',
    fontWeight: 'bold',
  },
  selectedProduct: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  selectedProductText: {
    fontSize: 16,
    color: '#333',
  },
  patternGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  patternCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedPatternCard: {
    borderColor: '#800000',
    borderWidth: 2,
  },
  patternImage: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    marginBottom: 8,
  },
  patternName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  patternDescription: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  patternMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  patternComplexity: {
    fontSize: 11,
    color: '#666',
  },
  patternTime: {
    fontSize: 11,
    color: '#800000',
  },
  customPatternToggle: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  customPatternToggleActive: {
    backgroundColor: '#e8f5e8',
    borderColor: '#28a745',
  },
  customPatternToggleText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  colorCard: {
    width: '30%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  colorCardUnavailable: {
    opacity: 0.5,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 8,
  },
  colorName: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  uploadButton: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadButtonText: {
    fontSize: 16,
    color: '#800000',
    fontWeight: '600',
  },
  uploadedImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  uploadedImageContainer: {
    position: 'relative',
    marginRight: 8,
    marginBottom: 8,
  },
  uploadedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#dc3545',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sizeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sizeCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  selectedSizeCard: {
    borderColor: '#800000',
    borderWidth: 2,
  },
  sizeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  sizeDimensions: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  sizePrice: {
    fontSize: 14,
    color: '#800000',
    fontWeight: 'bold',
  },
  materialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  materialCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  materialCardUnavailable: {
    opacity: 0.5,
  },
  selectedMaterialCard: {
    borderColor: '#800000',
    borderWidth: 2,
  },
  materialName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  materialDescription: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  materialPrice: {
    fontSize: 12,
    color: '#800000',
    fontWeight: 'bold',
  },
  outOfStockText: {
    fontSize: 11,
    color: '#dc3545',
    fontWeight: 'bold',
    marginTop: 4,
  },
  urgencyOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  urgencyCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  selectedUrgencyCard: {
    borderColor: '#800000',
    borderWidth: 2,
  },
  urgencyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  urgencyDescription: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  contactOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  contactCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  selectedContactCard: {
    borderColor: '#800000',
    borderWidth: 2,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  priceSummary: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  priceSummaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 16,
    color: '#333',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#800000',
  },
  priceNote: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  navigationButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  navButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  previousButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 8,
  },
  nextButton: {
    backgroundColor: '#800000',
    marginLeft: 8,
  },
  previousButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  previewContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closePreview: {
    fontSize: 24,
    color: '#666',
  },
  previewContent: {
    flex: 1,
    padding: 20,
  },
  previewSection: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 24,
    marginBottom: 12,
  },
});

export default ModernCustomOrderWizard;
