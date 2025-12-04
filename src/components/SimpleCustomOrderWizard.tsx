import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Dimensions,
  TouchableHighlight,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Image,
  FlatList
} from 'react-native';
import api from '../services/api';

interface SimpleCustomOrderWizardProps {
  onBack: () => void;
  onSubmit: (customOrder: any) => void;
}

const { width: screenWidth } = Dimensions.get('window');

// Mock pattern data for Step 1
const mockPatterns = [
  {
    id: 'diamond',
    name: 'Geometric Diamond',
    description: 'Traditional diamond pattern symbolizing strength and unity',
    image: 'https://picsum.photos/seed/diamond/200/200.jpg',
    colors: ['#dc2626', '#ea580c', '#f59e0b'],
    difficulty: 'easy'
  },
  {
    id: 'wave',
    name: 'Ocean Wave',
    description: 'Flowing wave design representing the ocean\'s rhythm',
    image: 'https://picsum.photos/seed/wave/200/200.jpg',
    colors: ['#0284c7', '#0ea5e9', '#38bdf8'],
    difficulty: 'medium'
  },
  {
    id: 'spiral',
    name: 'Sacred Spiral',
    description: 'Circular spiral motif representing eternity and continuity',
    image: 'https://picsum.photos/seed/spiral/200/200.jpg',
    colors: ['#7c3aed', '#8b5cf6', '#a78bfa'],
    difficulty: 'hard'
  },
  {
    id: 'flower',
    name: 'Tropical Flower',
    description: 'Exotic flower pattern inspired by Yakan flora',
    image: 'https://picsum.photos/seed/flower/200/200.jpg',
    colors: ['#dc2626', '#f59e0b', '#10b981'],
    difficulty: 'medium'
  },
  {
    id: 'zigzag',
    name: 'Lightning Zigzag',
    description: 'Dynamic zigzag pattern representing energy and power',
    image: 'https://picsum.photos/seed/zigzag/200/200.jpg',
    colors: ['#1f2937', '#6b7280', '#d1d5db'],
    difficulty: 'easy'
  },
  {
    id: 'star',
    name: 'Morning Star',
    description: 'Eight-pointed star pattern symbolizing guidance',
    image: 'https://picsum.photos/seed/star/200/200.jpg',
    colors: ['#fbbf24', '#f59e0b', '#d97706'],
    difficulty: 'medium'
  }
];

// Mock color data for Step 2
const mockColors = [
  { name: 'Crimson Red', hex: '#DC143C' },
  { name: 'Royal Blue', hex: '#4169E1' },
  { name: 'Forest Green', hex: '#228B22' },
  { name: 'Sunset Orange', hex: '#FF6347' },
  { name: 'Royal Purple', hex: '#7851A9' },
  { name: 'Golden Yellow', hex: '#FFD700' },
  { name: 'Deep Black', hex: '#000000' },
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Silver Gray', hex: '#C0C0C0' },
  { name: 'Brown Earth', hex: '#8B4513' }
];

