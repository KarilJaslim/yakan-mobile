import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, FlatList, Alert, ActivityIndicator, Modal, RefreshControl, TextInput, Animated, Dimensions } from 'react-native';
import { ordersApi, trackingApi, customOrdersApi } from '../services/apiEndpoints';
import api from '../services/api';
import OrderMapTrackingScreen from './OrderMapTrackingScreen';
import { useAuth } from '../contexts/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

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

interface CustomOrder {
  id: number;
  status: string;
  final_price?: number;
  created_at: string;
  product_type?: string;
  specifications?: string;
  quantity: number;
  phone: string;
  email: string;
  delivery_address: string;
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  payment_method?: string;
}

interface OrderScreenProps {
  onNavigate?: (screen: string) => void;
}

const { width } = Dimensions.get('window');

export default function OrderScreen({ onNavigate }: OrderScreenProps) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [filteredCustomOrders, setFilteredCustomOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedCustomOrder, setSelectedCustomOrder] = useState<CustomOrder | null>(null);
  const [trackingData, setTrackingData] = useState<any>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [showMapTracking, setShowMapTracking] = useState(false);
  const [selectedOrderForMap, setSelectedOrderForMap] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<'all' | 'regular' | 'custom'>('all');
  const [modalAnimation] = useState(new Animated.Value(0));
  const flatListRef = useRef<FlatList>(null);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadOrders();
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    filterOrders();
  }, [orders, customOrders, searchQuery, selectedFilter, activeTab]);

  useEffect(() => {
    if (!Array.isArray(orders)) setOrders([]);
    if (!Array.isArray(customOrders)) setCustomOrders([]);
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      
      // Load regular orders
      try {
        const ordersResponse = await ordersApi.getOrders();
        let regularOrders = [];
        if (ordersResponse.data) {
          if (ordersResponse.data.success && ordersResponse.data.data) {
            regularOrders = ordersResponse.data.data;
          } else if (Array.isArray(ordersResponse.data)) {
            regularOrders = ordersResponse.data;
          } else if (ordersResponse.data.data) {
            regularOrders = ordersResponse.data.data;
          }
        }
        setOrders(Array.isArray(regularOrders) ? regularOrders : []);
      } catch (regularError) {
        console.error('Regular orders API error:', regularError);
        setOrders([]);
      }
      
      // Load custom orders
      try {
        const customOrdersResponse = await customOrdersApi.getCustomOrders();
        let customOrdersList = [];
        if (customOrdersResponse.data) {
          if (customOrdersResponse.data.success && customOrdersResponse.data.data) {
            customOrdersList = customOrdersResponse.data.data;
          } else if (Array.isArray(customOrdersResponse.data)) {
            customOrdersList = customOrdersResponse.data;
          } else if (customOrdersResponse.data.data) {
            customOrdersList = customOrdersResponse.data.data;
          } else if (customOrdersResponse.data.custom_orders) {
            customOrdersList = customOrdersResponse.data.custom_orders;
          }
        }
        setCustomOrders(Array.isArray(customOrdersList) ? customOrdersList : []);
      } catch (customError: any) {
        console.error('Custom orders API error:', customError);
        setCustomOrders([]);
      }
      
    } catch (error: any) {
      console.error('General orders loading error:', error);
      Alert.alert('Error', 'Failed to load orders');
      setOrders([]);
      setCustomOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDebugCustomOrders = async () => {
    try {
      const response = await customOrdersApi.getCustomOrders();
      Alert.alert(
        'Debug Info',
        `Response: ${JSON.stringify(response.data, null, 2)}`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      Alert.alert(
        'Debug Error',
        `Error: ${error.message}`,
        [{ text: 'OK' }]
      );
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const filterOrders = () => {
    const safeOrders = Array.isArray(orders) ? orders : [];
    const safeCustomOrders = Array.isArray(customOrders) ? customOrders : [];
    
    let filteredRegular = safeOrders;
    if (selectedFilter !== 'all') {
      filteredRegular = filteredRegular.filter(order => order.status === selectedFilter);
    }
    if (searchQuery.trim()) {
      filteredRegular = filteredRegular.filter(order => 
        order.id.toString().includes(searchQuery.toLowerCase()) ||
        order.status.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    let filteredCustom = safeCustomOrders;
    if (selectedFilter !== 'all') {
      filteredCustom = filteredCustom.filter(order => 
        order.status === selectedFilter || 
        (!order.status && selectedFilter === 'pending')
      );
    }
    if (searchQuery.trim()) {
      filteredCustom = filteredCustom.filter(order => 
        order.id.toString().includes(searchQuery.toLowerCase()) ||
        (order.status && order.status.toLowerCase().includes(searchQuery.toLowerCase())) ||
        order.product_type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.specifications?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredOrders(filteredRegular);
    setFilteredCustomOrders(filteredCustom);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return '#FF6B35';
      case 'processing':
        return '#3498db';
      case 'shipped':
        return '#9B59B6';
      case 'delivered':
        return '#27AE60';
      case 'cancelled':
        return '#E74C3C';
      default:
        return '#95A5A6';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return 'clock-outline';
      case 'processing': return 'cog-outline';
      case 'shipped': return 'truck-fast-outline';
      case 'delivered': return 'check-circle-outline';
      case 'cancelled': return 'close-circle-outline';
      default: return 'information-outline';
    }
  };

  const getStatusText = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Invalid Date';
      }
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const viewOrderDetails = (order: Order) => {
    setSelectedOrder(order);
    setSelectedCustomOrder(null);
    Animated.timing(modalAnimation, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const viewCustomOrderDetails = (customOrder: CustomOrder) => {
    setSelectedCustomOrder(customOrder);
    setSelectedOrder(null);
    Animated.timing(modalAnimation, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const trackOrder = async (orderId: number) => {
    try {
      setTrackingLoading(true);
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
    Animated.timing(modalAnimation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setSelectedOrder(null);
      setSelectedCustomOrder(null);
    });
  };

  const trackOrderOnMap = (orderId: number) => {
    setSelectedOrderForMap(orderId);
    setShowMapTracking(true);
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity 
      style={styles.orderItem}
      onPress={() => viewOrderDetails(item)}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={['#FFFFFF', '#F8F9FA']}
        style={styles.orderItemGradient}
      >
        <View style={styles.orderHeader}>
          <View style={styles.orderNumberSection}>
            <Icon name="tag-outline" size={16} color="#7F8C8D" />
            <Text style={styles.orderNumber}>#{item.id}</Text>
          </View>
          <View style={[
            styles.statusBadge,
            { backgroundColor: `${getStatusColor(item.status)}15` }
          ]}>
            <Icon 
              name={getStatusIcon(item.status)} 
              size={14} 
              color={getStatusColor(item.status)} 
              style={styles.statusIcon}
            />
            <Text style={[
              styles.statusText,
              { color: getStatusColor(item.status) }
            ]}>
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>
        
        <View style={styles.orderContent}>
          <View style={styles.orderInfo}>
            <View style={styles.orderMeta}>
              <View style={styles.orderDateSection}>
                <Icon name="calendar" size={14} color="#95A5A6" />
                <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
              </View>
              <View style={styles.orderItemsSection}>
                <Icon name="package-variant" size={14} color="#95A5A6" />
                <Text style={styles.itemCount}>
                  {Array.isArray(item.orderItems) ? item.orderItems.reduce((sum, item) => sum + item.quantity, 0) : 0} items
                </Text>
              </View>
            </View>
            
            <View style={styles.orderTotalSection}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalAmount}>
                ₱{typeof item.total_amount === 'number' ? item.total_amount.toFixed(2) : '0.00'}
              </Text>
            </View>
          </View>
          
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.iconButton}
              onPress={(e) => {
                e.stopPropagation();
                trackOrder(item.id);
              }}
              activeOpacity={0.7}
            >
              <Icon name="map-marker-path" size={20} color="#3498db" />
              <Text style={styles.iconButtonText}>Track</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.iconButton, styles.viewButton]}
              onPress={(e) => {
                e.stopPropagation();
                viewOrderDetails(item);
              }}
              activeOpacity={0.7}
            >
              <Icon name="eye-outline" size={20} color="#FFFFFF" />
              <Text style={[styles.iconButtonText, styles.viewButtonText]}>View</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderCustomOrderItem = ({ item }: { item: CustomOrder }) => (
    <TouchableOpacity 
      style={[styles.orderItem, styles.customOrderItem]}
      onPress={() => viewCustomOrderDetails(item)}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={['#FFFFFF', '#F0F7FF']}
        style={styles.orderItemGradient}
      >
        <View style={styles.orderHeader}>
          <View style={styles.orderNumberSection}>
            <Icon name="brush" size={16} color="#800000" />
            <Text style={[styles.orderNumber, styles.customOrderNumber]}>CO#{item.id}</Text>
            <View style={styles.customBadge}>
              <Text style={styles.customBadgeText}>Custom</Text>
            </View>
          </View>
          <View style={[
            styles.statusBadge,
            { backgroundColor: `${getStatusColor(item.status || 'pending')}15` }
          ]}>
            <Icon 
              name={getStatusIcon(item.status || 'pending')} 
              size={14} 
              color={getStatusColor(item.status || 'pending')} 
              style={styles.statusIcon}
            />
            <Text style={[
              styles.statusText,
              { color: getStatusColor(item.status || 'pending') }
            ]}>
              {getStatusText(item.status || 'pending')}
            </Text>
          </View>
        </View>
        
        <View style={styles.orderContent}>
          <View style={styles.customOrderInfo}>
            <Text style={styles.productType}>{item.product_type || 'Custom Product'}</Text>
            {item.specifications && (
              <Text style={styles.specifications} numberOfLines={2}>
                {item.specifications}
              </Text>
            )}
            
            <View style={styles.customDetails}>
              <View style={styles.colorInfo}>
                {[item.primary_color, item.secondary_color, item.accent_color]
                  .filter(Boolean)
                  .map((color, index) => (
                    <View key={index} style={styles.colorChip}>
                      <View style={[styles.colorDot, { backgroundColor: color }]} />
                    </View>
                  ))}
              </View>
              <View style={styles.quantityBadge}>
                <Icon name="numeric" size={12} color="#800000" />
                <Text style={styles.quantityText}>x{item.quantity}</Text>
              </View>
            </View>
          </View>
          
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={[styles.iconButton, styles.viewButton]}
              onPress={(e) => {
                e.stopPropagation();
                viewCustomOrderDetails(item);
              }}
              activeOpacity={0.7}
            >
              <Icon name="information-outline" size={20} color="#FFFFFF" />
              <Text style={[styles.iconButtonText, styles.viewButtonText]}>Details</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderTrackingModal = () => {
    if (!trackingData) return null;

    return (
      <Modal
        transparent={true}
        animationType="fade"
        visible={!!trackingData}
      >
        <View style={styles.modalOverlay}>
          <Animated.View 
            style={[
              styles.trackingModalContent,
              {
                transform: [{
                  translateY: modalAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [100, 0]
                  })
                }]
              }
            ]}
          >
            <LinearGradient
              colors={['#800000', '#600000']}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Order Tracking</Text>
              <TouchableOpacity 
                onPress={() => setTrackingData(null)}
                style={styles.closeButtonCircle}
              >
                <Icon name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>
            
            <ScrollView style={styles.trackingBody}>
              <View style={styles.trackingOverview}>
                <View style={styles.trackingStatusCard}>
                  <View style={[
                    styles.statusBadgeLarge,
                    { backgroundColor: getStatusColor(trackingData.status) }
                  ]}>
                    <Icon 
                      name={getStatusIcon(trackingData.status)} 
                      size={24} 
                      color="white" 
                    />
                    <Text style={styles.statusTextLarge}>
                      {trackingData.status}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.trackingInfoCard}>
                  <InfoRow icon="tag" label="Tracking Number" value={trackingData.tracking_number} />
                  <InfoRow icon="calendar" label="Order Date" value={formatDate(trackingData.created_at)} />
                  {trackingData.estimated_delivery && (
                    <InfoRow icon="truck-delivery" label="Est. Delivery" value={formatDate(trackingData.estimated_delivery)} />
                  )}
                  {trackingData.current_location && (
                    <InfoRow icon="map-marker" label="Current Location" value={trackingData.current_location} />
                  )}
                </View>
              </View>

              <View style={styles.timelineSection}>
                <View style={styles.sectionHeader}>
                  <Icon name="timeline-clock-outline" size={24} color="#333" />
                  <Text style={styles.sectionTitle}>Tracking Timeline</Text>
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
                    <Icon name="google-maps" size={20} color="white" />
                    <Text style={styles.mapViewText}>View Map</Text>
                  </TouchableOpacity>
                </View>
                
                {trackingData.timeline && trackingData.timeline.length > 0 ? (
                  trackingData.timeline.map((event: any, index: number) => (
                    <TimelineEvent 
                      key={index}
                      event={event}
                      isLast={index === trackingData.timeline.length - 1}
                    />
                  ))
                ) : (
                  <View style={styles.emptyTimeline}>
                    <Icon name="clock-outline" size={48} color="#BDC3C7" />
                    <Text style={styles.emptyTimelineText}>No tracking events available yet</Text>
                  </View>
                )}
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    );
  };

  const InfoRow = ({ icon, label, value }: { icon: string, label: string, value: string }) => (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Icon name={icon} size={18} color="#800000" />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );

  const TimelineEvent = ({ event, isLast }: { event: any, isLast: boolean }) => (
    <View style={styles.timelineItem}>
      <View style={styles.timelineMarker}>
        <View style={[
          styles.timelineIconContainer,
          { backgroundColor: getStatusColor(event.status) }
        ]}>
          <Icon name={getStatusIcon(event.status)} size={16} color="white" />
        </View>
        {!isLast && <View style={styles.timelineLine} />}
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
  );

  const renderSearchAndFilter = () => (
    <View style={styles.searchFilterContainer}>
      <View style={styles.searchContainer}>
        <Icon name="magnify" size={20} color="#95A5A6" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by order ID or status..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#95A5A6"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Icon name="close-circle" size={20} color="#95A5A6" />
          </TouchableOpacity>
        )}
      </View>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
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
            <Icon 
              name={getStatusIcon(filter === 'all' ? 'filter' : filter)} 
              size={14} 
              color={selectedFilter === filter ? 'white' : '#666'} 
            />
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

  const renderTabs = () => (
    <View style={styles.tabContainer}>
      {[
        { key: 'all', label: 'All Orders', count: orders.length + customOrders.length },
        { key: 'regular', label: 'Regular', count: orders.length },
        { key: 'custom', label: 'Custom', count: customOrders.length }
      ].map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={[
            styles.tab,
            activeTab === tab.key && styles.activeTab
          ]}
          onPress={() => setActiveTab(tab.key as any)}
          activeOpacity={0.7}
        >
          <Text style={[
            styles.tabText,
            activeTab === tab.key && styles.activeTabText
          ]}>
            {tab.label}
          </Text>
          <View style={[
            styles.tabCountBadge,
            activeTab === tab.key && styles.tabCountBadgeActive
          ]}>
            <Text style={[
              styles.tabCountText,
              activeTab === tab.key && styles.tabCountTextActive
            ]}>
              {tab.count}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderOrderDetails = () => {
    if (!selectedOrder && !selectedCustomOrder) return null;

    const isCustom = !!selectedCustomOrder;
    const order: Order | CustomOrder = selectedOrder || selectedCustomOrder!;

    return (
      <Modal
        transparent={true}
        animationType="fade"
        visible={!!selectedOrder || !!selectedCustomOrder}
      >
        <View style={styles.modalOverlay}>
          <Animated.View 
            style={[
              styles.orderModalContent,
              {
                transform: [{
                  translateY: modalAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [100, 0]
                  })
                }]
              }
            ]}
          >
            <LinearGradient
              colors={isCustom ? ['#800000', '#600000'] : ['#2C3E50', '#1A252F']}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>
                {isCustom ? 'Custom Order Details' : 'Order Details'}
              </Text>
              <TouchableOpacity 
                onPress={closeModal}
                style={styles.closeButtonCircle}
              >
                <Icon name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>
            
            <ScrollView style={styles.modalBody}>
              <View style={styles.detailCard}>
                <DetailSection icon="tag" label="Order Number" value={isCustom ? `CO#${order.id}` : `#${order.id}`} />
                <DetailSection icon="calendar" label="Date" value={formatDate(order.created_at)} />
                <View style={styles.statusSection}>
                  <Icon name="circle" size={16} color={getStatusColor(order.status)} />
                  <Text style={styles.statusLabel}>Status:</Text>
                  <View style={[
                    styles.statusBadgeLarge,
                    { backgroundColor: getStatusColor(order.status) }
                  ]}>
                    <Text style={styles.statusTextLarge}>{getStatusText(order.status)}</Text>
                  </View>
                </View>
                
                {isCustom ? (
                  <>
                    <DetailSection icon="package-variant" label="Product Type" value={(order as CustomOrder).product_type || 'Custom Product'} />
                    <DetailSection icon="format-list-bulleted" label="Quantity" value={String((order as CustomOrder).quantity)} />
                    <DetailSection icon="currency-php" label="Price" value={
                      (order as CustomOrder).final_price != null
                        ? `₱${Number((order as CustomOrder).final_price).toFixed(2)}`
                        : 'Quote Pending'
                    } />
                    
                    {(order as CustomOrder).specifications && (
                      <View style={styles.specsSection}>
                        <Icon name="file-document-outline" size={20} color="#800000" />
                        <View style={styles.specsContent}>
                          <Text style={styles.specsLabel}>Specifications</Text>
                          <Text style={styles.specsValue}>{(order as CustomOrder).specifications}</Text>
                        </View>
                      </View>
                    )}
                    
                    <View style={styles.colorsSection}>
                      <Icon name="palette" size={20} color="#800000" />
                      <Text style={styles.colorsLabel}>Colors</Text>
                      <View style={styles.colorChips}>
                        {[(order as CustomOrder).primary_color, (order as CustomOrder).secondary_color, (order as CustomOrder).accent_color]
                          .filter(Boolean)
                          .map((color, index) => (
                            <View key={index} style={styles.colorChipLarge}>
                              <View style={[styles.colorDotLarge, { backgroundColor: color }]} />
                              <Text style={styles.colorText}>Color {index + 1}</Text>
                            </View>
                          ))}
                      </View>
                    </View>
                  </>
                ) : (
                  <>
                    <DetailSection icon="currency-php" label="Total Amount" value={`₱${(order as Order).total_amount.toFixed(2)}`} />
                    
                    <View style={styles.itemsSection}>
                      <View style={styles.itemsHeader}>
                        <Icon name="package-variant-closed" size={20} color="#2C3E50" />
                        <Text style={styles.itemsTitle}>Order Items</Text>
                      </View>
                      {Array.isArray((order as Order).orderItems) && (order as Order).orderItems.length > 0 ? (
                        (order as Order).orderItems.map((item: any, index: number) => (
                          <View key={`item-${index}`} style={styles.orderItemRow}>
                            <Text style={styles.itemName}>{item.product?.name || 'Unknown Product'}</Text>
                            <View style={styles.quantityBadge}>
                              <Text style={styles.quantityText}>x{item.quantity}</Text>
                            </View>
                          </View>
                        ))
                      ) : (
                        <Text style={styles.emptyItemsText}>No items in this order</Text>
                      )}
                    </View>
                  </>
                )}
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    );
  };

  const DetailSection = ({ icon, label, value }: { icon: string, label: string, value: string }) => (
    <View style={styles.detailRow}>
      <Icon name={icon} size={18} color="#800000" style={styles.detailIcon} />
      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );

  const renderContent = () => {
    if (authLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#800000" />
          <Text style={styles.loadingText}>Loading your orders...</Text>
        </View>
      );
    }

    if (!isAuthenticated) {
      return (
        <View style={styles.authContainer}>
          <Icon name="lock" size={80} color="#BDC3C7" />
          <Text style={styles.authTitle}>Login Required</Text>
          <Text style={styles.authMessage}>Please log in to view your orders</Text>
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => onNavigate?.('login')}
            activeOpacity={0.8}
          >
            <Icon name="login" size={20} color="white" />
            <Text style={styles.loginButtonText}>Log In</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#800000" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      );
    }

    const hasOrders = orders.length > 0 || customOrders.length > 0;
    const hasFilteredOrders = filteredOrders.length > 0 || filteredCustomOrders.length > 0;

    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#800000', '#600000']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>My Orders</Text>
              <Text style={styles.headerSubtitle}>Track and manage your purchases</Text>
            </View>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={loadOrders}
              activeOpacity={0.7}
            >
              <Icon name="refresh" size={24} color="white" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{orders.length}</Text>
              <Text style={styles.statLabel}>Regular</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{customOrders.length}</Text>
              <Text style={styles.statLabel}>Custom</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{orders.length + customOrders.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
          </View>
        </LinearGradient>

        {renderTabs()}
        {renderSearchAndFilter()}

        {!hasOrders ? (
          <View style={styles.emptyState}>
            <Icon name="package-variant-closed" size={80} color="#BDC3C7" />
            <Text style={styles.emptyTitle}>No Orders Yet</Text>
            <Text style={styles.emptyMessage}>Start shopping to see your orders here</Text>
            <TouchableOpacity style={styles.shopButton}>
              <Icon name="shopping" size={20} color="white" />
              <Text style={styles.shopButtonText}>Start Shopping</Text>
            </TouchableOpacity>
          </View>
        ) : !hasFilteredOrders ? (
          <View style={styles.emptyState}>
            <Icon name="filter-off" size={80} color="#BDC3C7" />
            <Text style={styles.emptyTitle}>No Orders Found</Text>
            <Text style={styles.emptyMessage}>Try changing your filters or search</Text>
            <TouchableOpacity 
              style={styles.clearButton}
              onPress={() => {
                setSearchQuery('');
                setSelectedFilter('all');
              }}
            >
              <Icon name="filter-remove" size={20} color="#800000" />
              <Text style={styles.clearButtonText}>Clear Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={activeTab === 'all' ? [...filteredOrders, ...filteredCustomOrders] : activeTab === 'regular' ? filteredOrders : filteredCustomOrders}
            renderItem={({ item, index }) => {
              if ('orderItems' in item) {
                return renderOrderItem({ item });
              } else {
                return renderCustomOrderItem({ item });
              }
            }}
            keyExtractor={(item, index) => `${'orderItems' in item ? 'regular' : 'custom'}-${item.id}-${index}`}
            style={styles.ordersList}
            contentContainerStyle={styles.ordersListContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#800000']}
                tintColor="#800000"
              />
            }
            ListHeaderComponent={() => (
              <Text style={styles.resultsText}>
                Showing {hasFilteredOrders ? (
                  activeTab === 'all' ? filteredOrders.length + filteredCustomOrders.length :
                  activeTab === 'regular' ? filteredOrders.length : filteredCustomOrders.length
                ) : 0} orders
              </Text>
            )}
          />
        )}
        
        {renderOrderDetails()}
        {renderTrackingModal()}
        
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
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    padding: 24,
    paddingTop: 48,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: -16,
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#800000',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: 'white',
  },
  tabCountBadge: {
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 6,
  },
  tabCountBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  tabCountText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#666',
  },
  tabCountTextActive: {
    color: 'white',
  },
  searchFilterContainer: {
    padding: 16,
    backgroundColor: 'white',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EDEDED',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#333',
  },
  filterContainer: {
    flexDirection: 'row',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#EDEDED',
  },
  filterChipActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
    marginLeft: 6,
  },
  filterTextActive: {
    color: 'white',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#7F8C8D',
  },
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  authTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginTop: 24,
    marginBottom: 8,
  },
  authMessage: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
    marginBottom: 32,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#800000',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginTop: 24,
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
    marginBottom: 32,
  },
  shopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#800000',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  shopButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#800000',
    gap: 8,
  },
  clearButtonText: {
    color: '#800000',
    fontSize: 14,
    fontWeight: '600',
  },
  ordersList: {
    flex: 1,
  },
  ordersListContent: {
    padding: 16,
  },
  resultsText: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 16,
    textAlign: 'center',
  },
  orderItem: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  orderItemGradient: {
    padding: 16,
  },
  customOrderItem: {
    borderLeftWidth: 4,
    borderLeftColor: '#800000',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderNumberSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  customOrderNumber: {
    color: '#800000',
  },
  customBadge: {
    backgroundColor: '#800000',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  customBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  statusIcon: {
    marginRight: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderContent: {
    flex: 1,
  },
  orderInfo: {
    marginBottom: 16,
  },
  orderMeta: {
    gap: 8,
    marginBottom: 12,
  },
  orderDateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderItemsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderDate: {
    fontSize: 13,
    color: '#7F8C8D',
  },
  itemCount: {
    fontSize: 13,
    color: '#7F8C8D',
  },
  orderTotalSection: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 12,
    alignItems: 'flex-end',
  },
  totalLabel: {
    fontSize: 12,
    color: '#7F8C8D',
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#800000',
  },
  customOrderInfo: {
    marginBottom: 16,
  },
  productType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
  },
  specifications: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 12,
    lineHeight: 20,
  },
  customDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  colorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
  },
  colorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  quantityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  quantityText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#800000',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  iconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    gap: 6,
  },
  iconButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  viewButton: {
    backgroundColor: '#800000',
  },
  viewButtonText: {
    color: 'white',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  orderModalContent: {
    backgroundColor: 'white',
    borderRadius: 24,
    width: '100%',
    maxHeight: '85%',
    overflow: 'hidden',
  },
  trackingModalContent: {
    backgroundColor: 'white',
    borderRadius: 24,
    width: '100%',
    maxHeight: '85%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  closeButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: {
    padding: 24,
  },
  detailCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  detailIcon: {
    marginRight: 12,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
  },
  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  statusLabel: {
    fontSize: 14,
    color: '#7F8C8D',
    marginRight: 8,
  },
  statusBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  statusTextLarge: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  specsSection: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  specsContent: {
    flex: 1,
  },
  specsLabel: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 4,
  },
  specsValue: {
    fontSize: 14,
    color: '#2C3E50',
    lineHeight: 20,
  },
  colorsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  colorsLabel: {
    fontSize: 14,
    color: '#7F8C8D',
  },
  colorChips: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  colorChipLarge: {
    alignItems: 'center',
  },
  colorDotLarge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: 4,
  },
  colorText: {
    fontSize: 10,
    color: '#7F8C8D',
  },
  itemsSection: {
    marginTop: 20,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  itemsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
  },
  orderItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  itemName: {
    fontSize: 14,
    color: '#2C3E50',
    flex: 1,
  },
  emptyItemsText: {
    fontSize: 14,
    color: '#BDC3C7',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 24,
  },
  trackingBody: {
    padding: 24,
  },
  trackingOverview: {
    marginBottom: 24,
  },
  trackingStatusCard: {
    alignItems: 'center',
    marginBottom: 20,
  },
  trackingInfoCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(128, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#7F8C8D',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
  },
  timelineSection: {
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  mapViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#800000',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  mapViewText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  timelineMarker: {
    alignItems: 'center',
    marginRight: 16,
    width: 32,
  },
  timelineIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E0E0E0',
    marginTop: 8,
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
  emptyTimeline: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTimelineText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 16,
  },
});