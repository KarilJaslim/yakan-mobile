import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, FlatList, Alert, TextInput } from 'react-native';
import { CustomOrder, Product } from '../services/apiTypes';
import { customOrdersApi, productsApi } from '../services/apiEndpoints';

// Import navigation prop if needed
interface CustomOrderScreenProps {
  onNavigate?: (screen: string) => void;
}

const CustomOrderScreen: React.FC<CustomOrderScreenProps> = ({ onNavigate }) => {
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [specifications, setSpecifications] = useState('');
  const [selectedPatterns, setSelectedPatterns] = useState<string[]>([]);
  
  // Wizard state
  const [currentStep, setCurrentStep] = useState(1);
  const [wizardData, setWizardData] = useState({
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

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ordersResponse, productsResponse] = await Promise.all([
        customOrdersApi.getCustomOrders(),
        productsApi.getProducts(),
      ]);
      
      if (ordersResponse.data.success) {
        setCustomOrders(ordersResponse.data.data);
      }
      
      if (productsResponse.data.success) {
        setProducts(productsResponse.data.data);
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return '#ffc107';
      case 'in_progress':
        return '#17a2b8';
      case 'completed':
        return '#28a745';
      case 'cancelled':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const getPaymentStatusColor = (status?: string) => {
    switch (status) {
      case 'paid':
        return '#28a745';
      case 'unpaid':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const createCustomOrder = async () => {
    console.log('=== CustomOrderScreen.tsx createCustomOrder called ===');
    Alert.alert('DEBUG', 'CustomOrderScreen.tsx createCustomOrder called');
    
    if (!selectedProduct) {
      Alert.alert('Error', 'Please select a product');
      return;
    }

    if (!quantity || parseInt(quantity) < 1) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    try {
      // Calculate a base price (you might want to get this from the product)
      const basePrice = 1000; // Default base price
      const finalPrice = basePrice * parseInt(quantity);
      
      const orderData = {
        product_id: selectedProduct.id,
        quantity: parseInt(quantity),
        specifications: specifications || '', // Changed from array to string
        patterns: selectedPatterns,
        final_price: finalPrice,
        payment_method: 'online' as 'online' | 'bank', // Default to online
      };

      console.log('CustomScreen - Sending order data:', orderData);
      Alert.alert('DEBUG', `Sending: ${JSON.stringify(orderData)}`);

      const response = await customOrdersApi.createCustomOrder(orderData);
      if (response.data.success) {
        Alert.alert('Success', 'Custom order created successfully');
        setShowCreateForm(false);
        resetForm();
        loadData();
      }
    } catch (error: any) {
      console.log('CustomScreen - Error:', error.response?.data);
      Alert.alert('Error', `Failed to create custom order: ${JSON.stringify(error.response?.data?.errors || error.message)}`);
    }
  };

  const resetForm = () => {
    setSelectedProduct(null);
    setQuantity('1');
    setSpecifications('');
    setSelectedPatterns([]);
  };

  const togglePattern = (pattern: string) => {
    setSelectedPatterns(prev => 
      prev.includes(pattern) 
        ? prev.filter(p => p !== pattern)
        : [...prev, pattern]
    );
  };

  // Wizard functions
  const updateWizardData = (field: string, value: string) => {
    setWizardData(prev => ({ ...prev, [field]: value }));
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        if (!wizardData.productType && !wizardData.category) {
          Alert.alert('Validation Error', 'Please enter product type or category');
          return false;
        }
        break;
      case 2:
        if (!wizardData.primaryColor) {
          Alert.alert('Validation Error', 'Please select primary color');
          return false;
        }
        break;
      case 3:
        if (!wizardData.size) {
          Alert.alert('Validation Error', 'Please enter size');
          return false;
        }
        break;
      case 4:
        if (!wizardData.name || !wizardData.email || !wizardData.phone) {
          Alert.alert('Validation Error', 'Please fill in all contact information');
          return false;
        }
        break;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < 4) {
        setCurrentStep(currentStep + 1);
      } else {
        handleWizardSubmit();
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleWizardSubmit = async () => {
    try {
      const customOrderData = {
        product_type: wizardData.category || wizardData.productType,
        specifications: wizardData.specialInstructions,
        quantity: parseInt(wizardData.quantity) || 1,
        budget_range: wizardData.budgetRange,
        primary_color: wizardData.primaryColor,
        secondary_color: wizardData.secondaryColor,
        dimensions: wizardData.size,
        phone: wizardData.phone,
        email: wizardData.email,
        delivery_address: wizardData.deliveryAddress,
        additional_notes: wizardData.specifications,
        urgency: 'normal',
        estimated_price: 1000
      };

      const response = await customOrdersApi.createCustomOrder(customOrderData);
      
      if (response.data.success) {
        Alert.alert(
          'Success!',
          'Your custom order has been submitted successfully. We will contact you within 24 hours.',
          [
            { text: 'OK', onPress: () => {
              setShowCreateForm(false);
              resetWizard();
              loadData();
            }}
          ]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Failed to submit custom order');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to submit custom order. Please try again.');
    }
  };

  const resetWizard = () => {
    setCurrentStep(1);
    setWizardData({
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
  };

  const renderCustomOrder = ({ item }: { item: CustomOrder }) => (
    <View style={styles.orderItem}>
      <View style={styles.orderHeader}>
        <View>
          <Text style={styles.orderNumber}>Custom Order #{item.id}</Text>
          <Text style={styles.productName}>{item.product?.name || 'Unknown Product'}</Text>
          <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
        </View>
        <View style={styles.statusContainer}>
          <View style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) }
          ]}>
            <Text style={styles.statusText}>
              {item.status.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
          <View style={[
            styles.paymentBadge,
            { backgroundColor: getPaymentStatusColor(item.payment_status) }
          ]}>
            <Text style={styles.statusText}>
              {(item.payment_status || 'pending').toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
      
      <View style={styles.orderDetails}>
        <View style={styles.orderInfo}>
          <Text style={styles.quantity}>Quantity: {item.quantity}</Text>
          {item.specifications && typeof item.specifications === 'string' && (
            <Text style={styles.specs} numberOfLines={2}>
              {item.specifications}
            </Text>
          )}
        </View>
        
        <TouchableOpacity style={styles.viewButton}>
          <Text style={styles.viewButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderProductItem = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={[
        styles.productItem,
        selectedProduct?.id === item.id && styles.productItemSelected
      ]}
      onPress={() => setSelectedProduct(item)}
    >
      <View style={styles.productImage}>
        <Text style={styles.productImageText}>📦</Text>
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productItemName}>{item.name}</Text>
        <Text style={styles.productPrice}>₱{typeof item.price === 'number' ? item.price.toFixed(2) : typeof item.price === 'string' ? parseFloat(item.price).toFixed(2) : '0.00'}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderPatternOption = (pattern: string) => (
    <TouchableOpacity
      key={pattern}
      style={[
        styles.patternOption,
        selectedPatterns.includes(pattern) && styles.patternSelected
      ]}
      onPress={() => togglePattern(pattern)}
    >
      <Text style={styles.patternText}>
        {pattern.charAt(0).toUpperCase() + pattern.slice(1)}
      </Text>
    </TouchableOpacity>
  );

  const renderCreateForm = () => (
    <ScrollView style={styles.createForm}>
      <View style={styles.formHeader}>
        <Text style={styles.formTitle}>Create Custom Order</Text>
        <TouchableOpacity onPress={() => setShowCreateForm(false)}>
          <Text style={styles.closeButton}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Select Product</Text>
        <FlatList
          data={products}
          renderItem={renderProductItem}
          keyExtractor={(item) => item.id.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.productsList}
        />
      </View>

      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Quantity</Text>
        <TextInput
          style={styles.textInput}
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="numeric"
          placeholder="Enter quantity"
        />
      </View>

      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Specifications</Text>
        <TextInput
          style={[styles.textInput, styles.textArea]}
          value={specifications}
          onChangeText={setSpecifications}
          placeholder="Describe your custom requirements..."
          multiline
          numberOfLines={4}
        />
      </View>

      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Yakan Patterns (Optional)</Text>
        <View style={styles.patternsGrid}>
          {['diamond', 'zigzag', 'triangle', 'wave', 'circles', 'cross', 'hexagon', 'star'].map(renderPatternOption)}
        </View>
      </View>

      <TouchableOpacity style={styles.createButton} onPress={createCustomOrder}>
        <Text style={styles.createButtonText}>Create Custom Order</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading custom orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Custom Orders</Text>
        <TouchableOpacity 
          style={styles.createOrderButton}
          onPress={() => onNavigate?.('custom-order-create')}
        >
          <Text style={styles.createOrderButtonText}>+ Create</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.wizardIntro}>
        <Text style={styles.wizardIntroTitle}>Modern Custom Order Wizard</Text>
        <Text style={styles.wizardIntroDescription}>
          Create your perfect custom order with our step-by-step wizard. Choose patterns, colors, materials, and more!
        </Text>
        <TouchableOpacity 
          style={styles.startWizardButton}
          onPress={() => onNavigate?.('custom-order-create')}
        >
          <Text style={styles.startWizardButtonText}>Start Custom Order Wizard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  createOrderButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  createOrderButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  wizardIntro: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wizardIntroTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  wizardIntroDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  startWizardButton: {
    backgroundColor: '#800000',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  startWizardButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyOrders: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  createButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  ordersList: {
    flex: 1,
    padding: 20,
  },
  orderItem: {
    backgroundColor: 'white',
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  orderHeader: {
    marginBottom: 10,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  productName: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  orderDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paymentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderInfo: {
    flex: 1,
  },
  quantity: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  specs: {
    fontSize: 12,
    color: '#999',
  },
  viewButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  viewButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  createForm: {
    flex: 1,
    backgroundColor: 'white',
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    fontSize: 20,
    color: '#666',
  },
  formSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  productsList: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  productItem: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginRight: 10,
    width: 150,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  productItemSelected: {
    borderColor: '#007bff',
    backgroundColor: '#e7f3ff',
  },
  productImage: {
    width: 40,
    height: 40,
    backgroundColor: '#e9ecef',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  productImageText: {
    fontSize: 20,
  },
  productInfo: {
    flex: 1,
  },
  productItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  productPrice: {
    fontSize: 12,
    color: '#666',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  patternsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  patternOption: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  patternSelected: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  patternText: {
    fontSize: 12,
    color: '#666',
  },
});

export default CustomOrderScreen;