const SimpleCustomOrderWizard: React.FC<SimpleCustomOrderWizardProps> = ({
  onBack,
  onSubmit
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(1));
  const [focusedField, setFocusedField] = useState<string>('');
  const [selectedPattern, setSelectedPattern] = useState<any>(null);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  
  const [orderData, setOrderData] = useState({
    // Step 1: Pattern Selection
    pattern: null as any,
    customPatternDescription: '',
    
    // Step 2: Color Customization  
    primaryColor: '',
    secondaryColor: '',
    accentColor: '',
    colorCustomizationNotes: '',
    
    // Step 3: Details & Address
    name: '',
    email: '',
    phone: '',
    deliveryAddress: '',
    quantity: '1',
    size: '',
    material: '',
    specialInstructions: '',
    budgetRange: '',
    urgentDelivery: false
  });

  const updateOrderData = (field: string, value: string | any) => {
    setOrderData(prev => ({ ...prev, [field]: value }));
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        if (!orderData.pattern && !orderData.customPatternDescription) {
          Alert.alert('Validation Error', 'Please select a pattern or describe your custom pattern');
          return false;
        }
        break;
      case 2:
        if (!orderData.primaryColor) {
          Alert.alert('Validation Error', 'Please select a primary color');
          return false;
        }
        break;
      case 3:
        if (!orderData.name || !orderData.email || !orderData.phone || !orderData.deliveryAddress) {
          Alert.alert('Validation Error', 'Please fill in all contact and delivery information');
          return false;
        }
        break;
    }
    return true;
  };

  const animateStepTransition = () => {
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0.3,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleNext = (e?: any) => {
    if (e && e.stopPropagation) {
      e.stopPropagation();
    }
    
    
    if (validateCurrentStep()) {
      if (currentStep < 3) {
        animateStepTransition();
        setCurrentStep(currentStep + 1);
      } else {
        handleSubmit();
      }
    } else {
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      animateStepTransition();
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      
      const customOrderData = {
        pattern: orderData.pattern?.name || 'Custom Pattern',
        custom_pattern_description: orderData.customPatternDescription,
        primary_color: orderData.primaryColor,
        secondary_color: orderData.secondaryColor,
        accent_color: orderData.accentColor,
        color_customization_notes: orderData.colorCustomizationNotes,
        name: orderData.name,
        email: orderData.email,
        phone: orderData.phone,
        delivery_address: orderData.deliveryAddress,
        quantity: parseInt(orderData.quantity) || 1,
        size: orderData.size,
        material: orderData.material,
        special_instructions: orderData.specialInstructions,
        budget_range: orderData.budgetRange,
        urgent_delivery: orderData.urgentDelivery,
        estimated_price: 1000
      };

      const response = await api.post('/custom-orders', customOrderData);
      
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

  const getProgressPercentage = () => {
    return (currentStep / 3) * 100;
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicatorContainer}>
      {/* Progress Bar */}
      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: `${getProgressPercentage()}%` }]} />
        </View>
        <Text style={styles.progressText}>Step {currentStep} of 3</Text>
      </View>

      {/* Step Circles */}
      <View style={styles.stepIndicator}>
        {[1, 2, 3].map((step, index) => (
          <React.Fragment key={step}>
            <View style={styles.stepItemContainer}>
              <View
                style={[
                  styles.stepCircle,
                  currentStep === step && styles.activeStepCircle,
                  currentStep > step && styles.completedStepCircle
                ]}
              >
                <Text style={[
                  styles.stepCircleText,
                  currentStep === step && styles.activeStepCircleText,
                  currentStep > step && styles.completedStepCircleText
                ]}>
                  {currentStep > step ? '✓' : step}
                </Text>
              </View>
              <Text style={[
                styles.stepLabel,
                currentStep === step && styles.activeStepLabel,
                currentStep > step && styles.completedStepLabel
              ]}>
                {step === 1 ? 'Pattern' : step === 2 ? 'Colors' : 'Details'}
              </Text>
            </View>
            {index < 2 && (
              <View style={[
                styles.stepConnector,
                currentStep > step && styles.completedStepConnector
              ]} />
            )}
          </React.Fragment>
        ))}
      </View>
    </View>
  );

  const renderInput = (
    label: string,
    field: string,
    placeholder: string,
    options: {
      multiline?: boolean;
      numberOfLines?: number;
      keyboardType?: any;
      required?: boolean;
      maxLength?: number;
      helperText?: string;
    } = {}
  ) => {
    const isFocused = focusedField === field;
    const hasValue = orderData[field as keyof typeof orderData].length > 0;
    const showCharCount = options.multiline && options.maxLength;

    return (
      <View style={styles.formGroup}>
        <View style={styles.labelContainer}>
          <Text style={styles.label}>
            {label}
            {options.required && <Text style={styles.requiredStar}> *</Text>}
          </Text>
          {showCharCount && (
            <Text style={styles.charCount}>
              {orderData[field as keyof typeof orderData].length}/{options.maxLength}
            </Text>
          )}
        </View>
        {options.helperText && (
          <Text style={styles.helperText}>{options.helperText}</Text>
        )}
        <TextInput
          style={[
            styles.input,
            options.multiline && styles.textArea,
            isFocused && styles.inputFocused,
            hasValue && styles.inputFilled
          ]}
          value={orderData[field as keyof typeof orderData]}
          onChangeText={(value) => updateOrderData(field, value)}
          onFocus={() => setFocusedField(field)}
          onBlur={() => setFocusedField('')}
          placeholder={placeholder}
          placeholderTextColor="#999"
          multiline={options.multiline}
          numberOfLines={options.numberOfLines}
          keyboardType={options.keyboardType}
          maxLength={options.maxLength}
        />
      </View>
    );
  };

  const renderStep1 = () => (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ScrollView 
        style={styles.stepContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.stepHeader}>
          <Text style={styles.stepTitle}>Choose Your Pattern</Text>
          <Text style={styles.stepSubtitle}>Select a pattern that inspires your custom design</Text>
        </View>

        {/* Pattern Grid */}
        <View style={styles.patternGrid}>
          {mockPatterns.map((pattern) => (
            <TouchableOpacity
              key={pattern.id}
              style={[
                styles.patternCard,
                orderData.pattern?.id === pattern.id && styles.selectedPatternCard
              ]}
              onPress={() => {
                setSelectedPattern(pattern);
                updateOrderData('pattern', pattern);
              }}
              activeOpacity={0.8}
            >
              <Image source={{ uri: pattern.image }} style={styles.patternImage} />
              <View style={styles.patternInfo}>
                <Text style={styles.patternName}>{pattern.name}</Text>
                <Text style={styles.patternDescription} numberOfLines={2}>
                  {pattern.description}
                </Text>
                <View style={styles.patternColors}>
                  {pattern.colors.slice(0, 3).map((color, index) => (
                    <View
                      key={index}
                      style={[styles.colorDot, { backgroundColor: color }]}
                    />
                  ))}
                </View>
                <View style={styles.patternMeta}>
                  <Text style={[
                    styles.difficulty,
                    { color: pattern.difficulty === 'easy' ? '#10b981' : 
                           pattern.difficulty === 'medium' ? '#f59e0b' : '#ef4444' }
                  ]}>
                    {pattern.difficulty}
                  </Text>
                </View>
              </View>
              {orderData.pattern?.id === pattern.id && (
                <View style={styles.selectedOverlay}>
                  <Text style={styles.selectedIcon}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Custom Pattern Option */}
        <View style={styles.customPatternSection}>
          <TouchableOpacity
            style={[
              styles.customPatternToggle,
              orderData.customPatternDescription && styles.customPatternToggleActive
            ]}
            onPress={() => {
              updateOrderData('pattern', null);
              updateOrderData('customPatternDescription', orderData.customPatternDescription || 'Describe your custom pattern...');
            }}
          >
            <Text style={[
              styles.customPatternToggleText,
              orderData.customPatternDescription && { color: 'white' }
            ]}>
              {orderData.customPatternDescription ? '✓ Custom Pattern Selected' : '+ Create Custom Pattern'}
            </Text>
          </TouchableOpacity>

          {orderData.customPatternDescription && (
            <TextInput
              style={[styles.input, styles.textArea]}
              value={orderData.customPatternDescription}
              onChangeText={(value) => updateOrderData('customPatternDescription', value)}
              placeholder="Describe your custom pattern design..."
              multiline
              numberOfLines={4}
              onFocus={() => setFocusedField('customPatternDescription')}
              onBlur={() => setFocusedField('')}
            />
          )}
        </View>

        <View style={styles.stepFooterSpace} />
      </ScrollView>
    </Animated.View>
  );

  const renderStep2 = () => (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ScrollView 
        style={styles.stepContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.stepHeader}>
          <Text style={styles.stepTitle}>Customize Your Colors</Text>
          <Text style={styles.stepSubtitle}>Choose the perfect color scheme for your design</Text>
        </View>

        {/* Color Palette */}
        <View style={styles.colorSection}>
          <Text style={styles.sectionTitle}>Primary Color</Text>
          <Text style={styles.sectionSubtitle}>Choose the main color for your design</Text>
          <View style={styles.colorGrid}>
            {mockColors.map((color) => (
              <TouchableOpacity
                key={color.hex}
                style={[
                  styles.colorCard,
                  orderData.primaryColor === color.hex && styles.selectedColorCard
                ]}
                onPress={() => updateOrderData('primaryColor', color.hex)}
                activeOpacity={0.8}
              >
                <View style={[styles.colorCircle, { backgroundColor: color.hex }]} />
                <Text style={styles.colorName}>{color.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.colorSection}>
          <Text style={styles.sectionTitle}>Secondary Color (Optional)</Text>
          <Text style={styles.sectionSubtitle}>Choose an accent or complementary color</Text>
          <View style={styles.colorGrid}>
            {mockColors.map((color) => (
              <TouchableOpacity
                key={color.hex}
                style={[
                  styles.colorCard,
                  orderData.secondaryColor === color.hex && styles.selectedColorCard
                ]}
                onPress={() => updateOrderData('secondaryColor', color.hex)}
                activeOpacity={0.8}
              >
                <View style={[styles.colorCircle, { backgroundColor: color.hex }]} />
                <Text style={styles.colorName}>{color.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {renderInput(
          'Color Customization Notes',
          'colorCustomizationNotes',
          'Any specific color preferences, gradients, or special effects you want...',
          { multiline: true, numberOfLines: 4, helperText: 'Tell us more about your color vision' }
        )}

        <View style={styles.stepFooterSpace} />
      </ScrollView>
    </Animated.View>
  );

  const renderStep3 = () => (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ScrollView 
        style={styles.stepContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.stepHeader}>
          <Text style={styles.stepTitle}>Details & Delivery</Text>
          <Text style={styles.stepSubtitle}>Tell us where to send your custom order</Text>
        </View>

        {renderInput(
          'Full Name',
          'name',
          'Juan Dela Cruz',
          { required: true, helperText: 'Your complete name' }
        )}

        {renderInput(
          'Email Address',
          'email',
          'your.email@example.com',
          { keyboardType: 'email-address', required: true, helperText: 'For order confirmations and updates' }
        )}

        {renderInput(
          'Phone Number',
          'phone',
          '+63 XXX XXX XXXX',
          { keyboardType: 'phone-pad', required: true, helperText: 'We may call for order clarifications' }
        )}

        {renderInput(
          'Delivery Address',
          'deliveryAddress',
          'Complete address including street, barangay, city, and postal code',
          { multiline: true, numberOfLines: 4, maxLength: 300, required: true, helperText: 'Where should we deliver your order?' }
        )}

        <View style={styles.stepFooterSpace} />
      </ScrollView>
    </Animated.View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      default: return renderStep1();
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Custom Order</Text>
          <Text style={styles.headerSubtitle}>Create Your Unique Product</Text>
        </View>
        <View style={styles.placeholder} />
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
            activeOpacity={0.7}
          >
            <Text style={styles.previousButtonText}>← Back</Text>
          </TouchableOpacity>
        )}
        
        <TouchableHighlight
          style={[
            styles.navButton, 
            styles.nextButton,
            currentStep === 1 && styles.nextButtonFullWidth,
            submitting && styles.nextButtonDisabled
          ]}
          onPress={(e) => handleNext(e)}
          disabled={submitting}
          underlayColor='#600000'
        >
          <View style={styles.nextButtonContent}>
            {submitting ? (
              <>
                <Text style={styles.nextButtonText}>Submitting</Text>
                <Text style={styles.submittingDots}>...</Text>
              </>
            ) : (
              <Text style={styles.nextButtonText}>
                {currentStep === 4 ? 'Submit Order ✓' : 'Continue →'}
              </Text>
            )}
          </View>
        </TouchableHighlight>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5ea',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f5f5f7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    fontWeight: '600',
    color: '#800000',
  },
  headerTextContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1c1c1e',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#8e8e93',
  },
  placeholder: {
    width: 44,
  },
  stepIndicatorContainer: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5ea',
  },
  progressBarContainer: {
    marginBottom: 20,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: '#e5e5ea',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#800000',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 13,
    color: '#8e8e93',
    fontWeight: '500',
    textAlign: 'center',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItemContainer: {
    alignItems: 'center',
  },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f5f5f7',
    borderWidth: 2,
    borderColor: '#e5e5ea',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  activeStepCircle: {
    backgroundColor: '#800000',
    borderColor: '#800000',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  completedStepCircle: {
    backgroundColor: '#34c759',
    borderColor: '#34c759',
  },
  stepCircleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#8e8e93',
  },
  activeStepCircleText: {
    color: 'white',
  },
  completedStepCircleText: {
    color: 'white',
    fontSize: 18,
  },
  stepLabel: {
    fontSize: 12,
    color: '#8e8e93',
    fontWeight: '500',
  },
  activeStepLabel: {
    color: '#800000',
    fontWeight: '700',
  },
  completedStepLabel: {
    color: '#34c759',
    fontWeight: '600',
  },
  stepConnector: {
    flex: 1,
    height: 2,
    backgroundColor: '#e5e5ea',
    marginHorizontal: 4,
    marginBottom: 32,
  },
  completedStepConnector: {
    backgroundColor: '#34c759',
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepHeader: {
    paddingVertical: 24,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1c1c1e',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#8e8e93',
    lineHeight: 22,
  },
  formGroup: {
    marginBottom: 24,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1c1c1e',
  },
  requiredStar: {
    color: '#ff3b30',
  },
  charCount: {
    fontSize: 13,
    color: '#8e8e93',
  },
  helperText: {
    fontSize: 13,
    color: '#8e8e93',
    marginBottom: 8,
    lineHeight: 18,
  },
  input: {
    borderWidth: 2,
    borderColor: '#e5e5ea',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: 'white',
    color: '#1c1c1e',
  },
  inputFocused: {
    borderColor: '#800000',
    backgroundColor: '#fff',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  inputFilled: {
    backgroundColor: '#fafafa',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  stepFooterSpace: {
    height: 100,
  },
  navigationButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e5ea',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 10,
  },
  navButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    minHeight: 54,
    justifyContent: 'center',
  },
  previousButton: {
    backgroundColor: '#f5f5f7',
    borderWidth: 2,
    borderColor: '#e5e5ea',
    marginRight: 8,
  },
  nextButton: {
    backgroundColor: '#800000',
    marginLeft: 8,
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  nextButtonFullWidth: {
    marginLeft: 0,
  },
  nextButtonDisabled: {
    backgroundColor: '#c5c5c7',
    shadowOpacity: 0,
    elevation: 0,
  },
  nextButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previousButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1c1c1e',
  },
  nextButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: 'white',
  },
  submittingDots: {
    fontSize: 17,
    fontWeight: '600',
    color: 'white',
    marginLeft: 4,
  },
  // Pattern selection styles
  patternGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  patternCard: {
    width: (screenWidth - 56) / 2,
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  selectedPatternCard: {
    borderWidth: 3,
    borderColor: '#800000',
    shadowColor: '#800000',
    shadowOpacity: 0.3,
    elevation: 8,
  },
  patternImage: {
    width: '100%',
    height: 120,
    resizeMode: 'cover',
  },
  patternInfo: {
    padding: 12,
  },
  patternName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1c1c1e',
    marginBottom: 4,
  },
  patternDescription: {
    fontSize: 13,
    color: '#8e8e93',
    lineHeight: 18,
    marginBottom: 8,
  },
  patternColors: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 4,
  },
  patternMeta: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  difficulty: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  selectedOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#800000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIcon: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  customPatternSection: {
    marginTop: 16,
    marginBottom: 24,
  },
  customPatternToggle: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#e5e5ea',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  customPatternToggleActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  customPatternToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1c1c1e',
  },
  // Color selection styles
  colorSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1c1c1e',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#8e8e93',
    marginBottom: 16,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  colorCard: {
    width: (screenWidth - 56) / 3,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedColorCard: {
    borderWidth: 2,
    borderColor: '#800000',
    backgroundColor: '#fff5f5',
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e5ea',
  },
  colorName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1c1c1e',
    textAlign: 'center',
  },
});

export default SimpleCustomOrderWizard;