import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { customOrdersApi } from '../services/apiEndpoints';

interface CustomOrderDetails {
  id: number;
  status: string;
  quantity: number;
  specifications?: string;
  patterns?: string[];
  final_price: number;
  created_at: string;
  updated_at: string;
  product?: {
    id: number;
    name: string;
    price: number;
  };
  payment_status?: string;
  tracking_number?: string;
}

interface CustomOrderDetailsScreenProps {
  orderId: number;
  onBack: () => void;
  onPayment: (orderId: number) => void;
  onTrack: (trackingNumber: string) => void;
}

const CustomOrderDetailsScreen: React.FC<CustomOrderDetailsScreenProps> = ({ 
  orderId, 
  onBack, 
  onPayment,
  onTrack 
}) => {
  const [order, setOrder] = useState<CustomOrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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

  const getStatusConfig = (status: string) => {
    const configs: Record<string, any> = {
      pending: {
        bg: '#fef3c7',
        text: '#92400e',
        icon: '⏳',
        label: 'Pending'
      },
      in_progress: {
        bg: '#dbeafe',
        text: '#1e40af',
        icon: '🔧',
        label: 'In Progress'
      },
      completed: {
        bg: '#d1fae5',
        text: '#065f46',
        icon: '✅',
        label: 'Completed'
      },
      cancelled: {
        bg: '#fee2e2',
        text: '#991b1b',
        icon: '❌',
        label: 'Cancelled'
      }
    };
    return configs[status] || configs.pending;
  };

  const handleAcceptPrice = async () => {
    if (!order) return;
    try {
      setSubmitting(true);
      const response = await customOrdersApi.acceptPrice(order.id);
      if (response.data.success) {
        Alert.alert('Success', 'You have accepted the quoted price.');
        await loadOrderDetails();
      } else {
        Alert.alert('Error', response.data.message || 'Failed to accept price');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to accept price. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectPrice = async () => {
    if (!order) return;
    Alert.alert(
      'Reject Quoted Price',
      'Are you sure you want to reject this quote? This may cancel or restart the custom order process.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              setSubmitting(true);
              const response = await customOrdersApi.rejectPrice(order.id);
              if (response.data.success) {
                Alert.alert('Quote Rejected', 'Your decision has been sent to the team.');
                await loadOrderDetails();
              } else {
                Alert.alert('Error', response.data.message || 'Failed to reject price');
              }
            } catch (error: any) {
              Alert.alert('Error', 'Failed to reject price. Please try again.');
            } finally {
              setSubmitting(false);
            }
          }
        }
      ]
    );
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    Alert.alert(
      'Cancel Custom Order',
      'Are you sure you want to cancel this custom order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setSubmitting(true);
              const response = await customOrdersApi.cancel(order.id);
              if (response.data.success) {
                Alert.alert('Order Cancelled', 'Your custom order has been cancelled.');
                await loadOrderDetails();
              } else {
                Alert.alert('Error', response.data.message || 'Failed to cancel order');
              }
            } catch (error: any) {
              Alert.alert('Error', 'Failed to cancel order. Please try again.');
            } finally {
              setSubmitting(false);
            }
          }
        }
      ]
    );
  };

  const getPaymentStatusConfig = (status: string) => {
    const configs: Record<string, any> = {
      pending: {
        bg: '#fef3c7',
        text: '#92400e',
        label: 'Payment Pending'
      },
      paid: {
        bg: '#d1fae5',
        text: '#065f46',
        label: 'Paid'
      },
      failed: {
        bg: '#fee2e2',
        text: '#991b1b',
        label: 'Payment Failed'
      }
    };
    return configs[status] || configs.pending;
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

  const statusConfig = getStatusConfig(order.status);
  const paymentConfig = getPaymentStatusConfig(order.payment_status || 'pending');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Order Header */}
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <Text style={styles.orderNumber}>Order #{order.id}</Text>
            <Text style={styles.orderDate}>
              {new Date(order.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
            <Text style={styles.statusIcon}>{statusConfig.icon}</Text>
            <Text style={[styles.statusText, { color: statusConfig.text }]}>
              {statusConfig.label}
            </Text>
          </View>
        </View>

        {/* Product Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Product Information</Text>
          <View style={styles.productCard}>
            <View style={styles.productInfo}>
              <Text style={styles.productName}>
                {order.product?.name || 'Custom Product'}
              </Text>
              <Text style={styles.productQuantity}>Quantity: {order.quantity}</Text>
              <Text style={styles.productPrice}>
                ₱{order.product?.price ? 
                  ((typeof order.product.price === 'number' ? order.product.price : typeof order.product.price === 'string' ? parseFloat(order.product.price) : 0) * order.quantity).toFixed(2) : 
                  '0.00'}
              </Text>
            </View>
          </View>
        </View>

        {/* Specifications */}
        {order.specifications && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specifications</Text>
            <View style={styles.specsCard}>
              <Text style={styles.specsText}>{order.specifications}</Text>
            </View>
          </View>
        )}

        {/* Yakan Patterns */}
        {order.patterns && order.patterns.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Yakan Patterns</Text>
            <View style={styles.patternsContainer}>
              {order.patterns.map((pattern, index) => (
                <View key={index} style={styles.patternChip}>
                  <Text style={styles.patternText}>{pattern}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Payment Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Information</Text>
          <View style={styles.paymentCard}>
            <View style={styles.paymentStatus}>
              <View style={[styles.paymentBadge, { backgroundColor: paymentConfig.bg }]}>
                <Text style={[styles.paymentStatusText, { color: paymentConfig.text }]}>
                  {paymentConfig.label}
                </Text>
              </View>
            </View>
            <View style={styles.priceInfo}>
              <Text style={styles.priceLabel}>Total Amount</Text>
              <Text style={styles.priceAmount}>₱{typeof order.final_price === 'number' ? order.final_price.toFixed(2) : typeof order.final_price === 'string' ? parseFloat(order.final_price).toFixed(2) : '0.00'}</Text>
            </View>
          </View>
        </View>

        {/* Tracking Information */}
        {order.tracking_number && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tracking Information</Text>
            <View style={styles.trackingCard}>
              <Text style={styles.trackingLabel}>Tracking Number</Text>
              <Text style={styles.trackingNumber}>{order.tracking_number}</Text>
              <TouchableOpacity 
                style={styles.trackButton}
                onPress={() => onTrack(order.tracking_number!)}
              >
                <Text style={styles.trackButtonText}>Track Order</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions</Text>
          <View style={styles.actionsContainer}>
            {/* Accept / Reject price when quoted and not yet paid/cancelled */}
            {order.final_price && order.payment_status === 'pending' && order.status !== 'cancelled' && (
              <>
                <TouchableOpacity 
                  style={[styles.actionButton, submitting && styles.disabledButton]}
                  onPress={handleAcceptPrice}
                  disabled={submitting}
                >
                  <Text style={styles.actionButtonText}>Accept Quoted Price</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.actionButton, styles.secondaryButton, submitting && styles.disabledButton]}
                  onPress={handleRejectPrice}
                  disabled={submitting}
                >
                  <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
                    Reject Quote
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {/* Direct payment when pending and not cancelled */}
            {order.payment_status === 'pending' && order.status !== 'cancelled' && (
              <TouchableOpacity 
                style={[styles.actionButton, submitting && styles.disabledButton]}
                onPress={() => onPayment(order.id)}
                disabled={submitting}
              >
                <Text style={styles.actionButtonText}>Complete Payment</Text>
              </TouchableOpacity>
            )}
            
            {/* Tracking when tracking number is present */}
            {order.tracking_number && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={() => onTrack(order.tracking_number!)}
              >
                <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
                  Track Order
                </Text>
              </TouchableOpacity>
            )}

            {/* Cancel order while still pending / not cancelled */}
            {order.status !== 'cancelled' && order.payment_status === 'pending' && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.secondaryButton, styles.dangerButton, submitting && styles.disabledButton]}
                onPress={handleCancelOrder}
                disabled={submitting}
              >
                <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
                  Cancel Custom Order
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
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
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  orderInfo: {
    flex: 1,
  },
  orderNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2c3e50',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 14,
    color: '#6c757d',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 12,
  },
  productCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
  },
  productQuantity: {
    fontSize: 16,
    color: '#6c757d',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: '#e74c3c',
  },
  specsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  specsText: {
    fontSize: 16,
    color: '#2c3e50',
    lineHeight: 24,
  },
  patternsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  patternChip: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  patternText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  paymentCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  paymentStatus: {
    marginBottom: 16,
  },
  paymentBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  paymentStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  priceInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 16,
    color: '#6c757d',
  },
  priceAmount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#e74c3c',
  },
  trackingCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  trackingLabel: {
    fontSize: 16,
    color: '#6c757d',
    marginBottom: 8,
  },
  trackingNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  trackButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  trackButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  secondaryButton: {
    backgroundColor: '#6c757d',
    shadowColor: '#6c757d',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButtonText: {
    color: '#e74c3c',
  },
  disabledButton: {
    opacity: 0.6,
  },
  dangerButton: {
    borderColor: '#ef4444',
  },
});

export default CustomOrderDetailsScreen;
