import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'card' | 'bank' | 'wallet';
  icon: string;
  enabled: boolean;
  description?: string;
  fees?: {
    fixed: number;
    percentage: number;
  };
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  orderId: number;
  paymentMethodId: string;
  customerInfo: {
    name: string;
    email: string;
    phone: string;
  };
  billingAddress?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  metadata?: Record<string, any>;
}

export interface PaymentResponse {
  success: boolean;
  paymentId?: string;
  transactionId?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  message: string;
  redirectUrl?: string;
  qrCode?: string;
  bankDetails?: BankTransferDetails;
}

export interface BankTransferDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  routingNumber?: string;
  swiftCode?: string;
  referenceNumber: string;
  amount: number;
  expiresAt: string;
}

export interface SavedPaymentMethod {
  id: string;
  type: 'card' | 'bank';
  last4: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  isDefault: boolean;
  createdAt: string;
}

export class PaymentService {
  private static instance: PaymentService;
  private supportedMethods: PaymentMethod[] = [
    {
      id: 'gcash',
      name: 'GCash',
      type: 'wallet',
      icon: '💳',
      enabled: true,
      description: 'Pay with GCash wallet',
      fees: { fixed: 0, percentage: 2.5 }
    },
    {
      id: 'paymaya',
      name: 'Maya',
      type: 'wallet',
      icon: '💳',
      enabled: true,
      description: 'Pay with Maya wallet',
      fees: { fixed: 0, percentage: 2.5 }
    },
    {
      id: 'bpi',
      name: 'BPI Online',
      type: 'bank',
      icon: '🏦',
      enabled: true,
      description: 'Direct bank transfer',
      fees: { fixed: 15, percentage: 0 }
    },
    {
      id: 'bdo',
      name: 'BDO Online',
      type: 'bank',
      icon: '🏦',
      enabled: true,
      description: 'Direct bank transfer',
      fees: { fixed: 15, percentage: 0 }
    },
    {
      id: 'unionbank',
      name: 'UnionBank',
      type: 'bank',
      icon: '🏦',
      enabled: true,
      description: 'Direct bank transfer',
      fees: { fixed: 15, percentage: 0 }
    },
    {
      id: 'card',
      name: 'Credit/Debit Card',
      type: 'card',
      icon: '💳',
      enabled: true,
      description: 'Visa, Mastercard, JCB',
      fees: { fixed: 10, percentage: 3.5 }
    },
      ];

