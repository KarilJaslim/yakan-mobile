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
  TouchableHighlight
} from 'react-native';
import { orderApi } from '../services/apiTypes';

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

  const handleNext = (e?: any) => {
    // Prevent event bubbling that might trigger parent navigation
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

      const response = await orderApi.createCustomOrder(customOrderData);
      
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
      {[1, 2, 3, 4].map((step) => (
        <View
          key={step}
          style={[
            styles.stepItem,
            currentStep === step && styles.activeStep,
            currentStep > step && styles.completedStep
          ]}
        >
          <View style={[
            styles.stepNumber,
            currentStep === step && styles.activeStepNumber,
            currentStep > step && styles.completedStepNumber
          ]}>
            <Text style={[
              styles.stepNumberText,
              currentStep === step && styles.activeStepNumberText,
              currentStep > step && styles.completedStepNumberText
            ]}>
              {currentStep > step ? '✓' : step}
            </Text>
          </View>
          <Text style={[
            styles.stepTitle,
            currentStep === step && styles.activeStepTitle,
            currentStep > step && styles.completedStepTitle
          ]}>
            {step === 1 ? 'Product' : step === 2 ? 'Design' : step === 3 ? 'Specs' : 'Contact'}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <ScrollView style={styles.stepContent}>
      <Text style={styles.stepTitle}>Product Type</Text>
      <Text style={styles.stepDescription}>Choose your product category and quantity</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Product Type</Text>
        <TextInput
          style={styles.input}
          value={orderData.productType}
          onChangeText={(value) => updateOrderData('productType', value)}
          placeholder="e.g., Clothing, Home Decor, Accessories"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Category</Text>
        <TextInput
          style={styles.input}
          value={orderData.category}
          onChangeText={(value) => updateOrderData('category', value)}
          placeholder="e.g., Traditional, Modern"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Quantity</Text>
        <TextInput
          style={styles.input}
          value={orderData.quantity}
          onChangeText={(value) => updateOrderData('quantity', value)}
          placeholder="1"
          keyboardType="numeric"
        />
      </View>
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView style={styles.stepContent}>
      <Text style={styles.stepTitle}>Design & Style</Text>
      <Text style={styles.stepDescription}>Choose colors and design preferences</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Primary Color</Text>
        <TextInput
          style={styles.input}
          value={orderData.primaryColor}
          onChangeText={(value) => updateOrderData('primaryColor', value)}
          placeholder="e.g., Red, Blue, Green"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Secondary Color</Text>
        <TextInput
          style={styles.input}
          value={orderData.secondaryColor}
          onChangeText={(value) => updateOrderData('secondaryColor', value)}
          placeholder="e.g., Gold, Silver"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Specifications</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={orderData.specifications}
          onChangeText={(value) => updateOrderData('specifications', value)}
          placeholder="Describe your design preferences..."
          multiline
          numberOfLines={4}
        />
      </View>
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView style={styles.stepContent}>
      <Text style={styles.stepTitle}>Specifications</Text>
      <Text style={styles.stepDescription}>Set size, material, and other specifications</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Size</Text>
        <TextInput
          style={styles.input}
          value={orderData.size}
          onChangeText={(value) => updateOrderData('size', value)}
          placeholder="e.g., Small, Medium, Large or 30x40 cm"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Material</Text>
        <TextInput
          style={styles.input}
          value={orderData.material}
          onChangeText={(value) => updateOrderData('material', value)}
          placeholder="e.g., Cotton, Silk, Wool"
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
    </ScrollView>
  );

  const renderStep4 = () => (
    <ScrollView style={styles.stepContent}>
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
        <Text style={styles.label}>Budget Range (optional)</Text>
        <TextInput
          style={styles.input}
          value={orderData.budgetRange}
          onChangeText={(value) => updateOrderData('budgetRange', value)}
          placeholder="e.g., 5000-10000"
        />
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Custom Order Wizard</Text>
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
          >
            <Text style={styles.previousButtonText}>Previous</Text>
          </TouchableOpacity>
        )}
        
        <TouchableHighlight
          style={[styles.navButton, styles.nextButton, { backgroundColor: '#800000', minHeight: 50 }]}
          onPress={(e) => handleNext(e)}
          disabled={submitting}
          underlayColor='#600000'
        >
          <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
            {submitting ? (
              <Text style={styles.nextButtonText}>Submitting...</Text>
            ) : (
              <Text style={styles.nextButtonText}>
                {currentStep === 4 ? 'Submit Order' : 'Next →'}
              </Text>
            )}
          </View>
        </TouchableHighlight>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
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
  placeholder: {
    width: 40,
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
  stepTitle: {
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
    paddingBottom: 100, // Add padding for navigation buttons
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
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
  navigationButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  navButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    minHeight: 50,
    justifyContent: 'center',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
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
});

export default SimpleCustomOrderWizard;
