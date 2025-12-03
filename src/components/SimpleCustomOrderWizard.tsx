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
  Platform
} from 'react-native';
import api from '../services/api';

interface SimpleCustomOrderWizardProps {
  onBack: () => void;
  onSubmit: (customOrder: any) => void;
}

const { width: screenWidth } = Dimensions.get('window');

const SimpleCustomOrderWizard: React.FC<SimpleCustomOrderWizardProps> = ({
  onBack,
  onSubmit
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(1));
  const [focusedField, setFocusedField] = useState<string>('');
  
  const [orderData, setOrderData] = useState({
    productType: '',
    category: '',
    quantity: '1',
    specifications: '',
    primaryColor: '',
    secondaryColor: '',
    size: '',
    material: '',
    specialInstructions: '',
    name: '',
    email: '',
    phone: '',
    deliveryAddress: '',
    budgetRange: ''
  });

  const updateOrderData = (field: string, value: string) => {
    setOrderData(prev => ({ ...prev, [field]: value }));
  };

  const validateCurrentStep = () => {
    console.log('=== Validating step', currentStep, '===');
    switch (currentStep) {
      case 1:
        console.log('Step 1 validation - productType:', orderData.productType, 'category:', orderData.category);
        if (!orderData.productType && !orderData.category) {
          Alert.alert('Validation Error', 'Please enter product type or category');
          return false;
        }
        break;
      case 2:
        console.log('Step 2 validation - primaryColor:', orderData.primaryColor);
        if (!orderData.primaryColor) {
          Alert.alert('Validation Error', 'Please select primary color');
          return false;
        }
        break;
      case 3:
        console.log('Step 3 validation - size:', orderData.size);
        if (!orderData.size) {
          Alert.alert('Validation Error', 'Please enter size');
          return false;
        }
        break;
      case 4:
        console.log('Step 4 validation - name:', orderData.name, 'email:', orderData.email, 'phone:', orderData.phone);
        if (!orderData.name || !orderData.email || !orderData.phone) {
          Alert.alert('Validation Error', 'Please fill in all contact information');
          return false;
        }
        break;
    }
    console.log('Validation passed for step', currentStep);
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
    
    console.log('=== handleNext called ===');
    console.log('Current step:', currentStep);
    console.log('Order data:', orderData);
    
    if (validateCurrentStep()) {
      console.log('Validation passed');
      if (currentStep < 4) {
        console.log('Moving to next step:', currentStep + 1);
        animateStepTransition();
        setCurrentStep(currentStep + 1);
      } else {
        console.log('Submitting form');
        handleSubmit();
      }
    } else {
      console.log('Validation failed');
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
        product_type: orderData.category || orderData.productType,
        specifications: orderData.specialInstructions,
        quantity: parseInt(orderData.quantity) || 1,
        budget_range: orderData.budgetRange,
        primary_color: orderData.primaryColor,
        secondary_color: orderData.secondaryColor,
        dimensions: orderData.size,
        phone: orderData.phone,
        email: orderData.email,
        delivery_address: orderData.deliveryAddress,
        additional_notes: orderData.specifications,
        urgency: 'normal',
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
    return (currentStep / 4) * 100;
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicatorContainer}>
      {/* Progress Bar */}
      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: `${getProgressPercentage()}%` }]} />
        </View>
        <Text style={styles.progressText}>Step {currentStep} of 4</Text>
      </View>

      {/* Step Circles */}
      <View style={styles.stepIndicator}>
        {[1, 2, 3, 4].map((step, index) => (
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
                {step === 1 ? 'Product' : step === 2 ? 'Design' : step === 3 ? 'Specs' : 'Contact'}
              </Text>
            </View>
            {index < 3 && (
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
          <Text style={styles.stepTitle}>What would you like to order?</Text>
          <Text style={styles.stepSubtitle}>Tell us about your custom product</Text>
        </View>

        {renderInput(
          'Product Type',
          'productType',
          'e.g., Traditional Barong, Filipiniana Dress, Home Decor',
          { required: true, helperText: 'What type of product are you looking for?' }
        )}

        {renderInput(
          'Category',
          'category',
          'e.g., Traditional, Modern, Contemporary',
          { helperText: 'What style or category best describes this?' }
        )}

        {renderInput(
          'Quantity',
          'quantity',
          '1',
          { keyboardType: 'numeric', required: true, helperText: 'How many items do you need?' }
        )}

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
          <Text style={styles.stepTitle}>Design Your Vision</Text>
          <Text style={styles.stepSubtitle}>Choose colors and describe your ideal design</Text>
        </View>

        {renderInput(
          'Primary Color',
          'primaryColor',
          'e.g., Maroon, Royal Blue, Emerald Green',
          { required: true, helperText: 'Main color for your product' }
        )}

        {renderInput(
          'Secondary Color',
          'secondaryColor',
          'e.g., Gold, Silver, White (optional)',
          { helperText: 'Accent or complementary color' }
        )}

        {renderInput(
          'Design Specifications',
          'specifications',
          'Describe your design preferences, patterns, embroidery details, or any specific style elements you want...',
          { multiline: true, numberOfLines: 5, maxLength: 500, helperText: 'Be as detailed as you like!' }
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
          <Text style={styles.stepTitle}>Technical Details</Text>
          <Text style={styles.stepSubtitle}>Specify dimensions, materials, and special requirements</Text>
        </View>

        {renderInput(
          'Size',
          'size',
          'e.g., Small, Medium, Large, XL, or 30x40 cm',
          { required: true, helperText: 'Provide size or dimensions' }
        )}

        {renderInput(
          'Material',
          'material',
          'e.g., Piña fabric, Jusi, Silk, Cotton, Wood',
          { helperText: 'Preferred material or fabric type' }
        )}

        {renderInput(
          'Special Instructions',
          'specialInstructions',
          'Any special requirements, deadlines, gift wrapping needs, or other important details...',
          { multiline: true, numberOfLines: 5, maxLength: 500 }
        )}

        <View style={styles.stepFooterSpace} />
      </ScrollView>
    </Animated.View>
  );

  const renderStep4 = () => (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ScrollView 
        style={styles.stepContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.stepHeader}>
          <Text style={styles.stepTitle}>Almost Done!</Text>
          <Text style={styles.stepSubtitle}>How can we reach you and deliver your order?</Text>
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
          { multiline: true, numberOfLines: 4, maxLength: 300, helperText: 'Where should we deliver your order?' }
        )}

        {renderInput(
          'Budget Range',
          'budgetRange',
          'e.g., ₱5,000 - ₱10,000 (optional)',
          { helperText: 'Helps us provide accurate quotes' }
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
      case 4: return renderStep4();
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
});

export default SimpleCustomOrderWizard;