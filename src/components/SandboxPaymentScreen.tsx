import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';

interface SandboxPaymentScreenProps {
  orderId: number;
  totalAmount: number;
  onBack: () => void;
  onSuccess: () => void;
  onNavigateToOrders?: () => void;
}

const SandboxPaymentScreen: React.FC<SandboxPaymentScreenProps> = ({
  orderId,
  totalAmount,
  onBack,
  onSuccess,
  onNavigateToOrders,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<'paypal' | 'card' | 'gcash' | null>(null);
  const [processing, setProcessing] = useState(false);

  // Sandbox test credentials
  const [cardNumber, setCardNumber] = useState('4111111111111111'); // Test Visa
  const [cardExpiry, setCardExpiry] = useState('12/25');
  const [cardCVV, setCardCVV] = useState('123');
  const [cardName, setCardName] = useState('Test User');

  const [gcashNumber, setGcashNumber] = useState('09123456789');
  const [gcashPin, setGcashPin] = useState('123456');

  const processSandboxPayment = async (method: string) => {
    setProcessing(true);

    // Basic validation
    if (method === 'Test Card') {
      if (!cardNumber || cardNumber.length < 13) {
        Alert.alert('Invalid Card', 'Please enter a valid card number');
        setProcessing(false);
        return;
      }
      if (!cardExpiry || !cardExpiry.includes('/')) {
        Alert.alert('Invalid Expiry', 'Please enter a valid expiry date (MM/YY)');
        setProcessing(false);
        return;
      }
      if (!cardCVV || cardCVV.length < 3) {
        Alert.alert('Invalid CVV', 'Please enter a valid CVV');
        setProcessing(false);
        return;
      }
      if (!cardName) {
        Alert.alert('Invalid Name', 'Please enter the cardholder name');
        setProcessing(false);
        return;
      }
    }

    if (method === 'GCash Sandbox') {
      if (!gcashNumber || gcashNumber.length < 11) {
        Alert.alert('Invalid Number', 'Please enter a valid GCash number');
        setProcessing(false);
        return;
      }
      if (!gcashPin || gcashPin.length < 4) {
        Alert.alert('Invalid PIN', 'Please enter a valid MPIN');
        setProcessing(false);
        return;
      }
    }

    // Simulate API call delay
    setTimeout(() => {
      setProcessing(false);
      
      // Simulate successful payment
      Alert.alert(
        '✅ Payment Successful (Sandbox)',
        `Order #${orderId}\nAmount: ₱${(totalAmount || 0).toFixed(2)}\nMethod: ${method}\n\n⚠️ This is a SANDBOX transaction - No real money charged`,
        [
          {
            text: 'Close',
            onPress: onSuccess,
            style: 'cancel',
          },
          {
            text: 'View Order',
            onPress: onNavigateToOrders,
          },
        ]
      );
    }, 2000);
  };

  const renderPayPalSandbox = () => (
    <View style={styles.methodContainer}>
      <Text style={styles.methodTitle}>PayPal</Text>
      
      <View style={styles.sandboxInfo}>
        <Text style={styles.sandboxLabel}>Test PayPal Payment:</Text>
        <Text style={styles.sandboxText}>• This is a simulated PayPal payment</Text>
        <Text style={styles.sandboxText}>• No real PayPal account required</Text>
        <Text style={styles.sandboxText}>• Click to simulate successful payment</Text>
      </View>
      
      <View style={styles.amountBox}>
        <Text style={styles.amountLabel}>Amount to Pay:</Text>
        <Text style={styles.amountValue}>₱{totalAmount.toFixed(2)}</Text>
      </View>

      <TouchableOpacity
        style={[styles.payButton, styles.paypalButton]}
        onPress={() => processSandboxPayment('PayPal Sandbox')}
        disabled={processing}
      >
        {processing ? (
          <ActivityIndicator color="white" />
        ) : (
          <>
            <Text style={styles.payButtonIcon}>💳</Text>
            <Text style={styles.payButtonText}>Pay with PayPal</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderCardSandbox = () => (
    <View style={styles.methodContainer}>
      <Text style={styles.methodTitle}>Credit/Debit Card</Text>

      <View style={styles.sandboxInfo}>
        <Text style={styles.sandboxLabel}>Test Card Details:</Text>
        <Text style={styles.sandboxText}>• Use any valid card number (13-19 digits)</Text>
        <Text style={styles.sandboxText}>• Expiry: Any future date (MM/YY)</Text>
        <Text style={styles.sandboxText}>• CVV: Any 3-4 digits</Text>
        <Text style={styles.sandboxText}>• Name: Any cardholder name</Text>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.inputLabel}>Card Number</Text>
        <TextInput
          style={styles.input}
          value={cardNumber}
          onChangeText={setCardNumber}
          placeholder="4111 1111 1111 1111"
          keyboardType="numeric"
          maxLength={16}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.formGroup, styles.halfWidth]}>
          <Text style={styles.inputLabel}>Expiry</Text>
          <TextInput
            style={styles.input}
            value={cardExpiry}
            onChangeText={setCardExpiry}
            placeholder="MM/YY"
            maxLength={5}
          />
        </View>
        <View style={[styles.formGroup, styles.halfWidth]}>
          <Text style={styles.inputLabel}>CVV</Text>
          <TextInput
            style={styles.input}
            value={cardCVV}
            onChangeText={setCardCVV}
            placeholder="123"
            keyboardType="numeric"
            maxLength={3}
            secureTextEntry
          />
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.inputLabel}>Cardholder Name</Text>
        <TextInput
          style={styles.input}
          value={cardName}
          onChangeText={setCardName}
          placeholder="Test User"
        />
      </View>

      <View style={styles.amountBox}>
        <Text style={styles.amountLabel}>Amount to Pay:</Text>
        <Text style={styles.amountValue}>₱{totalAmount.toFixed(2)}</Text>
      </View>

      <TouchableOpacity
        style={[styles.payButton, styles.cardButton]}
        onPress={() => processSandboxPayment('Test Card')}
        disabled={processing}
      >
        {processing ? (
          <ActivityIndicator color="white" />
        ) : (
          <>
            <Text style={styles.payButtonIcon}>💳</Text>
            <Text style={styles.payButtonText}>Pay with Card</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderGCashSandbox = () => (
    <View style={styles.methodContainer}>
      <Text style={styles.methodTitle}>GCash</Text>

      <View style={styles.sandboxInfo}>
        <Text style={styles.sandboxLabel}>Test GCash Details:</Text>
        <Text style={styles.sandboxText}>• Use any 11-digit mobile number</Text>
        <Text style={styles.sandboxText}>• MPIN: Any 4-6 digit PIN</Text>
        <Text style={styles.sandboxText}>• This is a simulated GCash payment</Text>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.inputLabel}>GCash Number</Text>
        <TextInput
          style={styles.input}
          value={gcashNumber}
          onChangeText={setGcashNumber}
          placeholder="09123456789"
          keyboardType="phone-pad"
          maxLength={11}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.inputLabel}>MPIN</Text>
        <TextInput
          style={styles.input}
          value={gcashPin}
          onChangeText={setGcashPin}
          placeholder="Enter 6-digit PIN"
          keyboardType="numeric"
          maxLength={6}
          secureTextEntry
        />
      </View>

      <View style={styles.amountBox}>
        <Text style={styles.amountLabel}>Amount to Pay:</Text>
        <Text style={styles.amountValue}>₱{totalAmount.toFixed(2)}</Text>
      </View>

      <TouchableOpacity
        style={[styles.payButton, styles.gcashButton]}
        onPress={() => processSandboxPayment('GCash Sandbox')}
        disabled={processing}
      >
        {processing ? (
          <ActivityIndicator color="white" />
        ) : (
          <>
            <Text style={styles.payButtonIcon}>📱</Text>
            <Text style={styles.payButtonText}>Pay with GCash</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

        {/* Sandbox Notice */}
        <View style={styles.sandboxNotice}>
          <Text style={styles.noticeIcon}>⚠️</Text>
          <View style={styles.noticeContent}>
            <Text style={styles.noticeTitle}>Sandbox Mode</Text>
            <Text style={styles.noticeText}>This is a test environment. No real payments will be processed. Use test credentials to simulate transactions.</Text>
          </View>
        </View>

        {/* Order Info */}
        <View style={styles.orderInfo}>
          <Text style={styles.orderLabel}>Order #{orderId}</Text>
          <Text style={styles.orderAmount}>₱{totalAmount.toFixed(2)}</Text>
        </View>

        {/* Payment Method Selection */}
        {!selectedMethod && (
          <View style={styles.methodsContainer}>
            <Text style={styles.sectionTitle}>Select Payment Method</Text>

            <TouchableOpacity
              style={styles.methodCard}
              onPress={() => setSelectedMethod('paypal')}
            >
              <Text style={styles.methodIcon}>💳</Text>
              <View style={styles.methodInfo}>
                <Text style={styles.methodName}>PayPal</Text>
                <Text style={styles.methodDesc}>Secure online payment</Text>
              </View>
              <Text style={styles.methodArrow}>→</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.methodCard}
              onPress={() => setSelectedMethod('card')}
            >
              <Text style={styles.methodIcon}>💳</Text>
              <View style={styles.methodInfo}>
                <Text style={styles.methodName}>Credit/Debit Card</Text>
                <Text style={styles.methodDesc}>Visa, Mastercard, etc.</Text>
              </View>
              <Text style={styles.methodArrow}>→</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.methodCard}
              onPress={() => setSelectedMethod('gcash')}
            >
              <Text style={styles.methodIcon}>📱</Text>
              <View style={styles.methodInfo}>
                <Text style={styles.methodName}>GCash</Text>
                <Text style={styles.methodDesc}>Mobile wallet payment</Text>
              </View>
              <Text style={styles.methodArrow}>→</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Payment Forms */}
        {selectedMethod === 'paypal' && renderPayPalSandbox()}
        {selectedMethod === 'card' && renderCardSandbox()}
        {selectedMethod === 'gcash' && renderGCashSandbox()}

        {selectedMethod && (
          <TouchableOpacity
            style={styles.changeMethodButton}
            onPress={() => setSelectedMethod(null)}
          >
            <Text style={styles.changeMethodText}>← Change Payment Method</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.neutral[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[16],
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  backButton: {
    padding: ModernDesignSystem.spacing[8],
  },
  backButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.primary[600],
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
  },
  placeholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: ModernDesignSystem.spacing[16],
  },
  sandboxNotice: {
    flexDirection: 'row',
    backgroundColor: ModernDesignSystem.colors.semantic.warning[50],
    padding: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.semantic.warning[200],
    marginBottom: ModernDesignSystem.spacing[20],
  },
  noticeIcon: {
    fontSize: 32,
    marginRight: ModernDesignSystem.spacing[12],
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '700',
    color: ModernDesignSystem.colors.semantic.warning[800],
    marginBottom: ModernDesignSystem.spacing[4],
  },
  noticeText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.semantic.warning[700],
    lineHeight: 20,
  },
  orderInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    marginBottom: ModernDesignSystem.spacing[20],
    ...ModernDesignSystem.shadows.sm,
  },
  orderLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
  },
  orderAmount: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '800',
    color: ModernDesignSystem.colors.primary[600],
  },
  sectionTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[16],
  },
  methodsContainer: {
    marginBottom: ModernDesignSystem.spacing[20],
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    marginBottom: ModernDesignSystem.spacing[12],
    ...ModernDesignSystem.shadows.sm,
  },
  methodIcon: {
    fontSize: 32,
    marginRight: ModernDesignSystem.spacing[12],
  },
  methodInfo: {
    flex: 1,
  },
  methodName: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: 2,
  },
  methodDesc: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
  },
  methodArrow: {
    fontSize: 20,
    color: ModernDesignSystem.colors.neutral[400],
  },
  methodContainer: {
    backgroundColor: 'white',
    padding: ModernDesignSystem.spacing[20],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    ...ModernDesignSystem.shadows.md,
  },
  methodTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.xl,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[16],
  },
  sandboxInfo: {
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    padding: ModernDesignSystem.spacing[12],
    borderRadius: ModernDesignSystem.borderRadius.md,
    marginBottom: ModernDesignSystem.spacing[16],
  },
  sandboxLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[700],
    marginBottom: 4,
  },
  sandboxText: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
    lineHeight: 18,
  },
  formGroup: {
    marginBottom: ModernDesignSystem.spacing[16],
  },
  inputLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    fontWeight: '600',
    color: ModernDesignSystem.colors.neutral[700],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  input: {
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[300],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    padding: ModernDesignSystem.spacing[12],
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
  },
  helperText: {
    fontSize: ModernDesignSystem.typography.fontSize.xs,
    color: ModernDesignSystem.colors.neutral[500],
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    gap: ModernDesignSystem.spacing[12],
  },
  halfWidth: {
    flex: 1,
  },
  amountBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: ModernDesignSystem.colors.primary[50],
    padding: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    marginBottom: ModernDesignSystem.spacing[20],
  },
  amountLabel: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '600',
    color: ModernDesignSystem.colors.primary[700],
  },
  amountValue: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '800',
    color: ModernDesignSystem.colors.primary[600],
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ModernDesignSystem.spacing[16],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    ...ModernDesignSystem.shadows.md,
  },
  paypalButton: {
    backgroundColor: '#0070BA',
  },
  cardButton: {
    backgroundColor: ModernDesignSystem.colors.primary[600],
  },
  gcashButton: {
    backgroundColor: '#007DFF',
  },
  payButtonIcon: {
    fontSize: 24,
    marginRight: ModernDesignSystem.spacing[8],
  },
  payButtonText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    fontWeight: '700',
    color: 'white',
  },
  changeMethodButton: {
    alignItems: 'center',
    padding: ModernDesignSystem.spacing[16],
    marginTop: ModernDesignSystem.spacing[16],
  },
  changeMethodText: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.primary[600],
    fontWeight: '600',
  },
});

export default SandboxPaymentScreen;
