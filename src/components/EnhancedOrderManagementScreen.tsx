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
  FlatList
} from 'react-native';
import { orderApi, Order, CustomOrder } from '../services/apiTypes';

interface OrderFilter {
  status: string;
  dateRange: 'all' | 'week' | 'month' | 'year';
  type: 'all' | 'regular' | 'custom';
  priceRange: {
    min: number;
    max: number;
  };
  searchTerm: string;
}

interface OrderStats {
  totalOrders: number;
  totalSpent: number;
  pendingOrders: number;
  completedOrders: number;
  averageOrderValue: number;
}

interface EnhancedOrderManagementScreenProps {
  onBack: () => void;
  onOrderSelect: (orderId: number, isCustom: boolean) => void;
}

const { width: screenWidth } = Dimensions.get('window');

const EnhancedOrderManagementScreen: React.FC<EnhancedOrderManagementScreenProps> = ({
  onBack,
  onOrderSelect
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [stats, setStats] = useState<OrderStats | null>(null);
  
  const [filters, setFilters] = useState<OrderFilter>({
    status: 'all',
    dateRange: 'all',
    type: 'all',
    priceRange: { min: 0, max: 10000 },
    searchTerm: ''
  });

  const [tempFilters, setTempFilters] = useState<OrderFilter>(filters);

  useEffect(() => {
    loadOrders();
    loadStats();
  }, []);

  useEffect(() => {
    loadOrders();
  }, [filters]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      
      // In a real app, you would fetch this from your API
      const mockOrders = await generateMockOrders();
      const mockCustomOrders = await generateMockCustomOrders();
      
      setOrders(mockOrders);
      setCustomOrders(mockCustomOrders);
    } catch (error: any) {
      console.error('Failed to load orders:', error);
      Alert.alert('Error', 'Failed to load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadStats = async () => {
    try {
      // Mock stats calculation
      const mockStats: OrderStats = {
        totalOrders: 24,
        totalSpent: 15420.50,
        pendingOrders: 3,
        completedOrders: 18,
        averageOrderValue: 642.52
      };
      setStats(mockStats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const generateMockOrders = async (): Promise<Order[]> => {
    // Mock orders data
    const statuses = ['pending', 'processing', 'completed', 'cancelled'];
    const mockOrders: Order[] = [];
    
    for (let i = 1; i <= 15; i++) {
      mockOrders.push({
        id: i,
        user_id: 1,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        total_amount: Math.floor(Math.random() * 2000) + 100,
        created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString(),
        orderItems: []
      });
    }
    
    return mockOrders;
  };

  const generateMockCustomOrders = async (): Promise<CustomOrder[]> => {
    // Mock custom orders data
    const statuses: CustomOrder['status'][] = ['pending', 'price_quoted', 'approved', 'processing', 'completed', 'cancelled'];
    const paymentStatuses: CustomOrder['payment_status'][] = ['pending', 'paid', 'failed', 'refunded'];
    const mockCustomOrders: CustomOrder[] = [];
    
    for (let i = 1; i <= 10; i++) {
      mockCustomOrders.push({
        id: 100 + i,
        user_id: 1,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        payment_status: paymentStatuses[Math.floor(Math.random() * paymentStatuses.length)],
        quantity: Math.floor(Math.random() * 5) + 1,
        specifications: `Custom order specifications ${i}`,
        final_price: Math.floor(Math.random() * 3000) + 500,
        estimated_price: Math.floor(Math.random() * 3000) + 500,
        created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString(),
        phone: '09123456789',
        email: 'customer@example.com',
        delivery_address: 'Sample Address'
      });
    }
    
    return mockCustomOrders;
  };

  const applyFilters = () => {
    setFilters(tempFilters);
    setShowFilters(false);
  };

  const resetFilters = () => {
    const defaultFilters: OrderFilter = {
      status: 'all',
      dateRange: 'all',
      type: 'all',
      priceRange: { min: 0, max: 10000 },
      searchTerm: ''
    };
    setTempFilters(defaultFilters);
    setFilters(defaultFilters);
  };

  const clearAllFilters = () => {
    setFilters({
      status: 'all',
      dateRange: 'all',
      type: 'all',
      priceRange: { min: 0, max: 10000 },
      searchTerm: ''
    });
    setTempFilters({
      status: 'all',
      dateRange: 'all',
      type: 'all',
      priceRange: { min: 0, max: 10000 },
      searchTerm: ''
    });
  };

  const filterOrders = () => {
    let filteredRegularOrders = [...orders];
    let filteredCustomOrders = [...customOrders];

    // Filter by search term
    if (filters.searchTerm.trim()) {
      const searchLower = filters.searchTerm.toLowerCase();
      filteredRegularOrders = filteredRegularOrders.filter(order =>
        order.id.toString().includes(searchLower) ||
        order.status.toLowerCase().includes(searchLower)
      );
      filteredCustomOrders = filteredCustomOrders.filter(order =>
        order.id.toString().includes(searchLower) ||
        order.status.toLowerCase().includes(searchLower) ||
        (order.specifications && order.specifications.toLowerCase().includes(searchLower))
      );
    }

    // Filter by status
    if (filters.status !== 'all') {
      filteredRegularOrders = filteredRegularOrders.filter(order => order.status === filters.status);
      filteredCustomOrders = filteredCustomOrders.filter(order => order.status === filters.status);
    }

    // Filter by type
    if (filters.type === 'regular') {
      filteredCustomOrders = [];
    } else if (filters.type === 'custom') {
      filteredRegularOrders = [];
    }

    // Filter by price range
    filteredRegularOrders = filteredRegularOrders.filter(order =>
      order.total_amount >= filters.priceRange.min && order.total_amount <= filters.priceRange.max
    );
    filteredCustomOrders = filteredCustomOrders.filter(order =>
      (order.final_price || order.estimated_price || 0) >= filters.priceRange.min &&
      (order.final_price || order.estimated_price || 0) <= filters.priceRange.max
    );

    // Filter by date range
    const now = new Date();
    let cutoffDate = new Date(0);
    
    if (filters.dateRange === 'week') {
      cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (filters.dateRange === 'month') {
      cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (filters.dateRange === 'year') {
      cutoffDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    }

    if (filters.dateRange !== 'all') {
      filteredRegularOrders = filteredRegularOrders.filter(order =>
        new Date(order.created_at) >= cutoffDate
      );
      filteredCustomOrders = filteredCustomOrders.filter(order =>
        new Date(order.created_at) >= cutoffDate
      );
    }

    return { filteredRegularOrders, filteredCustomOrders };
  };

  const { filteredRegularOrders, filteredCustomOrders } = filterOrders();
  const allFilteredOrders = [...filteredRegularOrders, ...filteredCustomOrders];

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return '#f39c12';
      case 'processing':
        return '#3498db';
      case 'completed':
        return '#2ecc71';
      case 'cancelled':
        return '#e74c3c';
      case 'price_quoted':
        return '#9b59b6';
      case 'approved':
        return '#16a085';
      default:
        return '#95a5a6';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return '⏳';
      case 'processing':
        return '🔄';
      case 'completed':
        return '✅';
      case 'cancelled':
        return '❌';
      case 'price_quoted':
        return '💰';
      case 'approved':
        return '👍';
      default:
        return '📋';
    }
  };

  const renderStats = () => {
    if (!stats) return null;

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.totalOrders}</Text>
          <Text style={styles.statLabel}>Total Orders</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statValue}>₱{stats.totalSpent.toFixed(0)}</Text>
          <Text style={styles.statLabel}>Total Spent</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.pendingOrders}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statValue}>₱{stats.averageOrderValue.toFixed(0)}</Text>
          <Text style={styles.statLabel}>Avg Order</Text>
        </View>
      </View>
    );
  };

  const renderOrderItem = ({ item, isCustom }: { item: Order | CustomOrder; isCustom: boolean }) => (
    <TouchableOpacity
      style={styles.orderItem}
      onPress={() => onOrderSelect(item.id, isCustom)}
    >
      <View style={styles.orderHeader}>
        <View style={styles.orderInfo}>
          <Text style={styles.orderNumber}>
            {isCustom ? 'Custom' : 'Regular'} Order #{item.id}
          </Text>
          <Text style={styles.orderDate}>
            {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>
        
        <View style={styles.orderStatus}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusIcon(item.status)} {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>

      <View style={styles.orderDetails}>
        <View style={styles.orderPrice}>
          <Text style={styles.priceLabel}>Total Amount</Text>
          <Text style={styles.priceValue}>
            ₱{('total_amount' in item ? item.total_amount : (item.final_price || item.estimated_price || 0)).toFixed(2)}
          </Text>
        </View>

        {isCustom && 'quantity' in item && (
          <View style={styles.customOrderInfo}>
            <Text style={styles.quantityText}>Quantity: {item.quantity}</Text>
            <Text style={styles.paymentStatusText}>
              Payment: {item.payment_status.charAt(0).toUpperCase() + item.payment_status.slice(1)}
            </Text>
          </View>
        )}
      </View>

      {isCustom && 'specifications' in item && item.specifications && (
        <Text style={styles.specifications} numberOfLines={2}>
          {item.specifications}
        </Text>
      )}
    </TouchableOpacity>
  );

  const renderFiltersModal = () => (
    <Modal
      visible={showFilters}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowFilters(false)}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Filter Orders</Text>
          <TouchableOpacity onPress={resetFilters}>
            <Text style={styles.modalResetText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Search */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Search</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by order ID or status..."
              value={tempFilters.searchTerm}
              onChangeText={(text) => setTempFilters({ ...tempFilters, searchTerm: text })}
            />
          </View>

          {/* Status Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Status</Text>
            <View style={styles.statusGrid}>
              {[
                { key: 'all', label: 'All Status' },
                { key: 'pending', label: 'Pending' },
                { key: 'processing', label: 'Processing' },
                { key: 'completed', label: 'Completed' },
                { key: 'cancelled', label: 'Cancelled' },
                { key: 'price_quoted', label: 'Price Quoted' },
                { key: 'approved', label: 'Approved' }
              ].map((status) => (
                <TouchableOpacity
                  key={status.key}
                  style={[
                    styles.statusChip,
                    tempFilters.status === status.key && styles.statusChipActive
                  ]}
                  onPress={() => setTempFilters({ ...tempFilters, status: status.key })}
                >
                  <Text style={[
                    styles.statusChipText,
                    tempFilters.status === status.key && styles.statusChipTextActive
                  ]}>
                    {status.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Order Type Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Order Type</Text>
            <View style={styles.typeGrid}>
              {[
                { key: 'all', label: 'All Orders' },
                { key: 'regular', label: 'Regular Orders' },
                { key: 'custom', label: 'Custom Orders' }
              ].map((type) => (
                <TouchableOpacity
                  key={type.key}
                  style={[
                    styles.typeChip,
                    tempFilters.type === type.key && styles.typeChipActive
                  ]}
                  onPress={() => setTempFilters({ ...tempFilters, type: type.key as any })}
                >
                  <Text style={[
                    styles.typeChipText,
                    tempFilters.type === type.key && styles.typeChipTextActive
                  ]}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Date Range Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Date Range</Text>
            <View style={styles.dateGrid}>
              {[
                { key: 'all', label: 'All Time' },
                { key: 'week', label: 'Last Week' },
                { key: 'month', label: 'Last Month' },
                { key: 'year', label: 'Last Year' }
              ].map((dateRange) => (
                <TouchableOpacity
                  key={dateRange.key}
                  style={[
                    styles.dateChip,
                    tempFilters.dateRange === dateRange.key && styles.dateChipActive
                  ]}
                  onPress={() => setTempFilters({ ...tempFilters, dateRange: dateRange.key as any })}
                >
                  <Text style={[
                    styles.dateChipText,
                    tempFilters.dateRange === dateRange.key && styles.dateChipTextActive
                  ]}>
                    {dateRange.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Price Range Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Price Range</Text>
            <View style={styles.priceRangeContainer}>
              <View style={styles.priceInput}>
                <Text style={styles.priceInputLabel}>Min</Text>
                <TextInput
                  style={styles.priceInputField}
                  placeholder="0"
                  value={tempFilters.priceRange.min.toString()}
                  onChangeText={(text) => setTempFilters({
                    ...tempFilters,
                    priceRange: { ...tempFilters.priceRange, min: parseInt(text) || 0 }
                  })}
                  keyboardType="numeric"
                />
              </View>
              
              <Text style={styles.priceSeparator}>-</Text>
              
              <View style={styles.priceInput}>
                <Text style={styles.priceInputLabel}>Max</Text>
                <TextInput
                  style={styles.priceInputField}
                  placeholder="10000"
                  value={tempFilters.priceRange.max.toString()}
                  onChangeText={(text) => setTempFilters({
                    ...tempFilters,
                    priceRange: { ...tempFilters.priceRange, max: parseInt(text) || 10000 }
                  })}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.modalActions}>
          <TouchableOpacity style={styles.applyButton} onPress={applyFilters}>
            <Text style={styles.applyButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const hasActiveFilters = filters.status !== 'all' || 
                          filters.type !== 'all' || 
                          filters.dateRange !== 'all' || 
                          filters.searchTerm.trim() !== '' ||
                          filters.priceRange.min > 0 || 
                          filters.priceRange.max < 10000;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={styles.loadingText}>Loading orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <TouchableOpacity onPress={() => setShowFilters(true)}>
          <Text style={styles.filterButton}>🔍 Filters</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {renderStats()}

        {/* Active Filters Bar */}
        {hasActiveFilters && (
          <View style={styles.activeFiltersBar}>
            <Text style={styles.activeFiltersText}>Active filters applied</Text>
            <TouchableOpacity onPress={clearAllFilters}>
              <Text style={styles.clearFiltersText}>Clear all</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Orders List */}
        <View style={styles.ordersContainer}>
          {allFilteredOrders.length > 0 ? (
            allFilteredOrders.map((item, index) => {
              const isCustom = 'specifications' in item;
              return (
                <View key={`${isCustom ? 'custom' : 'regular'}-${item.id}`}>
                  {renderOrderItem({ item, isCustom })}
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📦</Text>
              <Text style={styles.emptyStateTitle}>No orders found</Text>
              <Text style={styles.emptyStateText}>
                {hasActiveFilters 
                  ? 'Try adjusting your filters to see more orders'
                  : 'You haven\'t placed any orders yet'
                }
              </Text>
              {hasActiveFilters && (
                <TouchableOpacity style={styles.clearFiltersButton} onPress={clearAllFilters}>
                  <Text style={styles.clearFiltersButtonText}>Clear Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {renderFiltersModal()}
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
    fontSize: 24,
    fontWeight: '600',
    color: '#2c3e50',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
  },
  filterButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e74c3c',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#e74c3c',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'center',
  },
  activeFiltersBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#e3f2fd',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  activeFiltersText: {
    fontSize: 14,
    color: '#1976d2',
    fontWeight: '600',
  },
  clearFiltersText: {
    fontSize: 14,
    color: '#e74c3c',
    fontWeight: '600',
  },
  ordersContainer: {
    flex: 1,
  },
  orderItem: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderInfo: {
    flex: 1,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 12,
    color: '#6c757d',
  },
  orderStatus: {
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderPrice: {
    alignItems: 'flex-start',
  },
  priceLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#e74c3c',
  },
  customOrderInfo: {
    alignItems: 'flex-end',
  },
  quantityText: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 2,
  },
  paymentStatusText: {
    fontSize: 12,
    color: '#6c757d',
  },
  specifications: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f3f4',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 20,
  },
  clearFiltersButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 12,
    paddingHorizontal: 24,
  },
  clearFiltersButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6c757d',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
  },
  modalResetText: {
    fontSize: 16,
    color: '#e74c3c',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  searchInput: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statusChipActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6c757d',
  },
  statusChipTextActive: {
    color: 'white',
  },
  typeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center',
  },
  typeChipActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  typeChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
  },
  typeChipTextActive: {
    color: 'white',
  },
  dateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  dateChipActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  dateChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6c757d',
  },
  dateChipTextActive: {
    color: 'white',
  },
  priceRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priceInput: {
    flex: 1,
  },
  priceInputLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  priceInputField: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  priceSeparator: {
    fontSize: 16,
    color: '#6c757d',
    fontWeight: '600',
  },
  modalActions: {
    padding: 20,
  },
  applyButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default EnhancedOrderManagementScreen;
