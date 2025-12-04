import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, FlatList, Alert, ActivityIndicator, Modal, RefreshControl, TextInput, Animated } from 'react-native';
import { ordersApi, trackingApi } from '../services/apiEndpoints';
import api from '../services/api';
import OrderMapTrackingScreen from './OrderMapTrackingScreen';
import { useAuth } from '../contexts/AuthContext';

interface Order {
  id: number;
  status: string;
  total_amount: number;
  created_at: string;
  orderItems: Array<{
    quantity: number;
    product: {
      name: string;
    };
  }>;
}

interface OrderScreenProps {
  onNavigate?: (screen: string) => void;
}

const OrderScreen: React.FC<OrderScreenProps> = ({ onNavigate }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingData, setTrackingData] = useState<any>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [showMapTracking, setShowMapTracking] = useState(false);
  const [selectedOrderForMap, setSelectedOrderForMap] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [modalAnimation] = useState(new Animated.Value(0));
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    // Only load orders when auth is initialized and user is authenticated
    if (!authLoading && isAuthenticated) {
      loadOrders();
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    filterOrders();
  }, [orders, searchQuery, selectedFilter]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await ordersApi.getOrders();
      if (response.data.success) {
        setOrders(response.data.data);
      }
    } catch (error: any) {
      console.error('Orders API Error:', error);
      Alert.alert('Error', 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const filterOrders = () => {
    let filtered = orders;
    
    // Apply status filter
    if (selectedFilter !== 'all') {
      filtered = filtered.filter(order => order.status === selectedFilter);
    }
    
    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(order => 
        order.id.toString().includes(searchQuery.toLowerCase()) ||
        order.status.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredOrders(filtered);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return '#ffc107';
      case 'processing':
        return '#17a2b8';
      case 'shipped':
        return '#6f42c1';
      case 'delivered':
        return '#28a745';
      case 'cancelled':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const getStatusText = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const viewOrderDetails = (order: Order) => {
    // Use the existing order data instead of making another API call
    setSelectedOrder(order);
    // Animate modal appearance
    Animated.sequence([
      Animated.timing(modalAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start();
  };

  const trackOrder = async (orderId: number) => {
    try {
      setTrackingLoading(true);
      // Generate tracking number from order ID (format: YKAN-2024-{orderId})
      const trackingNumber = `YKAN-${new Date().getFullYear()}-${orderId.toString().padStart(5, '0')}`;
      const response = await trackingApi.trackOrder(trackingNumber);
      
      if (response.data.success) {
        setTrackingData(response.data.data);
      } else {
        Alert.alert('Tracking Info', `Order #${orderId} is being processed. Tracking will be available once shipped.`);
      }
    } catch (error: any) {
      Alert.alert('Info', `Tracking for Order #${orderId} will be available once the order is shipped.`);
    } finally {
      setTrackingLoading(false);
    }
  };

  const closeModal = () => {
    Animated.sequence([
      Animated.timing(modalAnimation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      })
    ]).start(() => {
      setSelectedOrder(null);
    });
  };

  const trackOrderOnMap = (orderId: number) => {
    setSelectedOrderForMap(orderId);
    setShowMapTracking(true);
  };

  const getTrackingStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return '✅';
      case 'out for delivery': return '🚚';
      case 'in transit': return '📦';
      case 'processing': return '⚙️';
      case 'pending': return '⏳';
      default: return '📋';
    }
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <Animated.View style={styles.orderItem}>
      <View style={styles.orderHeader}>
        <View style={styles.orderInfoSection}>
          <View style={styles.orderNumberContainer}>
            <Text style={styles.orderNumber}>#{item.id}</Text>
            <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
          </View>
          <View style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) }
          ]}>
            <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.orderContent}>
        <View style={styles.orderSummary}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemCountLabel}>Items</Text>
            <Text style={styles.itemCount}>
              {item.orderItems ? item.orderItems.reduce((sum, item) => sum + item.quantity, 0) : 0}
            </Text>
          </View>
          <View style={styles.priceInfo}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalAmount}>₱{typeof item.total_amount === 'number' ? item.total_amount.toFixed(2) : typeof item.total_amount === 'string' ? parseFloat(item.total_amount).toFixed(2) : '0.00'}</Text>
          </View>
        </View>
        
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.trackButton}
            onPress={() => trackOrder(item.id)}
            activeOpacity={0.7}
          >
            <Text style={styles.trackButtonIcon}>📍</Text>
            <Text style={styles.trackButtonText}>Track</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.viewButton}
            onPress={() => viewOrderDetails(item)}
            activeOpacity={0.7}
          >
            <Text style={styles.viewButtonText}>Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );

  const renderTrackingModal = () => {
    if (!trackingData) return null;

    return (
      <View style={styles.modalOverlay}>
        <ScrollView style={styles.trackingModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Order Tracking</Text>
            <TouchableOpacity onPress={() => setTrackingData(null)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.trackingBody}>
            {/* Order Overview */}
            <View style={styles.trackingOverview}>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trackingData.status) }]}>
                <Text style={styles.statusText}>{trackingData.status}</Text>
              </View>
              
              <View style={styles.trackingInfo}>
                <View style={styles.trackingRow}>
                  <Text style={styles.trackingLabel}>Tracking Number:</Text>
                  <Text style={styles.trackingValue}>{trackingData.tracking_number}</Text>
                </View>
                <View style={styles.trackingRow}>
                  <Text style={styles.trackingLabel}>Order Date:</Text>
                  <Text style={styles.trackingValue}>{formatDate(trackingData.created_at)}</Text>
                </View>
                {trackingData.estimated_delivery && (
                  <View style={styles.trackingRow}>
                    <Text style={styles.trackingLabel}>Est. Delivery:</Text>
                    <Text style={styles.trackingValue}>{formatDate(trackingData.estimated_delivery)}</Text>
                  </View>
                )}
                {trackingData.current_location && (
                  <View style={styles.trackingRow}>
                    <Text style={styles.trackingLabel}>Current Location:</Text>
                    <Text style={styles.trackingValue}>{trackingData.current_location}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Timeline */}
            <View style={styles.timelineSection}>
              <View style={styles.timelineTitleRow}>
                <Text style={styles.timelineTitle}>Tracking Timeline</Text>
                <TouchableOpacity 
                  style={styles.mapViewButton}
                  onPress={() => {
                    const orderId = orders.find(o => o.id.toString() === trackingData.tracking_number.split('-')[2])?.id;
                    if (orderId) {
                      setTrackingData(null);
                      trackOrderOnMap(orderId);
                    }
                  }}
                >
                  <Text style={styles.mapViewIcon}>🗺️</Text>
                  <Text style={styles.mapViewText}>View on Map</Text>
                </TouchableOpacity>
              </View>
              {trackingData.timeline && trackingData.timeline.length > 0 ? trackingData.timeline.map((event: any, index: number) => (
                <View key={index} style={styles.timelineItem}>
                  <View style={styles.timelineMarker}>
                    <Text style={styles.timelineIcon}>{getTrackingStatusIcon(event.status)}</Text>
                    {index < trackingData.timeline.length - 1 && (
                      <View style={styles.timelineLine} />
                    )}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineStatus}>{event.status}</Text>
                    <Text style={styles.timelineLocation}>{event.location}</Text>
                    <Text style={styles.timelineDescription}>{event.description}</Text>
                    <Text style={styles.timelineDate}>
                      {formatDate(event.date)} • {event.time}
                    </Text>
                  </View>
                </View>
              )) : (
                <Text style={styles.emptyTimelineText}>No tracking events available yet</Text>
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderSearchAndFilter = () => (
    <View style={styles.searchFilterContainer}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search orders..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#999"
        />
        <Text style={styles.searchIcon}>🔍</Text>
      </View>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterChip,
              selectedFilter === filter && styles.filterChipActive
            ]}
            onPress={() => setSelectedFilter(filter)}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterText,
              selectedFilter === filter && styles.filterTextActive
            ]}>
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderOrderDetails = () => {
    if (!selectedOrder) return null;

    return (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Order Details</Text>
            <TouchableOpacity onPress={() => setSelectedOrder(null)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalBody}>
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Order Number:</Text>
              <Text style={styles.detailValue}>#{selectedOrder.id}</Text>
            </View>
            
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Status:</Text>
              <View style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(selectedOrder.status) }
              ]}>
                <Text style={styles.statusText}>{getStatusText(selectedOrder.status)}</Text>
              </View>
            </View>
            
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Date:</Text>
              <Text style={styles.detailValue}>{formatDate(selectedOrder.created_at)}</Text>
            </View>
            
            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Total Amount:</Text>
              <Text style={styles.detailValue}>₱{typeof selectedOrder.total_amount === 'number' ? selectedOrder.total_amount.toFixed(2) : typeof selectedOrder.total_amount === 'string' ? parseFloat(selectedOrder.total_amount).toFixed(2) : '0.00'}</Text>
            </View>
            
            <View style={styles.itemsSection}>
              <Text style={styles.itemsTitle}>Order Items:</Text>
              {selectedOrder.orderItems && selectedOrder.orderItems.length > 0 ? selectedOrder.orderItems.map((item, index) => (
                <View key={`item-${index}`} style={styles.orderItemDetail}>
                  <Text style={styles.itemName}>{item.product?.name || 'Unknown Product'}</Text>
                  <Text style={styles.itemQuantity}>Qty: {item.quantity}</Text>
                </View>
              )) : (
                <Text style={styles.emptyItemsText}>No items in this order</Text>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    );
  };

  const renderContent = () => {
    // Show loading while auth is being checked
    if (authLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#800000" />
          <Text style={styles.loadingText}>Checking authentication...</Text>
        </View>
      );
    }

    // Show login prompt if not authenticated
    if (!isAuthenticated) {
      return (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Please log in to view your orders</Text>
          <TouchableOpacity style={styles.shopButton} onPress={() => onNavigate?.('login')}>
            <Text style={styles.shopButtonText}>Log In</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Show loading while orders are being fetched
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#800000" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Orders</Text>
          <Text style={styles.orderCount}>{orders.length} orders</Text>
        </View>

        {orders.length === 0 ? (
          <View style={styles.emptyOrders}>
            <Text style={styles.emptyText}>No orders yet</Text>
            <TouchableOpacity style={styles.shopButton}>
              <Text style={styles.shopButtonText}>Start Shopping</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={orders}
            renderItem={renderOrderItem}
            keyExtractor={(item) => item.id.toString()}
            style={styles.ordersList}
            showsVerticalScrollIndicator={false}
          />
        )}
        
        {renderOrderDetails()}
        {trackingData && renderTrackingModal()}
        
        {/* Map Tracking Modal */}
        <Modal
          visible={showMapTracking}
          animationType="slide"
          presentationStyle="fullScreen"
        >
          {selectedOrderForMap && (
            <OrderMapTrackingScreen
              orderId={selectedOrderForMap}
              onBack={() => {
                setShowMapTracking(false);
                setSelectedOrderForMap(null);
              }}
            />
          )}
        </Modal>
      </View>
    );
  };

  return renderContent();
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
  orderCount: {
    fontSize: 16,
    color: '#666',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#7f8c8d',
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
  shopButton: {
    backgroundColor: '#800000',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  shopButtonText: {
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  orderDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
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
  itemCount: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#800000',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3498db',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  trackButtonIcon: {
    fontSize: 14,
  },
  trackButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  viewButton: {
    backgroundColor: '#800000',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  viewButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  trackingModalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '95%',
    maxHeight: '90%',
    alignSelf: 'center',
    marginTop: 40,
  },
  trackingBody: {
    padding: 20,
  },
  trackingOverview: {
    marginBottom: 24,
  },
  trackingInfo: {
    marginTop: 16,
    gap: 12,
  },
  trackingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackingLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  trackingValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  timelineSection: {
    marginTop: 8,
  },
  timelineTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  timelineTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  mapViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#27ae60',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  mapViewIcon: {
    fontSize: 14,
  },
  mapViewText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  timelineMarker: {
    alignItems: 'center',
    marginRight: 16,
    width: 32,
  },
  timelineIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#e0e0e0',
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 8,
  },
  timelineStatus: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  timelineLocation: {
    fontSize: 14,
    color: '#3498db',
    fontWeight: '600',
    marginBottom: 4,
  },
  timelineDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
    lineHeight: 20,
  },
  timelineDate: {
    fontSize: 12,
    color: '#999',
  },
  emptyTimelineText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 10,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    fontSize: 20,
    color: '#666',
  },
  modalBody: {
    padding: 20,
  },
  detailSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  itemsSection: {
    marginTop: 20,
  },
  itemsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  orderItemDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 5,
    marginBottom: 5,
  },
  itemName: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  itemQuantity: {
    fontSize: 14,
    color: '#666',
  },
  emptyItemsText: {
    fontSize: 16,
    color: '#6c757d',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  // Missing styles for order items
  orderInfoSection: {
    flex: 1,
  },
  orderNumberContainer: {
    flexDirection: 'column',
  },
  orderContent: {
    marginTop: 10,
  },
  orderSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  itemInfo: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  itemCountLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  priceInfo: {
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  totalLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  // Missing styles for search and filter
  searchFilterContainer: {
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 15,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: '#333',
  },
  searchIcon: {
    fontSize: 16,
    color: '#666',
    marginLeft: 8,
  },
  filterContainer: {
    flexDirection: 'row',
  },
  filterContent: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  filterChipActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  filterText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  filterTextActive: {
    color: 'white',
  },
});

export default OrderScreen;
