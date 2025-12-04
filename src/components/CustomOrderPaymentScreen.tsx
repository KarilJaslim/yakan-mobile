import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert, 
  ActivityIndicator,
  Modal,
  TextInput,
  Image,
  Animated,
  Linking
} from 'react-native';
import { customOrdersApi } from '../services/apiEndpoints';

type PaymentMethod = 'gcash' | 'maya' | 'bank_deposit' | 'credit_card' | 'paypal' | 'cash_on_delivery';

interface PaymentOption {
  id: PaymentMethod;
  title: string;
  description: string;
  icon: string;
  features: string[];
  processingTime: string;
  fees?: string;
}

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: 'gcash',
    title: 'GCash',
    description: 'Pay via GCash mobile wallet',
    icon: '💰',
    features: ['✓ Instant confirmation', '✓ No additional fees', '✓ Cashback available'],
    processingTime: 'Instant',
  },
  {
    id: 'maya',
    title: 'Maya',
    description: 'Pay via Maya digital wallet',
    icon: '💳',
    features: ['✓ Instant confirmation', '✓ Reward points', '✓ Easy to use'],
    processingTime: 'Instant',
  },
  {
    id: 'bank_deposit',
    title: 'Bank Deposit',
    description: 'Direct bank transfer',
    icon: '🏛️',
    features: ['✓ Traditional banking', '✓ High limits', '✓ Secure'],
    processingTime: '1-2 business days',
  },
  {
    id: 'credit_card',
    title: 'Credit Card',
    description: 'Visa, Mastercard, JCB',
    icon: '💳',
    features: ['✓ Secure payment', '✓ Installment options', '✓ Global acceptance'],
    processingTime: 'Instant',
    fees: '3% processing fee',
  },
  {
    id: 'paypal',
    title: 'PayPal',
    description: 'International payments',
    icon: '🌐',
    features: ['✓ Buyer protection', '✓ Global reach', '✓ Easy refunds'],
    processingTime: 'Instant',
    fees: '4% + ₱15 processing fee',
  },
  {
    id: 'cash_on_delivery',
    title: 'Cash on Delivery',
    description: 'Pay when you receive',
    icon: '📦',
    features: ['✓ Pay on delivery', '✓ No advance payment', '✓ Available nationwide'],
    processingTime: 'Upon delivery',
  },
];

interface CustomOrder {
  id: number;
  quantity: number;
  final_price: number;
  product?: {
    id: number;
    name: string;
  };
  status: string;
  specifications?: string;
  patterns?: any[];
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  delivery_address?: string;
  phone?: string;
  email?: string;
}

interface CustomOrderPaymentScreenProps {
  orderId: number;
  onBack: () => void;
  onSuccess: () => void;
}

