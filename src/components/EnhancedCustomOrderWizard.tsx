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
  Image
} from 'react-native';
// Using expo-image-picker for Expo Go compatibility
import * as ImagePicker from 'expo-image-picker';
// import { launchImageLibrary } from 'react-native-image-picker'; // For production build
import { Product, CustomOrder } from '../services/apiTypes';
import api from '../services/api';

interface DesignPattern {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  category: string;
  complexity: 'simple' | 'medium' | 'complex';
}

interface ColorOption {
  name: string;
  hex: string;
  available: boolean;
}

interface MaterialOption {
  name: string;
  description: string;
  pricePerUnit: number;
  unit: string;
  inStock: boolean;
}

interface SizeOption {
  name: string;
  dimensions: string;
  basePrice: number;
}

interface EnhancedCustomOrderWizardProps {
  onBack: () => void;
  onSubmit: (customOrder: any) => void;
  selectedProduct?: Product;
}

const { width: screenWidth } = Dimensions.get('window');

const EnhancedCustomOrderWizard: React.FC<EnhancedCustomOrderWizardProps> = ({
  onBack,
  onSubmit,
  selectedProduct
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  
  // Form data
  const [orderDetails, setOrderDetails] = useState({
    productType: selectedProduct?.id || null,
    category: '',
    quantity: 1,
    size: '',
    urgency: 'normal' as 'normal' | 'rush' | 'express',
    budget: '',
    specifications: '',
    specialInstructions: ''
  });

  const [designSelection, setDesignSelection] = useState({
    pattern: null as DesignPattern | null,
    customPattern: false,
    customPatternDescription: '',
    uploadedImages: [] as string[],
    colorScheme: [] as ColorOption[],
    materialPreference: '',
    style: '',
    inspiration: ''
  });

  const [contactInfo, setContactInfo] = useState({
    name: '',
    email: '',
    phone: '',
    deliveryAddress: '',
    deliveryDate: '',
    preferredContact: 'email' as 'email' | 'phone' | 'whatsapp'
  });

  const [availablePatterns, setAvailablePatterns] = useState<DesignPattern[]>([]);
  const [availableColors, setAvailableColors] = useState<ColorOption[]>([]);
  const [availableMaterials, setAvailableMaterials] = useState<MaterialOption[]>([]);
  const [availableSizes, setAvailableSizes] = useState<SizeOption[]>([]);

  const totalSteps = 4;

  useEffect(() => {
    loadCustomizationOptions();
  }, []);

  const loadCustomizationOptions = async () => {
    try {
      setLoading(true);
      
      // Mock data - in production, this would come from your API
      const mockPatterns: DesignPattern[] = [
        {
          id: '1',
          name: 'Traditional Yakan Weave',
          description: 'Classic geometric patterns in vibrant colors',
          imageUrl: 'pattern1.jpg',
          price: 500,
          category: 'Traditional',
          complexity: 'medium'
        },
        {
          id: '2',
          name: 'Modern Fusion',
          description: 'Contemporary take on traditional designs',
          imageUrl: 'pattern2.jpg',
          price: 750,
          category: 'Modern',
          complexity: 'complex'
        },
        {
          id: '3',
          name: 'Minimalist',
          description: 'Simple, clean patterns for modern aesthetics',
          imageUrl: 'pattern3.jpg',
          price: 300,
          category: 'Modern',
          complexity: 'simple'
        }
      ];

      const mockColors: ColorOption[] = [
        { name: 'Crimson Red', hex: '#DC143C', available: true },
        { name: 'Ocean Blue', hex: '#4169E1', available: true },
        { name: 'Forest Green', hex: '#228B22', available: true },
        { name: 'Sunset Orange', hex: '#FF8C00', available: true },
        { name: 'Royal Purple', hex: '#7851A9', available: true },
        { name: 'Golden Yellow', hex: '#FFD700', available: true }
      ];

      const mockMaterials: MaterialOption[] = [
        { name: 'Cotton Thread', description: 'Soft, breathable, traditional', pricePerUnit: 50, unit: 'meter', inStock: true },
        { name: 'Silk Thread', description: 'Luxurious, smooth finish', pricePerUnit: 120, unit: 'meter', inStock: true },
        { name: 'Wool Thread', description: 'Warm, textured feel', pricePerUnit: 80, unit: 'meter', inStock: true },
        { name: 'Bamboo Fiber', description: 'Eco-friendly, soft', pricePerUnit: 90, unit: 'meter', inStock: true }
      ];

      const mockSizes: SizeOption[] = [
        { name: 'Small', dimensions: '30x40 cm', basePrice: 500 },
        { name: 'Medium', dimensions: '50x70 cm', basePrice: 800 },
        { name: 'Large', dimensions: '70x100 cm', basePrice: 1200 },
        { name: 'Extra Large', dimensions: '100x140 cm', basePrice: 1800 }
      ];

      setAvailablePatterns(mockPatterns);
      setAvailableColors(mockColors);
      setAvailableMaterials(mockMaterials);
      setAvailableSizes(mockSizes);
    } catch (error) {
      console.error('Failed to load customization options:', error);
      Alert.alert('Error', 'Failed to load customization options');
    } finally {
      setLoading(false);
    }
  };

  const calculateEstimatedPrice = () => {
    let basePrice = 0;
    
    // Base price from size
    const selectedSize = availableSizes.find(s => s.name === orderDetails.size);
    if (selectedSize) {
      basePrice = selectedSize.basePrice;
    }

    // Pattern price
    if (designSelection.pattern) {
      basePrice += designSelection.pattern.price;
    }

    // Material cost
    const selectedMaterial = availableMaterials.find(m => m.name === designSelection.materialPreference);
    if (selectedMaterial) {
      basePrice += selectedMaterial.pricePerUnit * 2; // Assuming 2 units
    }

    // Urgency multiplier
    let urgencyMultiplier = 1;
    if (orderDetails.urgency === 'rush') urgencyMultiplier = 1.5;
    if (orderDetails.urgency === 'express') urgencyMultiplier = 2;

    // Quantity discount
    let quantityMultiplier = 1;
    if (orderDetails.quantity >= 5) quantityMultiplier = 0.9;
    if (orderDetails.quantity >= 10) quantityMultiplier = 0.85;

    return Math.round(basePrice * urgencyMultiplier * quantityMultiplier * orderDetails.quantity);
  };

  const handleImageUpload = async () => {
    // Request permission first
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Please allow access to your photo library');
      return;
    }

    // Launch image picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 5,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets
        .filter(asset => asset.uri)
        .map(asset => asset.uri);
      
      setDesignSelection({
        ...designSelection,
        uploadedImages: [...designSelection.uploadedImages, ...newImages].slice(0, 5)
      });
    }
  };

  const removeUploadedImage = (index: number) => {
    setDesignSelection({
      ...designSelection,
      uploadedImages: designSelection.uploadedImages.filter((_, i) => i !== index)
    });
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        if (!orderDetails.category) {
          Alert.alert('Error', 'Please select a category');
          return false;
        }
        if (!orderDetails.size) {
          Alert.alert('Error', 'Please select a size');
          return false;
        }
        if (orderDetails.quantity < 1) {
          Alert.alert('Error', 'Quantity must be at least 1');
          return false;
        }
        break;
      
      case 2:
        if (!designSelection.pattern && !designSelection.customPattern) {
          Alert.alert('Error', 'Please select a pattern or choose custom design');
          return false;
        }
        if (designSelection.customPattern && !designSelection.customPatternDescription.trim()) {
          Alert.alert('Error', 'Please describe your custom pattern');
          return false;
        }
        break;
      
      case 3:
        if (!contactInfo.name.trim()) {
          Alert.alert('Error', 'Please enter your name');
          return false;
        }
        if (!contactInfo.email.trim() || !contactInfo.email.includes('@')) {
          Alert.alert('Error', 'Please enter a valid email');
          return false;
        }
        if (!contactInfo.phone.trim()) {
          Alert.alert('Error', 'Please enter your phone number');
          return false;
        }
        if (!contactInfo.deliveryAddress.trim()) {
          Alert.alert('Error', 'Please enter your delivery address');
          return false;
        }
        break;
    }
    
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateCurrentStep()) return;

    try {
      setSubmitting(true);
      
      const customOrderData = {
        ...orderDetails,
        design: designSelection,
        contact: contactInfo,
        estimatedPrice: calculateEstimatedPrice(),
        status: 'pending' as const,
        createdAt: new Date().toISOString()
      };

      // In a real app, you would send this to your backend
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API call

      onSubmit(customOrderData);
    } catch (error: any) {
      console.error('Failed to submit custom order:', error);
      Alert.alert('Error', 'Failed to submit custom order');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {[1, 2, 3, 4].map((step) => (
        <View key={step} style={styles.stepItem}>
          <View style={[
            styles.stepCircle,
            step === currentStep && styles.stepCircleActive,
            step < currentStep && styles.stepCircleCompleted
          ]}>
            <Text style={[
              styles.stepNumber,
              step === currentStep && styles.stepNumberActive,
              step < currentStep && styles.stepNumberCompleted
            ]}>
              {step < currentStep ? '✓' : step}
            </Text>
          </View>
          <Text style={[
            styles.stepLabel,
            step === currentStep && styles.stepLabelActive
          ]}>
            {step === 1 && 'Details'}
            {step === 2 && 'Design'}
            {step === 3 && 'Contact'}
            {step === 4 && 'Review'}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Order Details</Text>
      
      <View style={styles.formGroup}>
        <Text style={styles.label}>Product Category</Text>
        <View style={styles.categoryGrid}>
          {['Clothing', 'Accessories', 'Home Decor', 'Textiles'].map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                orderDetails.category === category && styles.categoryChipActive
              ]}
              onPress={() => setOrderDetails({ ...orderDetails, category })}
            >
              <Text style={[
                styles.categoryChipText,
                orderDetails.category === category && styles.categoryChipTextActive
              ]}>
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Size</Text>
        <View style={styles.sizeGrid}>
          {availableSizes.map((size) => (
            <TouchableOpacity
              key={size.name}
              style={[
                styles.sizeCard,
                orderDetails.size === size.name && styles.sizeCardActive
              ]}
              onPress={() => setOrderDetails({ ...orderDetails, size: size.name })}
            >
              <Text style={[
                styles.sizeName,
                orderDetails.size === size.name && styles.sizeNameActive
              ]}>
                {size.name}
              </Text>
              <Text style={styles.sizeDimensions}>{size.dimensions}</Text>
              <Text style={styles.sizePrice}>₱{size.basePrice}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Quantity</Text>
        <View style={styles.quantitySelector}>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => setOrderDetails({ 
              ...orderDetails, 
              quantity: Math.max(1, orderDetails.quantity - 1) 
            })}
          >
            <Text style={styles.quantityButtonText}>-</Text>
          </TouchableOpacity>
          <Text style={styles.quantityValue}>{orderDetails.quantity}</Text>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => setOrderDetails({ 
              ...orderDetails, 
              quantity: orderDetails.quantity + 1 
            })}
          >
            <Text style={styles.quantityButtonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Urgency</Text>
        <View style={styles.urgencyOptions}>
          {[
            { key: 'normal', label: 'Normal (2-3 weeks)', multiplier: 1 },
            { key: 'rush', label: 'Rush (1-2 weeks)', multiplier: 1.5 },
            { key: 'express', label: 'Express (1 week)', multiplier: 2 }
          ].map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.urgencyOption,
                orderDetails.urgency === option.key && styles.urgencyOptionActive
              ]}
              onPress={() => setOrderDetails({ 
                ...orderDetails, 
                urgency: option.key as any 
              })}
            >
              <Text style={[
                styles.urgencyLabel,
                orderDetails.urgency === option.key && styles.urgencyLabelActive
              ]}>
                {option.label}
              </Text>
              <Text style={styles.urgencyMultiplier}>
                {option.multiplier}x price
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Budget (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your budget range"
          value={orderDetails.budget}
          onChangeText={(text) => setOrderDetails({ ...orderDetails, budget: text })}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Specifications</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe your requirements in detail..."
          value={orderDetails.specifications}
          onChangeText={(text) => setOrderDetails({ ...orderDetails, specifications: text })}
          multiline
          numberOfLines={4}
        />
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Design Selection</Text>
      
      <View style={styles.formGroup}>
        <Text style={styles.label}>Pattern Type</Text>
        
        <TouchableOpacity
          style={[
            styles.patternToggle,
            !designSelection.customPattern && styles.patternToggleActive
          ]}
          onPress={() => setDesignSelection({ ...designSelection, customPattern: false })}
        >
          <Text style={[
            styles.patternToggleText,
            !designSelection.customPattern && styles.patternToggleTextActive
          ]}>
            Choose Existing Pattern
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.patternToggle,
            designSelection.customPattern && styles.patternToggleActive
          ]}
          onPress={() => setDesignSelection({ ...designSelection, customPattern: true })}
        >
          <Text style={[
            styles.patternToggleText,
            designSelection.customPattern && styles.patternToggleTextActive
          ]}>
            Custom Design
          </Text>
        </TouchableOpacity>
      </View>

      {!designSelection.customPattern ? (
        <View style={styles.formGroup}>
          <Text style={styles.label}>Select Pattern</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {availablePatterns.map((pattern) => (
              <TouchableOpacity
                key={pattern.id}
                style={[
                  styles.patternCard,
                  designSelection.pattern?.id === pattern.id && styles.patternCardActive
                ]}
                onPress={() => setDesignSelection({ ...designSelection, pattern })}
              >
                <View style={styles.patternImagePlaceholder}>
                  <Text style={styles.patternImagePlaceholderText}>🎨</Text>
                </View>
                <Text style={styles.patternName}>{pattern.name}</Text>
                <Text style={styles.patternDescription}>{pattern.description}</Text>
                <Text style={styles.patternPrice}>₱{pattern.price}</Text>
                <View style={styles.complexityBadge}>
                  <Text style={styles.complexityText}>{pattern.complexity}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : (
        <View style={styles.formGroup}>
          <Text style={styles.label}>Describe Your Custom Pattern</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your custom design ideas, motifs, or patterns..."
            value={designSelection.customPatternDescription}
            onChangeText={(text) => setDesignSelection({ 
              ...designSelection, 
              customPatternDescription: text 
            })}
            multiline
            numberOfLines={4}
          />
        </View>
      )}

      <View style={styles.formGroup}>
        <Text style={styles.label}>Color Scheme</Text>
        <View style={styles.colorGrid}>
          {availableColors.map((color) => (
            <TouchableOpacity
              key={color.name}
              style={[
                styles.colorOption,
                !color.available && styles.colorOptionDisabled,
                designSelection.colorScheme.some(c => c.name === color.name) && styles.colorOptionSelected
              ]}
              onPress={() => {
                if (color.available) {
                  const isSelected = designSelection.colorScheme.some(c => c.name === color.name);
                  if (isSelected) {
                    setDesignSelection({
                      ...designSelection,
                      colorScheme: designSelection.colorScheme.filter(c => c.name !== color.name)
                    });
                  } else {
                    setDesignSelection({
                      ...designSelection,
                      colorScheme: [...designSelection.colorScheme, color]
                    });
                  }
                }
              }}
            >
              <View style={[
                styles.colorCircle,
                { backgroundColor: color.hex },
                !color.available && styles.colorCircleDisabled
              ]} />
              <Text style={styles.colorName}>{color.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Material Preference</Text>
        <View style={styles.materialGrid}>
          {availableMaterials.map((material) => (
            <TouchableOpacity
              key={material.name}
              style={[
                styles.materialCard,
                !material.inStock && styles.materialCardDisabled,
                designSelection.materialPreference === material.name && styles.materialCardActive
              ]}
              onPress={() => {
                if (material.inStock) {
                  setDesignSelection({
                    ...designSelection,
                    materialPreference: material.name
                  });
                }
              }}
            >
              <Text style={[
                styles.materialName,
                !material.inStock && styles.materialNameDisabled,
                designSelection.materialPreference === material.name && styles.materialNameActive
              ]}>
                {material.name}
              </Text>
              <Text style={styles.materialDescription}>{material.description}</Text>
              <Text style={styles.materialPrice}>
                ₱{material.pricePerUnit}/{material.unit}
              </Text>
              {!material.inStock && (
                <Text style={styles.outOfStockText}>Out of Stock</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Upload Inspiration Images</Text>
        <TouchableOpacity style={styles.uploadButton} onPress={handleImageUpload}>
          <Text style={styles.uploadButtonText}>📷 Upload Images</Text>
        </TouchableOpacity>
        
        {designSelection.uploadedImages.length > 0 && (
          <View style={styles.uploadedImages}>
            {designSelection.uploadedImages.map((image, index) => (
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
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Contact Information</Text>
      
      <View style={styles.formGroup}>
        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          value={contactInfo.name}
          onChangeText={(text) => setContactInfo({ ...contactInfo, name: text })}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email"
          value={contactInfo.email}
          onChangeText={(text) => setContactInfo({ ...contactInfo, email: text })}
          keyboardType="email-address"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your phone number"
          value={contactInfo.phone}
          onChangeText={(text) => setContactInfo({ ...contactInfo, phone: text })}
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Preferred Contact Method</Text>
        <View style={styles.contactMethodGrid}>
          {[
            { key: 'email', label: 'Email', icon: '📧' },
            { key: 'phone', label: 'Phone', icon: '📞' },
            { key: 'whatsapp', label: 'WhatsApp', icon: '💬' }
          ].map((method) => (
            <TouchableOpacity
              key={method.key}
              style={[
                styles.contactMethodCard,
                contactInfo.preferredContact === method.key && styles.contactMethodCardActive
              ]}
              onPress={() => setContactInfo({ 
                ...contactInfo, 
                preferredContact: method.key as any 
              })}
            >
              <Text style={styles.contactMethodIcon}>{method.icon}</Text>
              <Text style={styles.contactMethodLabel}>{method.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Delivery Address</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Enter your complete delivery address"
          value={contactInfo.deliveryAddress}
          onChangeText={(text) => setContactInfo({ ...contactInfo, deliveryAddress: text })}
          multiline
          numberOfLines={3}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Preferred Delivery Date</Text>
        <TextInput
          style={styles.input}
          placeholder="MM/DD/YYYY"
          value={contactInfo.deliveryDate}
          onChangeText={(text) => setContactInfo({ ...contactInfo, deliveryDate: text })}
        />
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Review Your Order</Text>
      
      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Order Summary</Text>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Category:</Text>
          <Text style={styles.reviewValue}>{orderDetails.category}</Text>
        </View>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Size:</Text>
          <Text style={styles.reviewValue}>{orderDetails.size}</Text>
        </View>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Quantity:</Text>
          <Text style={styles.reviewValue}>{orderDetails.quantity}</Text>
        </View>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Urgency:</Text>
          <Text style={styles.reviewValue}>{orderDetails.urgency}</Text>
        </View>
        
        {designSelection.pattern && (
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Pattern:</Text>
            <Text style={styles.reviewValue}>{designSelection.pattern.name}</Text>
          </View>
        )}
        
        {designSelection.colorScheme.length > 0 && (
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Colors:</Text>
            <Text style={styles.reviewValue}>
              {designSelection.colorScheme.map(c => c.name).join(', ')}
            </Text>
          </View>
        )}
        
        {designSelection.materialPreference && (
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Material:</Text>
            <Text style={styles.reviewValue}>{designSelection.materialPreference}</Text>
          </View>
        )}
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Estimated Price:</Text>
          <Text style={styles.reviewPrice}>₱{calculateEstimatedPrice()}</Text>
        </View>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Contact Information</Text>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Name:</Text>
          <Text style={styles.reviewValue}>{contactInfo.name}</Text>
        </View>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Email:</Text>
          <Text style={styles.reviewValue}>{contactInfo.email}</Text>
        </View>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Phone:</Text>
          <Text style={styles.reviewValue}>{contactInfo.phone}</Text>
        </View>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Delivery Address:</Text>
          <Text style={styles.reviewValue}>{contactInfo.deliveryAddress}</Text>
        </View>
        
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Preferred Date:</Text>
          <Text style={styles.reviewValue}>{contactInfo.deliveryDate || 'Not specified'}</Text>
        </View>
      </View>

      {orderDetails.specifications && (
        <View style={styles.reviewSection}>
          <Text style={styles.reviewSectionTitle}>Specifications</Text>
          <Text style={styles.reviewText}>{orderDetails.specifications}</Text>
        </View>
      )}

      {designSelection.customPatternDescription && (
        <View style={styles.reviewSection}>
          <Text style={styles.reviewSectionTitle}>Custom Pattern Description</Text>
          <Text style={styles.reviewText}>{designSelection.customPatternDescription}</Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={styles.loadingText}>Loading customization options...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Custom Order Wizard</Text>
        <TouchableOpacity onPress={() => setShowPreview(true)}>
          <Text style={styles.previewButton}>👁️</Text>
        </TouchableOpacity>
      </View>

      {renderStepIndicator()}

      <ScrollView style={styles.content}>
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
        {currentStep === 4 && renderStep4()}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerActions}>
          {currentStep > 1 && (
            <TouchableOpacity
              style={styles.previousButton}
              onPress={handlePrevious}
            >
              <Text style={styles.previousButtonText}>Previous</Text>
            </TouchableOpacity>
          )}
          
          {currentStep < totalSteps ? (
            <TouchableOpacity
              style={styles.nextButton}
              onPress={handleNext}
            >
              <Text style={styles.nextButtonText}>Next</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>
                  Submit Order - ₱{calculateEstimatedPrice()}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Preview Modal */}
      <Modal
        visible={showPreview}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Order Preview</Text>
            <TouchableOpacity onPress={() => setShowPreview(false)}>
              <Text style={styles.modalCloseButton}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <Text style={styles.previewTitle}>Estimated Price: ₱{calculateEstimatedPrice()}</Text>
            <Text style={styles.previewDescription}>
              This is an estimate based on your selections. Final price may vary based on complexity and material availability.
            </Text>
            
            <View style={styles.previewBreakdown}>
              <Text style={styles.previewBreakdownTitle}>Price Breakdown:</Text>
              <Text style={styles.previewBreakdownItem}>• Base price: ₱{availableSizes.find(s => s.name === orderDetails.size)?.basePrice || 0}</Text>
              {designSelection.pattern && (
                <Text style={styles.previewBreakdownItem}>
                  • Pattern ({designSelection.pattern.name}): ₱{designSelection.pattern.price}
                </Text>
              )}
              <Text style={styles.previewBreakdownItem}>
                • Urgency multiplier: {orderDetails.urgency === 'normal' ? '1x' : orderDetails.urgency === 'rush' ? '1.5x' : '2x'}
              </Text>
              <Text style={styles.previewBreakdownItem}>
                • Quantity: {orderDetails.quantity} {orderDetails.quantity > 1 ? 'items' : 'item'}
              </Text>
            </View>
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
    color: '#6c757d',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2c3e50',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
  },
  previewButton: {
    fontSize: 20,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: '#e74c3c',
  },
  stepCircleCompleted: {
    backgroundColor: '#28a745',
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
  },
  stepNumberActive: {
    color: 'white',
  },
  stepNumberCompleted: {
    color: 'white',
  },
  stepLabel: {
    fontSize: 12,
    color: '#6c757d',
  },
  stepLabelActive: {
    color: '#e74c3c',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stepContent: {
    paddingBottom: 20,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  categoryChipActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
  },
  categoryChipTextActive: {
    color: 'white',
  },
  sizeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sizeCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    alignItems: 'center',
  },
  sizeCardActive: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  sizeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  sizeNameActive: {
    color: '#e74c3c',
  },
  sizeDimensions: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  sizePrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e74c3c',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e74c3c',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: '600',
  },
  quantityValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    minWidth: 40,
    textAlign: 'center',
  },
  urgencyOptions: {
    gap: 8,
  },
  urgencyOption: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  urgencyOptionActive: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  urgencyLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  urgencyLabelActive: {
    color: '#e74c3c',
  },
  urgencyMultiplier: {
    fontSize: 12,
    color: '#6c757d',
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  patternToggle: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    marginBottom: 12,
  },
  patternToggleActive: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  patternToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
  },
  patternToggleTextActive: {
    color: '#e74c3c',
  },
  patternCard: {
    width: 200,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  patternCardActive: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  patternImagePlaceholder: {
    width: '100%',
    height: 100,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  patternImagePlaceholderText: {
    fontSize: 32,
  },
  patternName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  patternDescription: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 8,
  },
  patternPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e74c3c',
    marginBottom: 8,
  },
  complexityBadge: {
    backgroundColor: '#e9ecef',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  complexityText: {
    fontSize: 10,
    color: '#6c757d',
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    alignItems: 'center',
  },
  colorOptionDisabled: {
    opacity: 0.5,
  },
  colorOptionSelected: {
    transform: [{ scale: 1.1 }],
  },
  colorCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: 4,
  },
  colorCircleDisabled: {
    backgroundColor: '#e9ecef',
  },
  colorName: {
    fontSize: 10,
    color: '#2c3e50',
  },
  materialGrid: {
    gap: 8,
  },
  materialCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  materialCardDisabled: {
    opacity: 0.5,
  },
  materialCardActive: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  materialName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  materialNameDisabled: {
    color: '#6c757d',
  },
  materialNameActive: {
    color: '#e74c3c',
  },
  materialDescription: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  materialPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e74c3c',
  },
  outOfStockText: {
    fontSize: 12,
    color: '#dc3545',
    fontWeight: '600',
    marginTop: 4,
  },
  uploadButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadedImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  uploadedImageContainer: {
    position: 'relative',
  },
  uploadedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#dc3545',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  contactMethodGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  contactMethodCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    alignItems: 'center',
  },
  contactMethodCardActive: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  contactMethodIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  contactMethodLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2c3e50',
  },
  reviewSection: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reviewSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  reviewItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  reviewLabel: {
    fontSize: 14,
    color: '#6c757d',
    flex: 1,
  },
  reviewValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    flex: 2,
    textAlign: 'right',
  },
  reviewPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: '#e74c3c',
  },
  reviewText: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20,
  },
  footer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  footerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  previousButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  previousButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
  },
  nextButton: {
    flex: 2,
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  submitButton: {
    flex: 2,
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#6c757d',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
  },
  modalCloseButton: {
    fontSize: 24,
    color: '#6c757d',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  previewTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#e74c3c',
    marginBottom: 12,
  },
  previewDescription: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
    marginBottom: 20,
  },
  previewBreakdown: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
  },
  previewBreakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  previewBreakdownItem: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 4,
  },
});

export default EnhancedCustomOrderWizard;
