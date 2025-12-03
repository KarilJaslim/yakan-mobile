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
  Animated,
  Dimensions,
  Linking,
} from 'react-native';
import { CustomOrder } from '../services/apiTypes';
import api from '../services/api';

const { width: screenWidth } = Dimensions.get('window');

interface OrderTrackingScreenProps {
  orderId?: number;
  onBack?: () => void;
}

interface TrackingStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'completed' | 'current' | 'failed';
  timestamp?: string;
  details?: string;
}

interface TrackingInfo {
  order: CustomOrder;
  steps: TrackingStep[];
  estimatedDelivery?: string;
  currentStatus: string;
  trackingNumber?: string;
  courierInfo?: {
    name: string;
    phone: string;
    trackingUrl?: string;
  };
}

const OrderTrackingScreen: React.FC<OrderTrackingScreenProps> = ({ 
  orderId, 
  onBack 
}) => {
  const [trackingInfo, setTrackingInfo] = useState<TrackingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedStep, setSelectedStep] = useState<TrackingStep | null>(null);
  const [fadeAnimation] = useState(new Animated.Value(0));
  const [slideAnimation] = useState(new Animated.Value(screenWidth));

  useEffect(() => {
    if (orderId) {
      loadTrackingInfo();
    }
  }, [orderId]);

  const loadTrackingInfo = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/custom-orders/${orderId}`);
      
      if (response.data.success) {
        const order = response.data.data;
        const trackingData = generateTrackingData(order);
        setTrackingInfo(trackingData);
        
        // Animate content appearance
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start();
      } else {
        Alert.alert('Error', response.data.message || 'Failed to load tracking information');
      }
    } catch (error: any) {
      console.error('Tracking error:', error);
      Alert.alert('Error', 'Failed to load tracking information');
    } finally {
      setLoading(false);
    }
  };

  const refreshTracking = async () => {
    setRefreshing(true);
    await loadTrackingInfo();
    setRefreshing(false);
  };

  const generateTrackingData = (order: CustomOrder): TrackingInfo => {
    const steps: TrackingStep[] = [];
    
    // Order Placed
    steps.push({
      id: 'order_placed',
      title: 'Order Placed',
      description: 'Your custom order has been received',
      status: 'completed',
      timestamp: order.created_at,
      details: `Order #${order.id} placed successfully`,
    });

    // Payment Status
    if (order.payment_status === 'paid') {
      steps.push({
        id: 'payment_confirmed',
        title: 'Payment Confirmed',
        description: 'Payment has been verified',
        status: 'completed',
        details: 'Payment received and verified',
      });
    } else if (order.payment_status === 'pending') {
      steps.push({
        id: 'payment_pending',
        title: 'Payment Pending',
        description: 'Waiting for payment confirmation',
        status: 'current',
        details: 'Payment verification in progress',
      });
    }

    // Design Review
    if (order.status === 'pending' || order.status === 'processing') {
      steps.push({
        id: 'design_review',
        title: 'Design Review',
        description: 'Reviewing your custom design specifications',
        status: order.status === 'pending' ? 'current' : 'completed',
        details: order.specifications ? `Specifications: ${order.specifications}` : 'Reviewing order requirements',
      });
    }

    // Crafting/Production
    if (order.status === 'processing') {
      steps.push({
        id: 'crafting',
        title: 'Crafting in Progress',
        description: 'Your Yakan product is being crafted',
        status: 'current',
        details: 'Artisan is working on your custom order',
      });
    } else if (order.status === 'completed') {
      steps.push({
        id: 'crafting',
        title: 'Crafting Completed',
        description: 'Your Yakan product has been crafted',
        status: 'completed',
        details: 'Product quality checked and ready for delivery',
      });
    }

    // Quality Check
    if (order.status === 'completed') {
      steps.push({
        id: 'quality_check',
        title: 'Quality Check',
        description: 'Final quality inspection',
        status: 'completed',
        details: 'Product passed quality assurance',
      });
    }

    // Shipping
    if (order.status === 'shipped') {
      steps.push({
        id: 'shipping',
        title: 'Out for Delivery',
        description: 'Your order is on its way',
        status: 'current',
        timestamp: order.shipped_at,
        details: order.tracking_number ? `Tracking: ${order.tracking_number}` : 'Package in transit',
      });
    } else if (order.status === 'delivered') {
      steps.push({
        id: 'shipping',
        title: 'Delivered',
        description: 'Your order has been delivered',
        status: 'completed',
        timestamp: order.delivered_at,
        details: 'Package successfully delivered',
      });
    }

    // Determine current status
    let currentStatus = 'Processing';
    if (order.status === 'pending') currentStatus = 'Pending Payment';
    if (order.status === 'processing') currentStatus = 'In Production';
    if (order.status === 'completed') currentStatus = 'Ready for Delivery';
    if (order.status === 'shipped') currentStatus = 'Out for Delivery';
    if (order.status === 'delivered') currentStatus = 'Delivered';
    if (order.status === 'cancelled') currentStatus = 'Cancelled';

    return {
      order,
      steps,
      currentStatus,
      trackingNumber: order.tracking_number,
      estimatedDelivery: order.estimated_delivery,
      courierInfo: order.tracking_number ? {
        name: 'Yakan Express',
        phone: '0912-345-6789',
        trackingUrl: `https://track.yakan-ecommerce.com/${order.tracking_number}`,
      } : undefined,
    };
  };

  const handleStepPress = (step: TrackingStep) => {
    setSelectedStep(step);
    setShowDetailsModal(true);
    Animated.timing(slideAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const hideDetailsModal = () => {
    Animated.timing(slideAnimation, {
      toValue: screenWidth,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowDetailsModal(false);
      setSelectedStep(null);
    });
  };

  const callCourier = () => {
    if (trackingInfo?.courierInfo?.phone) {
      Linking.openURL(`tel:${trackingInfo.courierInfo.phone}`);
    }
  };

  const trackShipment = () => {
    if (trackingInfo?.courierInfo?.trackingUrl) {
      Linking.openURL(trackingInfo.courierInfo.trackingUrl);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#27ae60';
      case 'current': return '#3498db';
      case 'failed': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const renderTrackingStep = (step: TrackingStep, index: number) => {
    const isLast = index === trackingInfo!.steps.length - 1;
    const statusColor = getStatusColor(step.status);
    
    return (
      <TouchableOpacity
        key={step.id}
        style={styles.stepContainer}
        onPress={() => handleStepPress(step)}
      >
        <View style={styles.stepTimeline}>
          <View style={[styles.stepDot, { backgroundColor: statusColor }]} />
          {!isLast && <View style={[styles.stepLine, { backgroundColor: step.status === 'completed' ? '#27ae60' : '#e9ecef' }]} />}
        </View>
        
        <View style={styles.stepContent}>
          <View style={styles.stepHeader}>
            <Text style={[styles.stepTitle, { color: statusColor }]}>{step.title}</Text>
            {step.timestamp && (
              <Text style={styles.stepTimestamp}>{formatDate(step.timestamp)}</Text>
            )}
          </View>
          <Text style={styles.stepDescription}>{step.description}</Text>
        </View>
        
        <View style={styles.stepArrow}>
          <Text style={styles.arrowIcon}>›</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#e74c3c" />
      <Text style={styles.loadingText}>Loading tracking information...</Text>
    </View>
  );

  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorText}>Unable to load tracking information</Text>
      <TouchableOpacity style={styles.retryButton} onPress={loadTrackingInfo}>
        <Text style={styles.retryButtonText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );

  const renderTrackingInfo = () => {
    if (!trackingInfo) return null;

    return (
      <Animated.View style={[styles.container, { opacity: fadeAnimation }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Tracking</Text>
          <TouchableOpacity onPress={refreshTracking} style={styles.refreshButton}>
            <ActivityIndicator size="small" color="#e74c3c" animating={refreshing} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Order Summary Card */}
          <View style={styles.orderSummaryCard}>
            <View style={styles.orderHeader}>
              <View>
                <Text style={styles.orderNumber}>Order #{trackingInfo.order.id}</Text>
                <Text style={styles.orderStatus}>{trackingInfo.currentStatus}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trackingInfo.currentStatus) }]}>
                <Text style={styles.statusText}>{trackingInfo.currentStatus}</Text>
              </View>
            </View>
            
            <View style={styles.orderDetails}>
              <Text style={styles.orderDetail}>Quantity: {trackingInfo.order.quantity}</Text>
              <Text style={styles.orderDetail}>Total: ₱{typeof trackingInfo.order.final_price === 'number' ? trackingInfo.order.final_price.toFixed(2) : '0.00'}</Text>
              {trackingInfo.estimatedDelivery && (
                <Text style={styles.orderDetail}>Est. Delivery: {trackingInfo.estimatedDelivery}</Text>
              )}
            </View>
          </View>

          {/* Tracking Steps */}
          <View style={styles.trackingSection}>
            <Text style={styles.sectionTitle}>Tracking Timeline</Text>
            {trackingInfo.steps.map((step, index) => renderTrackingStep(step, index))}
          </View>

          {/* Courier Information */}
          {trackingInfo.courierInfo && (
            <View style={styles.courierSection}>
              <Text style={styles.sectionTitle}>Courier Information</Text>
              <View style={styles.courierCard}>
                <View style={styles.courierInfo}>
                  <Text style={styles.courierName}>{trackingInfo.courierInfo.name}</Text>
                  <Text style={styles.courierPhone}>{trackingInfo.courierInfo.phone}</Text>
                  {trackingInfo.trackingNumber && (
                    <Text style={styles.trackingNumber}>Tracking: {trackingInfo.trackingNumber}</Text>
                  )}
                </View>
                <View style={styles.courierActions}>
                  <TouchableOpacity style={styles.courierButton} onPress={callCourier}>
                    <Text style={styles.courierButtonText}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.courierButton} onPress={trackShipment}>
                    <Text style={styles.courierButtonText}>Track</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Order Details */}
          <View style={styles.detailsSection}>
            <Text style={styles.sectionTitle}>Order Details</Text>
            <View style={styles.detailsCard}>
              {trackingInfo.order.specifications && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Specifications:</Text>
                  <Text style={styles.detailValue}>{trackingInfo.order.specifications}</Text>
                </View>
              )}
              {trackingInfo.order.primary_color && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Primary Color:</Text>
                  <View style={styles.colorContainer}>
                    <View style={[styles.colorDot, { backgroundColor: trackingInfo.order.primary_color }]} />
                    <Text style={styles.detailValue}>{trackingInfo.order.primary_color}</Text>
                  </View>
                </View>
              )}
              {trackingInfo.order.delivery_address && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Delivery Address:</Text>
                  <Text style={styles.detailValue}>{trackingInfo.order.delivery_address}</Text>
                </View>
              )}
              {trackingInfo.order.phone && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Contact:</Text>
                  <Text style={styles.detailValue}>{trackingInfo.order.phone}</Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Step Details Modal */}
        <Modal
          visible={showDetailsModal}
          transparent
          animationType="none"
          onRequestClose={hideDetailsModal}
        >
          <Animated.View style={[styles.modalOverlay, { transform: [{ translateX: slideAnimation }] }]}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedStep?.title}</Text>
                <TouchableOpacity onPress={hideDetailsModal}>
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.modalBody}>
                <Text style={styles.modalDescription}>{selectedStep?.description}</Text>
                {selectedStep?.details && (
                  <View style={styles.modalDetails}>
                    <Text style={styles.modalDetailsTitle}>Details</Text>
                    <Text style={styles.modalDetailsText}>{selectedStep.details}</Text>
                  </View>
                )}
                {selectedStep?.timestamp && (
                  <View style={styles.modalTimestamp}>
                    <Text style={styles.modalTimestampLabel}>Timestamp</Text>
                    <Text style={styles.modalTimestampValue}>{formatDate(selectedStep.timestamp)}</Text>
                  </View>
                )}
              </View>
            </View>
          </Animated.View>
        </Modal>
      </Animated.View>
    );
  };

  if (loading && !trackingInfo) {
    return renderLoadingState();
  }

  if (!trackingInfo) {
    return renderErrorState();
  }

  return renderTrackingInfo();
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
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  orderSummaryCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  orderNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  orderStatus: {
    fontSize: 14,
    color: '#6c757d',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  orderDetails: {
    gap: 4,
  },
  orderDetail: {
    fontSize: 14,
    color: '#6c757d',
  },
  trackingSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  stepTimeline: {
    alignItems: 'center',
    marginRight: 16,
  },
  stepDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  stepLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  stepContent: {
    flex: 1,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  stepTimestamp: {
    fontSize: 12,
    color: '#6c757d',
  },
  stepDescription: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
  },
  stepArrow: {
    marginLeft: 12,
  },
  arrowIcon: {
    fontSize: 20,
    color: '#6c757d',
  },
  courierSection: {
    marginBottom: 20,
  },
  courierCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  courierInfo: {
    flex: 1,
  },
  courierName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  courierPhone: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 4,
  },
  trackingNumber: {
    fontSize: 12,
    color: '#3498db',
    fontWeight: '500',
  },
  courierActions: {
    flexDirection: 'row',
    gap: 8,
  },
  courierButton: {
    backgroundColor: '#3498db',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  courierButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  detailsSection: {
    marginBottom: 20,
  },
  detailsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  detailRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    color: '#6c757d',
  },
  colorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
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
    fontSize: 16,
    color: '#2c3e50',
    lineHeight: 24,
    marginBottom: 16,
  },
  modalDetails: {
    marginBottom: 16,
  },
  modalDetailsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  modalDetailsText: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
  },
  modalTimestamp: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
  },
  modalTimestampLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  modalTimestampValue: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },
});

export default OrderTrackingScreen;