  static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }

  async initialize(): Promise<void> {
    try {
      // Load saved payment methods
      await this.loadSavedPaymentMethods();
      console.log('Payment service initialized');
    } catch (error) {
      console.error('Failed to initialize payment service:', error);
    }
  }

  getSupportedPaymentMethods(): PaymentMethod[] {
    return this.supportedMethods.filter(method => method.enabled);
  }

  getPaymentMethodById(id: string): PaymentMethod | undefined {
    return this.supportedMethods.find(method => method.id === id);
  }

  calculateFees(paymentMethodId: string, amount: number): number {
    const method = this.getPaymentMethodById(paymentMethodId);
    if (!method || !method.fees) return 0;
    
    const { fixed, percentage } = method.fees;
    return fixed + (amount * percentage / 100);
  }

  getTotalAmount(paymentMethodId: string, amount: number): number {
    return amount + this.calculateFees(paymentMethodId, amount);
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const method = this.getPaymentMethodById(request.paymentMethodId);
      if (!method) {
        return {
          success: false,
          status: 'failed',
          message: 'Invalid payment method'
        };
      }

      // Validate minimum amounts
      if (request.amount < 100) {
        return {
          success: false,
          status: 'failed',
          message: 'Minimum amount is ₱100 for online payments'
        };
      }

      // Process payment based on method type
      switch (method.type) {
        case 'wallet':
          return this.processWalletPayment(request, method);
        case 'bank':
          return this.processBankTransfer(request, method);
        case 'card':
          return this.processCardPayment(request, method);
        default:
          return {
            success: false,
            status: 'failed',
            message: 'Unsupported payment method'
          };
      }
    } catch (error: any) {
      console.error('Payment processing failed:', error);
      return {
        success: false,
        status: 'failed',
        message: error.message || 'Payment processing failed'
      };
    }
  }

  private async processWalletPayment(
    request: PaymentRequest, 
    method: PaymentMethod
  ): Promise<PaymentResponse> {
    try {
      // Simulate wallet payment processing
      const totalAmount = this.getTotalAmount(method.id, request.amount);
      
      // In a real implementation, you would integrate with GCash/Maya APIs
      const paymentId = `wallet_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Generate QR code for wallet payment
      const qrData = JSON.stringify({
        paymentId,
        amount: totalAmount,
        merchant: 'Yakan Crafts',
        orderId: request.orderId
      });

      return {
        success: true,
        paymentId,
        transactionId: paymentId,
        status: 'pending',
        message: `Please scan the QR code with your ${method.name} app to complete payment`,
        qrCode: qrData,
        redirectUrl: this.generateWalletUrl(method.id, paymentId)
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: `Failed to initiate ${method.name} payment: ${error.message}`
      };
    }
  }

  private async processBankTransfer(
    request: PaymentRequest, 
    method: PaymentMethod
  ): Promise<PaymentResponse> {
    try {
      const totalAmount = this.getTotalAmount(method.id, request.amount);
      const referenceNumber = `BANK${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
      
      // Bank details (in production, these would come from your backend)
      const bankDetails: BankTransferDetails = {
        bankName: method.name,
        accountName: 'YAKAN CRAFTS CORPORATION',
        accountNumber: this.getBankAccountNumber(method.id),
        routingNumber: method.id === 'bpi' ? '010040018' : '010530707',
        swiftCode: this.getBankSwiftCode(method.id),
        referenceNumber,
        amount: totalAmount,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
      };

      return {
        success: true,
        paymentId: `bank_${Date.now()}`,
        transactionId: referenceNumber,
        status: 'pending',
        message: `Please transfer ₱${totalAmount.toFixed(2)} to the bank account with reference number ${referenceNumber}`,
        bankDetails
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: `Failed to initiate bank transfer: ${error.message}`
      };
    }
  }

  private async processCardPayment(
    request: PaymentRequest, 
    method: PaymentMethod
  ): Promise<PaymentResponse> {
    try {
      const totalAmount = this.getTotalAmount(method.id, request.amount);
      
      // In a real implementation, you would integrate with Stripe, PayPal, or local payment gateways
      const paymentId = `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulate card payment processing
      return {
        success: true,
        paymentId,
        transactionId: paymentId,
        status: 'processing',
        message: 'Processing card payment... Please wait.',
        redirectUrl: `https://checkout.yakan-crafts.com/pay/${paymentId}`
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: `Failed to process card payment: ${error.message}`
      };
    }
  }

  
  private generateWalletUrl(walletType: string, paymentId: string): string {
    const baseUrl = Platform.OS === 'ios' ? 'gcash' : 'gcash';
    
    switch (walletType) {
      case 'gcash':
        return `gcash://payment?id=${paymentId}`;
      case 'paymaya':
        return `mayaph://pay?id=${paymentId}`;
      default:
        return '#';
    }
  }

  private getBankAccountNumber(bankId: string): string {
    const accounts: Record<string, string> = {
      'bpi': '1234567890',
      'bdo': '0987654321',
      'unionbank': '1122334455'
    };
    return accounts[bankId] || '0000000000';
  }

  private getBankSwiftCode(bankId: string): string {
    const swiftCodes: Record<string, string> = {
      'bpi': 'BOPIPHMM',
      'bdo': 'BNORPHMM',
      'unionbank': 'UBPHPHMM'
    };
    return swiftCodes[bankId] || 'PHILPHMM';
  }

  async savePaymentMethod(paymentMethod: Omit<SavedPaymentMethod, 'id' | 'createdAt'>): Promise<SavedPaymentMethod> {
    try {
      const savedMethod: SavedPaymentMethod = {
        ...paymentMethod,
        id: `saved_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString()
      };

      const existingMethods = await this.getSavedPaymentMethods();
      
      // If setting as default, remove default from others
      if (savedMethod.isDefault) {
        existingMethods.forEach(method => method.isDefault = false);
      }

      existingMethods.push(savedMethod);
      await AsyncStorage.setItem('saved_payment_methods', JSON.stringify(existingMethods));

      return savedMethod;
    } catch (error: any) {
      console.error('Failed to save payment method:', error);
      throw new Error('Failed to save payment method');
    }
  }

  async getSavedPaymentMethods(): Promise<SavedPaymentMethod[]> {
    try {
      const saved = await AsyncStorage.getItem('saved_payment_methods');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Failed to get saved payment methods:', error);
      return [];
    }
  }

  async deleteSavedPaymentMethod(id: string): Promise<void> {
    try {
      const existingMethods = await this.getSavedPaymentMethods();
      const updatedMethods = existingMethods.filter(method => method.id !== id);
      await AsyncStorage.setItem('saved_payment_methods', JSON.stringify(updatedMethods));
    } catch (error: any) {
      console.error('Failed to delete saved payment method:', error);
      throw new Error('Failed to delete payment method');
    }
  }

  async setDefaultPaymentMethod(id: string): Promise<void> {
    try {
      const existingMethods = await this.getSavedPaymentMethods();
      const updatedMethods = existingMethods.map(method => ({
        ...method,
        isDefault: method.id === id
      }));
      await AsyncStorage.setItem('saved_payment_methods', JSON.stringify(updatedMethods));
    } catch (error: any) {
      console.error('Failed to set default payment method:', error);
      throw new Error('Failed to set default payment method');
    }
  }

  async verifyPayment(paymentId: string): Promise<PaymentResponse> {
    try {
      // In a real implementation, you would check with your backend
      // This is a simulation
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Randomly return success or pending for demo
      const isCompleted = Math.random() > 0.3;

      return {
        success: isCompleted,
        paymentId,
        transactionId: paymentId,
        status: isCompleted ? 'completed' : 'pending',
        message: isCompleted ? 'Payment completed successfully!' : 'Payment is still being processed.'
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: `Failed to verify payment: ${error.message}`
      };
    }
  }

  async cancelPayment(paymentId: string): Promise<PaymentResponse> {
    try {
      // In a real implementation, you would call your backend to cancel
      return {
        success: true,
        paymentId,
        status: 'cancelled',
        message: 'Payment cancelled successfully.'
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: `Failed to cancel payment: ${error.message}`
      };
    }
  }

  private async loadSavedPaymentMethods(): Promise<void> {
    // This method is called during initialization
    // The actual loading happens in getSavedPaymentMethods()
  }

  // Utility methods
  formatAmount(amount: number): string {
    return `₱${amount.toFixed(2)}`;
  }

  formatCardNumber(cardNumber: string): string {
    // Show only last 4 digits
    return `**** **** **** ${cardNumber.slice(-4)}`;
  }

  validateCardNumber(cardNumber: string): boolean {
    // Basic Luhn algorithm check
    const cleaned = cardNumber.replace(/\s/g, '');
    const sum = cleaned.split('').reduce((acc, digit, index) => {
      const num = parseInt(digit);
      let doubled = num;
      if (index % 2 === cleaned.length % 2) {
        doubled = num * 2;
        if (doubled > 9) doubled -= 9;
      }
      return acc + doubled;
    }, 0);
    return sum % 10 === 0 && cleaned.length >= 13 && cleaned.length <= 19;
  }

  validateExpiryMonth(month: number): boolean {
    return month >= 1 && month <= 12;
  }

  validateExpiryYear(year: number): boolean {
    const currentYear = new Date().getFullYear();
    return year >= currentYear && year <= currentYear + 20;
  }

  validateCVV(cvv: string, cardType?: string): boolean {
    const length = cardType === 'amex' ? 4 : 3;
    return /^\d+$/.test(cvv) && cvv.length === length;
  }
}

// Export singleton instance
export default PaymentService.getInstance();