const CustomOrderPaymentScreen: React.FC<CustomOrderPaymentScreenProps> = ({ 
  orderId, 
  onBack, 
  onSuccess 
}) => {
  const [order, setOrder] = useState<CustomOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('gcash');
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [transactionReference, setTransactionReference] = useState('');
  const [bankDetails, setBankDetails] = useState({
    accountName: 'YAKAN ECOMMERCE',
    accountNumber: '1234-5678-9012',
    bankName: 'Sample Bank',
    gcashNumber: '0912-345-6789',
    mayaNumber: '0912-345-6790',
  });
  const [fadeAnimation] = useState(new Animated.Value(0));

  useEffect(() => {
    loadOrderDetails();
  }, [orderId]);

  const loadOrderDetails = async () => {
    try {
      setLoading(true);
      const response = await customOrdersApi.getCustomOrder(orderId);
      if (response.data.success) {
        setOrder(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to load order details');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!order) return;

    // Validate payment-specific requirements
    if (selectedPayment === 'bank_deposit' && !transactionReference) {
      Alert.alert('Reference Required', 'Please enter your transaction reference number.');
      return;
    }

    setSubmitting(true);
    
    try {
      const response = await customOrdersApi.processCustomOrderPayment(orderId, {
        payment_method: selectedPayment,
        transaction_reference: transactionReference,
        receipt_url: receiptImage,
      });
      
      if (response.data.success) {
        // Show appropriate success message based on payment method
        const successMessage = getSuccessMessage(selectedPayment);
        
        Alert.alert(
          'Payment Initiated',
          successMessage,
          [
            { 
              text: 'OK', 
              onPress: () => {
                // For certain payment methods, show receipt upload modal
                if (['bank_deposit', 'cash_on_delivery'].includes(selectedPayment)) {
                  setShowReceiptModal(true);
                } else {
                  onSuccess();
                }
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Failed to process payment');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to process payment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getSuccessMessage = (method: PaymentMethod): string => {
    switch (method) {
      case 'gcash':
        return 'GCash payment initiated! Please complete the payment in your GCash app.';
      case 'maya':
        return 'Maya payment initiated! Please complete the payment in your Maya app.';
      case 'bank_deposit':
        return 'Bank deposit instructions sent! Please upload your receipt after payment.';
      case 'credit_card':
        return 'Credit card payment processed successfully!';
      case 'paypal':
        return 'PayPal payment initiated! Please complete the payment in PayPal.';
      case 'cash_on_delivery':
        return 'Cash on delivery selected! Please pay upon delivery.';
      default:
        return 'Payment processed successfully!';
    }
  };

  const launchPaymentApp = (method: PaymentMethod) => {
    switch (method) {
      case 'gcash':
        // Try to open GCash (if installed)
        Linking.openURL('gcash://').catch(() => {
          Alert.alert('GCash', 'Please open your GCash app to complete the payment.');
        });
        break;
      case 'maya':
        // Try to open Maya (if installed)
        Linking.openURL('maya://').catch(() => {
          Alert.alert('Maya', 'Please open your Maya app to complete the payment.');
        });
        break;
      case 'paypal':
        Linking.openURL('https://www.paypal.com').catch(() => {
          Alert.alert('PayPal', 'Please visit paypal.com to complete the payment.');
        });
        break;
      default:
        break;
    }
  };

  const renderPaymentOption = (option: PaymentOption) => {
    const isSelected = selectedPayment === option.id;
    
    return (
      <TouchableOpacity 
        key={option.id}
        style={[
          styles.paymentOption,
          isSelected && styles.paymentOptionSelected
        ]}
        onPress={() => setSelectedPayment(option.id)}
      >
        <View style={styles.paymentRadio}>
          <View style={[
            styles.radioCircle,
            isSelected && styles.radioCircleSelected
          ]}>
            {isSelected && <View style={styles.radioDot} />}
          </View>
        </View>
        <View style={styles.paymentContent}>
          <View style={styles.paymentHeader}>
            <Text style={styles.paymentTitle}>{option.title}</Text>
            {option.fees && (
              <Text style={styles.paymentFees}>{option.fees}</Text>
            )}
          </View>
          <Text style={styles.paymentDescription}>
            {option.description}
          </Text>
          <View style={styles.paymentFeatures}>
            {option.features.map((feature, index) => (
              <Text key={index} style={styles.feature}>{feature}</Text>
            ))}
          </View>
          <Text style={styles.processingTime}>
            Processing time: {option.processingTime}
          </Text>
        </View>
        <Text style={styles.paymentIcon}>{option.icon}</Text>
      </TouchableOpacity>
    );
  };

  const renderPaymentInstructions = () => {
    const amount = typeof order?.final_price === 'number' 
      ? order.final_price.toFixed(2) 
      : typeof order?.final_price === 'string' 
        ? parseFloat(order.final_price).toFixed(2) 
        : '0.00';

    switch (selectedPayment) {
      case 'gcash':
        return (
          <View>
            <Text style={styles.instructionsText}>
              1. Open your GCash app
              {'\n'}2. Select "Send Money"
              {'\n'}3. Enter GCash number: {bankDetails.gcashNumber}
              {'\n'}4. Enter amount: ₱{amount}
              {'\n'}5. Use Order ID: {order?.id} as reference
              {'\n'}6. Complete the payment
            </Text>
            <TouchableOpacity 
              style={styles.launchAppButton}
              onPress={() => launchPaymentApp('gcash')}
            >
              <Text style={styles.launchAppButtonText}>Open GCash</Text>
            </TouchableOpacity>
          </View>
        );
      
      case 'maya':
        return (
          <View>
            <Text style={styles.instructionsText}>
              1. Open your Maya app
              {'\n'}2. Select "Send Money"
              {'\n'}3. Enter Maya number: {bankDetails.mayaNumber}
              {'\n'}4. Enter amount: ₱{amount}
              {'\n'}5. Use Order ID: {order?.id} as reference
              {'\n'}6. Complete the payment
            </Text>
            <TouchableOpacity 
              style={styles.launchAppButton}
              onPress={() => launchPaymentApp('maya')}
            >
              <Text style={styles.launchAppButtonText}>Open Maya</Text>
            </TouchableOpacity>
          </View>
        );
      
      case 'bank_deposit':
        return (
          <View>
            <Text style={styles.instructionsText}>
              1. Visit any bank branch or use online banking
              {'\n'}2. Deposit ₱{amount} to:
              {'\n'}   Account Name: {bankDetails.accountName}
              {'\n'}   Account Number: {bankDetails.accountNumber}
              {'\n'}   Bank: {bankDetails.bankName}
              {'\n'}3. Use Order ID: {order?.id} as reference
              {'\n'}4. Upload receipt for verification
            </Text>
            <View style={styles.referenceInput}>
              <Text style={styles.referenceLabel}>Transaction Reference *</Text>
              <TextInput
                style={styles.referenceField}
                placeholder="Enter transaction reference number"
                value={transactionReference}
                onChangeText={setTransactionReference}
              />
            </View>
          </View>
        );
      
      case 'credit_card':
        return (
          <View>
            <Text style={styles.instructionsText}>
              1. Click "Process Payment" below
              {'\n'}2. Enter your credit card details
              {'\n'}3. Verify with OTP if required
              {'\n'}4. Payment will be processed instantly
              {'\n'}5. You'll receive confirmation via email
            </Text>
            <Text style={styles.feeNotice}>Processing fee: 3%</Text>
          </View>
        );
      
      case 'paypal':
        return (
          <View>
            <Text style={styles.instructionsText}>
              1. Click "Process Payment" below
              {'\n'}2. You'll be redirected to PayPal
              {'\n'}3. Login to your PayPal account
              {'\n'}4. Confirm the payment
              {'\n'}5. Return to app for confirmation
            </Text>
            <Text style={styles.feeNotice}>Processing fee: 4% + ₱15</Text>
            <TouchableOpacity 
              style={styles.launchAppButton}
              onPress={() => launchPaymentApp('paypal')}
            >
              <Text style={styles.launchAppButtonText}>Open PayPal</Text>
            </TouchableOpacity>
          </View>
        );
      
      case 'cash_on_delivery':
        return (
          <View>
            <Text style={styles.instructionsText}>
              1. Your order will be processed for delivery
              {'\n'}2. Pay the exact amount upon delivery: ₱{amount}
              {'\n'}3. Prepare the payment before delivery arrives
              {'\n'}4. Delivery personnel will provide official receipt
              {'\n'}5. No additional processing fees
            </Text>
            <Text style={styles.codNotice}>Please ensure someone is available to receive and pay for the order.</Text>
          </View>
        );
      
      default:
        return <Text style={styles.instructionsText}>Select a payment method to see instructions.</Text>;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={styles.loadingText}>Loading order details...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Order not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>Back to Orders</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Complete Payment</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Order Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.orderSummaryCard}>
            <View style={styles.orderInfo}>
              <Text style={styles.orderNumber}>Order #{order.id}</Text>
              <Text style={styles.productName}>
                {order.product?.name || 'Custom Product'}
              </Text>
              <Text style={styles.quantity}>Quantity: {order.quantity}</Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.priceLabel}>Total Amount</Text>
              <Text style={styles.priceAmount}>₱{typeof order.final_price === 'number' ? order.final_price.toFixed(2) : typeof order.final_price === 'string' ? parseFloat(order.final_price).toFixed(2) : '0.00'}</Text>
            </View>
          </View>
        </View>

        {/* Payment Method Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Payment Method</Text>
          {PAYMENT_OPTIONS.map(renderPaymentOption)}
        </View>

        {/* Payment Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Instructions</Text>
          <View style={styles.instructionsCard}>
            {renderPaymentInstructions()}
          </View>
        </View>

        {/* Additional Information */}
        {order && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Order Details</Text>
            <View style={styles.orderDetailsCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Order ID:</Text>
                <Text style={styles.detailValue}>#{order.id}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Product:</Text>
                <Text style={styles.detailValue}>{order.product?.name || 'Custom Product'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Quantity:</Text>
                <Text style={styles.detailValue}>{order.quantity}</Text>
              </View>
              {order.delivery_address && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Delivery Address:</Text>
                  <Text style={styles.detailValue}>{order.delivery_address}</Text>
                </View>
              )}
              {order.phone && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Contact:</Text>
                  <Text style={styles.detailValue}>{order.phone}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Terms and Conditions */}
        <View style={styles.section}>
          <View style={styles.termsCard}>
            <Text style={styles.termsTitle}>Terms and Conditions</Text>
            <Text style={styles.termsText}>
              • Payment is non-refundable once processing begins
              {'\n'}• Order processing starts after payment confirmation
              {'\n'}• Delivery timeline depends on order complexity
              {'\n'}• We'll send updates via email and SMS
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Payment Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.paymentButton, submitting && styles.paymentButtonDisabled]}
          onPress={handlePayment}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.paymentButtonText}>
              Process Payment • ₱{typeof order.final_price === 'number' ? order.final_price.toFixed(2) : typeof order.final_price === 'string' ? parseFloat(order.final_price).toFixed(2) : '0.00'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Receipt Upload Modal */}
      <Modal
        visible={showReceiptModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReceiptModal(false)}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnimation }]}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upload Receipt</Text>
              <TouchableOpacity onPress={() => setShowReceiptModal(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.modalDescription}>
                Please upload your payment receipt to complete verification.
              </Text>
              
              <TouchableOpacity style={styles.uploadButton}>
                <Text style={styles.uploadButtonText}>📷 Take Photo</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.uploadButton}>
                <Text style={styles.uploadButtonText}>📁 Choose from Gallery</Text>
              </TouchableOpacity>
              
              <View style={styles.referenceInput}>
                <Text style={styles.referenceLabel}>Transaction Reference (Optional)</Text>
                <TextInput
                  style={styles.referenceField}
                  placeholder="Enter reference number"
                  value={transactionReference}
                  onChangeText={setTransactionReference}
                />
              </View>
            </View>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.submitButton}
                onPress={() => {
                  setShowReceiptModal(false);
                  onSuccess();
                }}
              >
                <Text style={styles.submitButtonText}>Submit Receipt</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#6c757d',
    marginBottom: 20,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 12,
  },
  orderSummaryCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  orderInfo: {
    marginBottom: 16,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
    marginBottom: 8,
  },
  productName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  quantity: {
    fontSize: 16,
    color: '#6c757d',
  },
  priceContainer: {
    alignItems: 'flex-end',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  priceLabel: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 4,
  },
  priceAmount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#e74c3c',
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    marginBottom: 12,
  },
  paymentOptionSelected: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  paymentRadio: {
    marginRight: 12,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    borderColor: '#e74c3c',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#e74c3c',
  },
  paymentContent: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  paymentDescription: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 8,
  },
  paymentFeatures: {
    gap: 2,
  },
  feature: {
    fontSize: 12,
    color: '#27ae60',
  },
  paymentIcon: {
    fontSize: 24,
    marginLeft: 12,
    marginTop: 2,
  },
  instructionsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  instructionsText: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20,
  },
  termsCard: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f39c12',
  },
  termsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 8,
  },
  termsText: {
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
  },
  footer: {
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    padding: 20,
  },
  paymentButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  paymentButtonDisabled: {
    backgroundColor: '#95a5a6',
    shadowOpacity: 0,
    elevation: 0,
  },
  paymentButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  // New styles for enhanced payment features
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  paymentFees: {
    fontSize: 12,
    color: '#e74c3c',
    fontWeight: '500',
  },
  processingTime: {
    fontSize: 12,
    color: '#6c757d',
    fontStyle: 'italic',
    marginTop: 4,
  },
  launchAppButton: {
    backgroundColor: '#3498db',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  launchAppButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  feeNotice: {
    fontSize: 12,
    color: '#e74c3c',
    fontWeight: '500',
    marginTop: 8,
  },
  codNotice: {
    fontSize: 12,
    color: '#f39c12',
    fontWeight: '500',
    marginTop: 8,
    fontStyle: 'italic',
  },
  orderDetailsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
  },
  modalCloseText: {
    fontSize: 24,
    color: '#6c757d',
    fontWeight: '600',
  },
  modalBody: {
    padding: 20,
  },
  modalDescription: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 20,
  },
  uploadButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  referenceInput: {
    marginTop: 20,
  },
  referenceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  referenceField: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  submitButton: {
    backgroundColor: '#27ae60',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CustomOrderPaymentScreen;
