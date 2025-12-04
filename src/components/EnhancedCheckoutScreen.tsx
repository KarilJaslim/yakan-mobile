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
  Animated,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Keyboard
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import QRCode from 'react-native-qrcode-svg';
import { Product } from '../services/apiTypes';
import api from '../services/api';
import { cartApi, ordersApi } from '../services/apiEndpoints';
import PaymentService, { PaymentMethod, SavedPaymentMethod, PaymentRequest } from '../services/PaymentService';
import SandboxPaymentScreen from './SandboxPaymentScreen';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';

interface CartItem {
  id: number;
  product: Product;
  quantity: number;
  price: number;
}

interface EnhancedCheckoutScreenProps {
  onBack: () => void;
  onSuccess: (orderId: number) => void;
  cartItems: CartItem[];
  total: number;
  visible?: boolean;
  onNavigateToOrders?: () => void;
}

const { width: screenWidth } = Dimensions.get('window');

const EnhancedCheckoutScreen: React.FC<EnhancedCheckoutScreenProps> = ({
  onBack,
  onSuccess,
  cartItems: propCartItems,
  total: propTotal,
  visible,
  onNavigateToOrders
}) => {
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>(propCartItems || []);
  const [totalAmount, setTotalAmount] = useState(propTotal || 0);
  const [loading, setLoading] = useState(false);

  // Fetch cart data if not provided via props
  useEffect(() => {
    if (!propCartItems || propCartItems.length === 0) {
      fetchCartData();
    }
  }, []);

  // Retry fetching cart data when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      if (cartItems.length === 0) {
        console.log('Retrying cart data fetch...');
        fetchCartData();
      }
    }, 1000); // Wait 1 second and retry
    
    return () => clearTimeout(timer);
  }, []);

  const fetchCartData = async () => {
    try {
      setLoading(true);
      console.log('Fetching cart data...');
      const response = await cartApi.getCart();
      console.log('Cart response:', response.data);
      
      if (response.data && response.data.success && response.data.data) {
        const rawItems = Array.isArray(response.data.data) ? response.data.data : [];
        const items = rawItems.map((item: any) => ({
          id: item.id,
          product: item.product,
          quantity: item.quantity,
          price: parseFloat(item.product?.price) || 0
        }));
        console.log('Processed cart items:', items);
        setCartItems(items);
        const total = items.reduce((sum: number, item: CartItem) => sum + (item.price * item.quantity), 0);
        setTotalAmount(total);
        console.log('Set total amount:', total);
      } else {
        console.log('No cart data found or unsuccessful response');
      }
    } catch (error) {
      console.error('Failed to fetch cart data:', error);
      Alert.alert('Error', 'Failed to load cart data');
    } finally {
      setLoading(false);
    }
  };
  const [savedPaymentMethods, setSavedPaymentMethods] = useState<SavedPaymentMethod[]>([]);
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [billingAddress, setBillingAddress] = useState({
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'Philippines'
  });
  const [cardDetails, setCardDetails] = useState({
    number: '',
    name: '',
    expiry: '',
    cvv: ''
  });
  const [processingPayment, setProcessingPayment] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentResponse, setPaymentResponse] = useState<any>(null);
  const [useSavedAddress, setUseSavedAddress] = useState(false);
  const [savePaymentMethod, setSavePaymentMethod] = useState(false);
  const [focusedInput, setFocusedInput] = useState<string | null>(null);
  const [showOrderSummary, setShowOrderSummary] = useState(true);
  const [progress, setProgress] = useState(new Animated.Value(0));
  const [showSandboxPayment, setShowSandboxPayment] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const paymentService = PaymentService;

  useEffect(() => {
    loadSavedPaymentMethods();
    loadSavedCustomerInfo();
    animateProgress();
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const animateProgress = () => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  };

  const loadSavedPaymentMethods = async () => {
    try {
      const methods = await paymentService.getSavedPaymentMethods();
      setSavedPaymentMethods(methods);
    } catch (error) {
      console.error('Failed to load saved payment methods:', error);
    }
  };

  const loadSavedCustomerInfo = async () => {
    try {
      const savedInfo = await AsyncStorage.getItem('customer_info');
      if (savedInfo) {
        setCustomerInfo(JSON.parse(savedInfo));
      }
      
      const savedAddress = await AsyncStorage.getItem('billing_address');
      if (savedAddress) {
        setBillingAddress(JSON.parse(savedAddress));
        setUseSavedAddress(true);
      }
    } catch (error) {
      console.error('Failed to load saved customer info:', error);
    }
  };

  const saveCustomerInfo = async () => {
    try {
      await AsyncStorage.setItem('customer_info', JSON.stringify(customerInfo));
      if (!useSavedAddress) {
        await AsyncStorage.setItem('billing_address', JSON.stringify(billingAddress));
      }
    } catch (error) {
      console.error('Failed to save customer info:', error);
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const calculateFees = () => {
    if (!selectedPaymentMethod) return 0;
    return paymentService.calculateFees(selectedPaymentMethod.id, calculateSubtotal());
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateFees();
  };

  const handlePaymentMethodSelect = (method: PaymentMethod) => {
    setSelectedPaymentMethod(method);
  };

  const handleSavedPaymentMethodSelect = (method: SavedPaymentMethod) => {
    // Find the corresponding payment method type
    const paymentMethod = paymentService.getPaymentMethodById('card');
    if (paymentMethod) {
      setSelectedPaymentMethod(paymentMethod);
    }
  };

  const validateForm = () => {
    if (!customerInfo.name.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return false;
    }

    if (!customerInfo.email.trim() || !customerInfo.email.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email address');
      return false;
    }

    if (!customerInfo.phone.trim() || customerInfo.phone.length < 10) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return false;
    }

    if (!selectedPaymentMethod) {
      Alert.alert('Error', 'Please select a payment method');
      return false;
    }

    if (selectedPaymentMethod.type === 'card') {
      if (!cardDetails.number.trim() || !paymentService.validateCardNumber(cardDetails.number.replace(/\s/g, ''))) {
        Alert.alert('Error', 'Please enter a valid card number');
        return false;
      }

      if (!cardDetails.name.trim()) {
        Alert.alert('Error', 'Please enter the cardholder name');
        return false;
      }

      if (!cardDetails.expiry.trim()) {
        Alert.alert('Error', 'Please enter the expiry date');
        return false;
      }

      if (!cardDetails.cvv.trim() || !paymentService.validateCVV(cardDetails.cvv)) {
        Alert.alert('Error', 'Please enter a valid CVV');
        return false;
      }
    }

    if (!useSavedAddress) {
      if (!billingAddress.line1.trim()) {
        Alert.alert('Error', 'Please enter your billing address');
        return false;
      }

      if (!billingAddress.city.trim()) {
        Alert.alert('Error', 'Please enter your city');
        return false;
      }

      if (!billingAddress.postalCode.trim()) {
        Alert.alert('Error', 'Please enter your postal code');
        return false;
      }
    }

    return true;
  };

  const createOrderInDatabase = async () => {
    try {
      const orderData = {
        items: cartItems.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity,
          price: item.price
        })),
        shipping_info: {
          address: billingAddress.line1,
          city: billingAddress.city,
          postal_code: billingAddress.postalCode,
          country: billingAddress.country || 'Philippines'
        },
        customer_info: {
          name: customerInfo.name,
          email: customerInfo.email,
          phone: customerInfo.phone
        },
        payment_info: {
          method: selectedPaymentMethod?.name,
          payment_id: paymentResponse?.paymentId,
          status: paymentResponse?.status,
          amount: calculateTotal()
        },
        total_amount: calculateTotal(),
        status: 'pending'
      };

      console.log('Creating order with data:', orderData);
      const response = await ordersApi.createOrder(orderData);
      
      if (response.data.success) {
        console.log('Order created successfully:', response.data.data);
        return response.data.data;
      } else {
        throw new Error(response.data.message || 'Failed to create order');
      }
    } catch (error: any) {
      console.error('Order creation failed:', error);
      throw error;
    }
  };

  const handleCheckout = async () => {
    if (!validateForm()) return;

    try {
      setProcessingPayment(true);
      await saveCustomerInfo();

      // Step 1: Create order in backend
      const orderData = {
        items: cartItems.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity,
          price: item.price
        })),
        shipping_info: {
          address: billingAddress.line1,
          city: billingAddress.city,
          postal_code: billingAddress.postalCode,
          country: billingAddress.country || 'Philippines'
        },
        customer_info: {
          name: customerInfo.name,
          email: customerInfo.email,
          phone: customerInfo.phone
        },
        payment_method: selectedPaymentMethod?.name || 'gcash',
        total_amount: calculateTotal(),
        status: 'pending'
      };

      console.log('Creating order with data:', orderData);
      const orderResponse = await ordersApi.createOrder(orderData);
      
      if (!orderResponse.data.success) {
        throw new Error(orderResponse.data.message || 'Failed to create order');
      }

      const createdOrder = orderResponse.data.data;
      console.log('Order created successfully:', createdOrder);

      // Step 2: Process payment via backend
      const paymentData = {
        order_id: createdOrder.id,
        payment_method: selectedPaymentMethod?.name || 'gcash',
        amount: calculateTotal(),
        currency: 'PHP',
        customer_info: customerInfo,
        billing_address: billingAddress
      };

      const paymentResponse = await api.post('/payments/process', paymentData);
      console.log('Payment initiated:', paymentResponse.data);

      if (paymentResponse.data.success) {
        setPaymentResponse(paymentResponse.data);
        setShowPaymentModal(true);
      } else {
        throw new Error(paymentResponse.data.message || 'Payment initiation failed');
      }

    } catch (error: any) {
      console.error('Checkout failed:', error);
      Alert.alert('Error', error.message || 'Checkout failed. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const renderPaymentMethod = (method: PaymentMethod) => {
    const isSelected = selectedPaymentMethod?.id === method.id;
    return (
      <TouchableOpacity
        key={method.id}
        style={[
          styles.paymentMethod,
          isSelected && styles.paymentMethodSelected,
          isSelected && { transform: [{ scale: 1.02 }] }
        ]}
        onPress={() => handlePaymentMethodSelect(method)}
        activeOpacity={0.8}
      >
        <View style={styles.paymentMethodInfo}>
          <View style={[
            styles.paymentMethodIconContainer,
            isSelected && styles.paymentMethodIconContainerSelected
          ]}>
            <Text style={[
              styles.paymentMethodIcon,
              isSelected && styles.paymentMethodIconSelected
            ]}>{method.icon}</Text>
          </View>
          <View style={styles.paymentMethodDetails}>
            <Text style={[
              styles.paymentMethodName,
              isSelected && styles.paymentMethodNameSelected
            ]}>{method.name}</Text>
            <Text style={styles.paymentMethodDescription}>{method.description}</Text>
            {method.fees && (
              <Text style={styles.paymentMethodFees}>
                Fee: {paymentService.formatAmount(method.fees.fixed + (calculateSubtotal() * method.fees.percentage / 100))}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.paymentMethodRadio}>
          <View style={[
            styles.radioOuter,
            isSelected && styles.radioOuterSelected
          ]}>
            {isSelected && (
              <Animated.View style={[
                styles.radioInner,
                { transform: [{ scale: progress }] }
              ]} />
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSavedPaymentMethod = (method: SavedPaymentMethod) => (
    <TouchableOpacity
      key={method.id}
      style={[
        styles.savedPaymentMethod,
        method.isDefault && styles.savedPaymentMethodDefault
      ]}
      onPress={() => handleSavedPaymentMethodSelect(method)}
    >
      <View style={styles.savedPaymentMethodInfo}>
        <Text style={styles.savedPaymentMethodType}>
          {method.type === 'card' ? '💳' : '🏦'}
        </Text>
        <View style={styles.savedPaymentMethodDetails}>
          <Text style={styles.savedPaymentMethodName}>
            {method.brand?.toUpperCase()} {paymentService.formatCardNumber(method.last4)}
          </Text>
          {method.expiryMonth && method.expiryYear && (
            <Text style={styles.savedPaymentMethodExpiry}>
              Expires {method.expiryMonth.toString().padStart(2, '0')}/{method.expiryYear}
            </Text>
          )}
        </View>
      </View>
      {method.isDefault && (
        <Text style={styles.defaultBadge}>Default</Text>
      )}
    </TouchableOpacity>
  );

  const renderPaymentModal = () => (
    <Modal
      visible={showPaymentModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Payment Instructions</Text>
        </View>

        <ScrollView style={styles.modalContent}>
          {paymentResponse?.qrCode && (
            <View style={styles.qrSection}>
              <Text style={styles.qrTitle}>Scan QR Code to Pay</Text>
              <View style={styles.qrCodeContainer}>
                <QRCode
                  value={paymentResponse.qrCode}
                  size={220}
                  color="#2c3e50"
                  backgroundColor="white"
                  quietZone={10}
                  enableLinearGradient={false}
                />
              </View>
              <View style={styles.qrInfoBox}>
                <Text style={styles.qrInfoIcon}>💡</Text>
                <Text style={styles.qrInstructions}>
                  Open your GCash, PayMaya, or banking app and scan this QR code to complete the payment.
                </Text>
              </View>
              <View style={styles.qrAmountBox}>
                <Text style={styles.qrAmountLabel}>Amount to Pay:</Text>
                <Text style={styles.qrAmountValue}>
                  {paymentService.formatAmount(totalAmount)}
                </Text>
              </View>
            </View>
          )}

          {paymentResponse?.bankDetails && (
            <View style={styles.bankSection}>
              <Text style={styles.bankTitle}>Bank Transfer Details</Text>
              <View style={styles.bankDetails}>
                <Text style={styles.bankLabel}>Bank:</Text>
                <Text style={styles.bankValue}>{paymentResponse.bankDetails.bankName}</Text>
                
                <Text style={styles.bankLabel}>Account Name:</Text>
                <Text style={styles.bankValue}>{paymentResponse.bankDetails.accountName}</Text>
                
                <Text style={styles.bankLabel}>Account Number:</Text>
                <Text style={styles.bankValue}>{paymentResponse.bankDetails.accountNumber}</Text>
                
                <Text style={styles.bankLabel}>Reference Number:</Text>
                <Text style={styles.bankValue}>{paymentResponse.bankDetails.referenceNumber}</Text>
                
                <Text style={styles.bankLabel}>Amount:</Text>
                <Text style={styles.bankValue}>
                  {paymentService.formatAmount(paymentResponse.bankDetails.amount)}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.paymentStatus}>
            <Text style={styles.statusTitle}>Payment Status</Text>
            <Text style={styles.statusMessage}>{paymentResponse?.message}</Text>
          </View>
        </ScrollView>

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={styles.verifyButton}
            onPress={async () => {
              if (paymentResponse?.paymentId) {
                try {
                  // Verify payment via backend
                  const verification = await api.get(`/payments/status/${paymentResponse.paymentId}`);
                  if (verification.data.success && verification.data.data.status === 'completed') {
                    Alert.alert('Success', 'Payment completed successfully!');
                    setShowPaymentModal(false);
                    onSuccess(paymentResponse.orderId || Date.now());
                    if (onNavigateToOrders) {
                      onNavigateToOrders();
                    }
                  } else {
                    Alert.alert('Payment Pending', 'Your payment is still being processed.');
                  }
                } catch (error) {
                  console.error('Payment verification failed:', error);
                  Alert.alert('Error', 'Payment verification failed. Please contact support.');
                }
              }
            }}
          >
            <Text style={styles.verifyButtonText}>Verify Payment</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => {
              setShowPaymentModal(false);
              // Navigate to orders so user can see their pending order
              if (onNavigateToOrders) {
                onNavigateToOrders();
              }
            }}
          >
            <Text style={styles.cancelButtonText}>View Orders</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={styles.loadingText}>Loading checkout...</Text>
      </View>
    );
  }

  // Show sandbox payment screen
  if (showSandboxPayment && currentOrderId) {
    return (
      <SandboxPaymentScreen
        orderId={currentOrderId}
        totalAmount={totalAmount}
        onBack={() => setShowSandboxPayment(false)}
        onSuccess={async () => {
          try {
            const createdOrder = await createOrderInDatabase();
            setShowSandboxPayment(false);
            // Notify parent with the real order ID if available
            const newOrderId = createdOrder?.id || currentOrderId;
            if (newOrderId) {
              onSuccess(newOrderId);
            } else {
              onSuccess(Date.now());
            }
            // Optionally navigate to Orders if provided
            if (onNavigateToOrders) {
              onNavigateToOrders();
            }
          } catch (error) {
            Alert.alert('Error', 'Failed to create order in backend after sandbox payment.');
          }
        }}
        onNavigateToOrders={onNavigateToOrders}
      />
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.select({ ios: 0, android: 80 })}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButtonContainer}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Secure Checkout</Text>
        <View style={styles.placeholder} />
      </View>
      
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <Animated.View 
            style={[
              styles.progressFill,
              {
                width: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%']
                })
              }
            ]}
          />
        </View>
        <Text style={styles.progressText}>Step 1 of 3</Text>
      </View>

      <ScrollView 
        style={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        contentContainerStyle={{ paddingBottom: 160 }}
      >
        {/* Order Summary */}
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.sectionHeader}
            onPress={() => setShowOrderSummary(!showOrderSummary)}
          >
            <Text style={styles.sectionTitle}>Order Summary</Text>
            <Text style={styles.toggleIcon}>{showOrderSummary ? '▼' : '▶'}</Text>
          </TouchableOpacity>
          
          {showOrderSummary && (
            <Animated.View style={{ opacity: progress }}>
              {cartItems.map((item) => (
                <View key={item.id} style={styles.orderItem}>
                  <View style={styles.orderItemInfo}>
                    <Text style={styles.orderItemName}>{item.product.name}</Text>
                    <Text style={styles.orderItemDetails}>
                      {item.quantity} x {paymentService.formatAmount(item.price)}
                    </Text>
                  </View>
                  <Text style={styles.orderItemTotal}>
                    {paymentService.formatAmount(item.price * item.quantity)}
                  </Text>
                </View>
              ))}
              
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>{paymentService.formatAmount(calculateSubtotal())}</Text>
              </View>
              
              {selectedPaymentMethod && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Payment Fee</Text>
                  <Text style={styles.summaryValue}>{paymentService.formatAmount(calculateFees())}</Text>
                </View>
              )}
              
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{paymentService.formatAmount(calculateTotal())}</Text>
              </View>
            </Animated.View>
          )}
        </View>

        {/* Customer Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderWithIcon}>
            <Text style={styles.sectionIcon}>👤</Text>
            <Text style={styles.sectionTitle}>Customer Information</Text>
          </View>
          
          <View style={styles.inputGroup}>
            <TextInput
              style={[
                styles.input,
                focusedInput === 'name' && styles.inputFocused
              ]}
              placeholder="Full Name"
              value={customerInfo.name}
              onChangeText={(text) => setCustomerInfo({ ...customerInfo, name: text })}
              onFocus={() => setFocusedInput('name')}
              onBlur={() => setFocusedInput(null)}
              placeholderTextColor="#95a5a6"
            />
            
            <TextInput
              style={[
                styles.input,
                focusedInput === 'email' && styles.inputFocused
              ]}
              placeholder="Email Address"
              value={customerInfo.email}
              onChangeText={(text) => setCustomerInfo({ ...customerInfo, email: text })}
              keyboardType="email-address"
              onFocus={() => setFocusedInput('email')}
              onBlur={() => setFocusedInput(null)}
              placeholderTextColor="#95a5a6"
            />
            
            <TextInput
              style={[
                styles.input,
                focusedInput === 'phone' && styles.inputFocused
              ]}
              placeholder="Phone Number"
              value={customerInfo.phone}
              onChangeText={(text) => setCustomerInfo({ ...customerInfo, phone: text })}
              keyboardType="phone-pad"
              onFocus={() => setFocusedInput('phone')}
              onBlur={() => setFocusedInput(null)}
              placeholderTextColor="#95a5a6"
            />
          </View>
        </View>

        {/* Billing Address */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderWithIcon}>
            <Text style={styles.sectionIcon}>📍</Text>
            <Text style={styles.sectionTitle}>Billing Address</Text>
          </View>
          <TouchableOpacity
            onPress={() => setUseSavedAddress(!useSavedAddress)}
            style={styles.useSavedButton}
          >
            <Text style={styles.useSavedText}>
              {useSavedAddress ? 'Change Address' : 'Use Saved Address'}
            </Text>
          </TouchableOpacity>
          
          {!useSavedAddress && (
            <View style={styles.inputGroup}>
              <TextInput
                style={[
                  styles.input,
                  focusedInput === 'line1' && styles.inputFocused
                ]}
                placeholder="Street Address"
                value={billingAddress.line1}
                onChangeText={(text) => setBillingAddress({ ...billingAddress, line1: text })}
                onFocus={() => setFocusedInput('line1')}
                onBlur={() => setFocusedInput(null)}
                placeholderTextColor="#95a5a6"
              />
              
              <TextInput
                style={[
                  styles.input,
                  focusedInput === 'line2' && styles.inputFocused
                ]}
                placeholder="Apartment, Suite, etc. (optional)"
                value={billingAddress.line2}
                onChangeText={(text) => setBillingAddress({ ...billingAddress, line2: text })}
                onFocus={() => setFocusedInput('line2')}
                onBlur={() => setFocusedInput(null)}
                placeholderTextColor="#95a5a6"
              />
              
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.halfInput, focusedInput === 'city' && styles.inputFocused]}
                  placeholder="City"
                  value={billingAddress.city}
                  onChangeText={(text) => setBillingAddress({ ...billingAddress, city: text })}
                  onFocus={() => setFocusedInput('city')}
                  onBlur={() => setFocusedInput(null)}
                  placeholderTextColor="#95a5a6"
                />
                
                <TextInput
                  style={[styles.input, styles.halfInput, focusedInput === 'state' && styles.inputFocused]}
                  placeholder="State/Province"
                  value={billingAddress.state}
                  onChangeText={(text) => setBillingAddress({ ...billingAddress, state: text })}
                  onFocus={() => setFocusedInput('state')}
                  onBlur={() => setFocusedInput(null)}
                  placeholderTextColor="#95a5a6"
                />
              </View>
              
              <TextInput
                style={[
                  styles.input,
                  focusedInput === 'postalCode' && styles.inputFocused
                ]}
                placeholder="Postal Code"
                value={billingAddress.postalCode}
                onChangeText={(text) => setBillingAddress({ ...billingAddress, postalCode: text })}
                onFocus={() => setFocusedInput('postalCode')}
                onBlur={() => setFocusedInput(null)}
                placeholderTextColor="#95a5a6"
              />
            </View>
          )}
        </View>

        {/* Card Details (if card is selected) */}
        {selectedPaymentMethod?.type === 'card' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Card Details</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Card Number"
              value={cardDetails.number}
              onChangeText={(text) => setCardDetails({ ...cardDetails, number: text })}
              keyboardType="numeric"
              maxLength={19}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Cardholder Name"
              value={cardDetails.name}
              onChangeText={(text) => setCardDetails({ ...cardDetails, name: text })}
            />
            
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="MM/YY"
                value={cardDetails.expiry}
                onChangeText={(text) => setCardDetails({ ...cardDetails, expiry: text })}
                maxLength={5}
              />
              
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="CVV"
                value={cardDetails.cvv}
                onChangeText={(text) => setCardDetails({ ...cardDetails, cvv: text })}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
              />
            </View>
            
            <TouchableOpacity
              style={styles.savePaymentCheckbox}
              onPress={() => setSavePaymentMethod(!savePaymentMethod)}
            >
              <View style={[
                styles.checkbox,
                savePaymentMethod && styles.checkboxChecked
              ]}>
                {savePaymentMethod && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.savePaymentText}>Save payment method for future purchases</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Checkout Button - Moved to Bottom */}
      <View style={[
        styles.footer,
        keyboardHeight > 0 ? { marginBottom: keyboardHeight } : null
      ]}>
        <View style={styles.footerTotalContainer}>
          <Text style={styles.footerTotalLabel}>Total Amount</Text>
          <Text style={styles.footerTotalValue}>{paymentService.formatAmount(totalAmount)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.checkoutButton, processingPayment && styles.checkoutButtonDisabled]}
          onPress={async () => {
            // Validate form first
            if (!customerInfo.name.trim()) {
              Alert.alert('Error', 'Please enter your name');
              return;
            }
            if (!customerInfo.email.trim()) {
              Alert.alert('Error', 'Please enter your email');
              return;
            }
            if (!customerInfo.phone.trim()) {
              Alert.alert('Error', 'Please enter your phone number');
              return;
            }
            
            // Create order
            setProcessingPayment(true);
            try {
              const mockOrderId = Math.floor(Math.random() * 10000);
              setCurrentOrderId(mockOrderId);
              
              // Save customer info
              await saveCustomerInfo();
              
              // Show payment screen
              setShowSandboxPayment(true);
            } catch (error) {
              Alert.alert('Error', 'Failed to process order. Please try again.');
            } finally {
              setProcessingPayment(false);
            }
          }}
          disabled={processingPayment}
        >
          {processingPayment ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.checkoutButtonText}>
              💳 Proceed to Payment
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {renderPaymentModal()}
    </KeyboardAvoidingView>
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
  backButtonContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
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
  placeholder: {
    width: 40,
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'white',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e9ecef',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#e74c3c',
    borderRadius: 4,
  },
  progressText: {
    marginTop: 8,
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'right',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeaderWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionIcon: {
    fontSize: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  toggleIcon: {
    fontSize: 16,
    color: '#6c757d',
  },
  useSavedText: {
    fontSize: 14,
    color: '#e74c3c',
    fontWeight: '600',
  },
  useSavedButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  orderItemInfo: {
    flex: 1,
    flexDirection: 'column',
  },
  orderItemName: {
    flex: 1,
    fontSize: 14,
    color: '#2c3e50',
  },
  orderItemDetails: {
    fontSize: 12,
    color: '#6c757d',
    marginHorizontal: 8,
  },
  orderItemTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6c757d',
  },
  summaryValue: {
    fontSize: 14,
    color: '#2c3e50',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#e74c3c',
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 12,
  },
  inputFocused: {
    borderColor: '#e74c3c',
    backgroundColor: '#ffffff',
  },
  inputGroup: {
    gap: 12,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  paymentMethod: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginBottom: 12,
  },
  paymentMethodSelected: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  paymentMethodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentMethodIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginRight: 12,
  },
  paymentMethodIconContainerSelected: {
    backgroundColor: '#fee',
    borderColor: '#e74c3c',
  },
  paymentMethodIcon: {
    fontSize: 24,
  },
  paymentMethodIconSelected: {
    color: '#e74c3c',
  },
  paymentMethodDetails: {
    flex: 1,
  },
  paymentMethodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 2,
  },
  paymentMethodNameSelected: {
    color: '#e74c3c',
  },
  paymentMethodDescription: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 2,
  },
  paymentMethodFees: {
    fontSize: 11,
    color: '#e74c3c',
  },
  paymentMethodRadio: {
    width: 20,
    height: 20,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#e74c3c',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#e74c3c',
  },
  savedPaymentMethod: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginBottom: 8,
  },
  savedPaymentMethodDefault: {
    borderColor: '#28a745',
    backgroundColor: '#d4edda',
  },
  savedPaymentMethodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  savedPaymentMethodType: {
    fontSize: 20,
    marginRight: 12,
  },
  savedPaymentMethodDetails: {
    flex: 1,
  },
  savedPaymentMethodName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  savedPaymentMethodExpiry: {
    fontSize: 12,
    color: '#6c757d',
  },
  defaultBadge: {
    fontSize: 10,
    color: '#28a745',
    fontWeight: '600',
    backgroundColor: '#d4edda',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  savePaymentCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  checkmark: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  savePaymentText: {
    fontSize: 14,
    color: '#6c757d',
  },
  footer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  footerTotalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  footerTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  footerTotalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#e74c3c',
  },
  checkoutButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  checkoutButtonDisabled: {
    backgroundColor: '#6c757d',
  },
  checkoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    textAlign: 'center',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  qrSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 20,
  },
  qrTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2c3e50',
    marginBottom: 24,
    textAlign: 'center',
  },
  qrCodeContainer: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  qrInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e3f2fd',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    width: '100%',
    borderLeftWidth: 4,
    borderLeftColor: '#2196f3',
  },
  qrInfoIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  qrInstructions: {
    fontSize: 14,
    color: '#1976d2',
    lineHeight: 20,
    flex: 1,
    fontWeight: '500',
  },
  qrAmountBox: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    width: '100%',
    borderWidth: 2,
    borderColor: '#e74c3c',
    borderStyle: 'dashed',
  },
  qrAmountLabel: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 4,
    textAlign: 'center',
  },
  qrAmountValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#e74c3c',
    textAlign: 'center',
  },
  bankSection: {
    marginBottom: 24,
  },
  bankTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  bankDetails: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
  },
  bankLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  bankValue: {
    fontSize: 16,
    color: '#2c3e50',
    marginBottom: 12,
    fontWeight: '600',
  },
  paymentStatus: {
    alignItems: 'center',
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
  },
  statusMessage: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
  },
  modalActions: {
    padding: 20,
    gap: 12,
  },
  verifyButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  verifyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  cancelButtonText: {
    color: '#6c757d',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EnhancedCheckoutScreen;
