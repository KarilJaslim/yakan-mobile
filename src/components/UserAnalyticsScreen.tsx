import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Alert
} from 'react-native';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { orderApi, productApi, Product, Order } from '../services/apiTypes';

interface AnalyticsData {
  overview: {
    totalOrders: number;
    totalSpent: number;
    averageOrderValue: number;
    favoriteCategory: string;
    orderFrequency: string;
  };
  monthlySpending: {
    month: string;
    amount: number;
  }[];
  categoryBreakdown: {
    name: string;
    amount: number;
    percentage: number;
    color: string;
  }[];
  recentOrders: Order[];
  topProducts: {
    product: Product;
    purchaseCount: number;
    totalSpent: number;
  }[];
  orderStatusBreakdown: {
    status: string;
    count: number;
    color: string;
  }[];
}

interface UserAnalyticsScreenProps {
  onBack: () => void;
  userId: number;
}

const { width: screenWidth } = Dimensions.get('window');

const UserAnalyticsScreen: React.FC<UserAnalyticsScreenProps> = ({
  onBack,
  userId
}) => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'spending' | 'products' | 'orders'>('overview');

  useEffect(() => {
    loadAnalyticsData();
  }, [userId, selectedPeriod]);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // In a real app, you would fetch this from your analytics API
      const mockData = await generateMockAnalyticsData();
      setAnalyticsData(mockData);
    } catch (error: any) {
      console.error('Failed to load analytics data:', error);
      Alert.alert('Error', 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const generateMockAnalyticsData = async (): Promise<AnalyticsData> => {
    // Mock data generation - in production, this would come from your backend
    const categories = ['Clothing', 'Accessories', 'Home Decor', 'Crafts', 'Textiles'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    
    return {
      overview: {
        totalOrders: 24,
        totalSpent: 15420.50,
        averageOrderValue: 642.52,
        favoriteCategory: 'Clothing',
        orderFrequency: '2.3 per month'
      },
      monthlySpending: months.map(month => ({
        month,
        amount: Math.floor(Math.random() * 3000) + 1000
      })),
      categoryBreakdown: categories.map((category, index) => ({
        name: category,
        amount: Math.floor(Math.random() * 5000) + 1000,
        percentage: Math.floor(Math.random() * 30) + 10,
        color: ['#800000', '#3498db', '#2ecc71', '#f39c12', '#9b59b6'][index]
      })),
      recentOrders: [],
      topProducts: [],
      orderStatusBreakdown: [
        { status: 'Completed', count: 18, color: '#2ecc71' },
        { status: 'Processing', count: 4, color: '#3498db' },
        { status: 'Pending', count: 2, color: '#f39c12' }
      ]
    };
  };

  const renderOverviewTab = () => {
    if (!analyticsData) return null;

    return (
      <View style={styles.tabContent}>
        {/* Key Metrics */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{analyticsData.overview.totalOrders}</Text>
            <Text style={styles.metricLabel}>Total Orders</Text>
          </View>
          
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              ₱{analyticsData.overview.totalSpent.toFixed(0)}
            </Text>
            <Text style={styles.metricLabel}>Total Spent</Text>
          </View>
          
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              ₱{analyticsData.overview.averageOrderValue.toFixed(0)}
            </Text>
            <Text style={styles.metricLabel}>Avg Order Value</Text>
          </View>
          
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {analyticsData.overview.orderFrequency}
            </Text>
            <Text style={styles.metricLabel}>Order Frequency</Text>
          </View>
        </View>

        {/* Favorite Category */}
        <View style={styles.favoriteCategoryCard}>
          <Text style={styles.cardTitle}>Favorite Category</Text>
          <Text style={styles.favoriteCategory}>{analyticsData.overview.favoriteCategory}</Text>
          <Text style={styles.favoriteCategoryDescription}>
            You shop here most often
          </Text>
        </View>

        {/* Order Status Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order Status Breakdown</Text>
          <View style={styles.statusBreakdown}>
            {analyticsData.orderStatusBreakdown.map((status, index) => (
              <View key={status.status} style={styles.statusItem}>
                <View style={[styles.statusIndicator, { backgroundColor: status.color }]} />
                <Text style={styles.statusText}>{status.status}</Text>
                <Text style={styles.statusCount}>{status.count}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  };

  const renderSpendingTab = () => {
    if (!analyticsData) return null;

    const lineChartData = {
      labels: analyticsData.monthlySpending.map(item => item.month),
      datasets: [{
        data: analyticsData.monthlySpending.map(item => item.amount),
        color: (opacity = 1) => `rgba(231, 76, 60, ${opacity})`,
        strokeWidth: 2
      }]
    };

    const pieChartData = analyticsData.categoryBreakdown.map(item => ({
      name: item.name,
      population: item.amount,
      color: item.color,
      legendFontColor: '#333',
      legendFontSize: 12
    }));

    return (
      <View style={styles.tabContent}>
        {/* Monthly Spending Chart */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Monthly Spending</Text>
          <LineChart
            data={lineChartData}
            width={screenWidth - 60}
            height={220}
            chartConfig={{
              backgroundColor: '#ffffff',
              backgroundGradientFrom: '#ffffff',
              backgroundGradientTo: '#ffffff',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(231, 76, 60, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              style: {
                borderRadius: 16
              },
              propsForDots: {
                r: '6',
                strokeWidth: '2',
                stroke: '#800000'
              }
            }}
            bezier
            style={styles.chart}
          />
        </View>

        {/* Category Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Spending by Category</Text>
          <PieChart
            data={pieChartData}
            width={screenWidth - 60}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            }}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="15"
            center={[10, 10]}
            absolute
            style={styles.chart}
          />
          
          <View style={styles.categoryLegend}>
            {analyticsData.categoryBreakdown.map((category) => (
              <View key={category.name} style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: category.color }]} />
                <Text style={styles.legendText}>
                  {category.name} ({category.percentage}%)
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  };

  const renderProductsTab = () => {
    if (!analyticsData) return null;

    return (
      <View style={styles.tabContent}>
        <Text style={styles.cardTitle}>Your Favorite Products</Text>
        
        {analyticsData.topProducts.length > 0 ? (
          analyticsData.topProducts.map((item, index) => (
            <View key={item.product.id} style={styles.productItem}>
              <View style={styles.productRank}>
                <Text style={styles.rankNumber}>#{index + 1}</Text>
              </View>
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{item.product.name}</Text>
                <Text style={styles.productDetails}>
                  Purchased {item.purchaseCount} times • ₱{item.totalSpent.toFixed(0)} total
                </Text>
              </View>
              <View style={styles.productTotal}>
                <Text style={styles.productTotalText}>
                  ₱{item.totalSpent.toFixed(0)}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>🛍️</Text>
            <Text style={styles.emptyStateTitle}>No purchase history yet</Text>
            <Text style={styles.emptyStateText}>
              Start shopping to see your favorite products here
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderOrdersTab = () => {
    if (!analyticsData) return null;

    return (
      <View style={styles.tabContent}>
        <Text style={styles.cardTitle}>Recent Orders</Text>
        
        {analyticsData.recentOrders.length > 0 ? (
          analyticsData.recentOrders.map((order) => (
            <View key={order.id} style={styles.orderItem}>
              <View style={styles.orderInfo}>
                <Text style={styles.orderNumber}>Order #{order.id}</Text>
                <Text style={styles.orderDate}>
                  {new Date(order.created_at).toLocaleDateString()}
                </Text>
                <Text style={styles.orderStatus}>{order.status}</Text>
              </View>
              <View style={styles.orderTotal}>
                <Text style={styles.orderTotalText}>
                  ₱{order.total_amount.toFixed(0)}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>📦</Text>
            <Text style={styles.emptyStateTitle}>No orders yet</Text>
            <Text style={styles.emptyStateText}>
              Your order history will appear here
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderPeriodSelector = () => (
    <View style={styles.periodSelector}>
      {(['week', 'month', 'year'] as const).map((period) => (
        <TouchableOpacity
          key={period}
          style={[
            styles.periodButton,
            selectedPeriod === period && styles.periodButtonActive
          ]}
          onPress={() => setSelectedPeriod(period)}
        >
          <Text style={[
            styles.periodButtonText,
            selectedPeriod === period && styles.periodButtonTextActive
          ]}>
            {period.charAt(0).toUpperCase() + period.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderTabSelector = () => (
    <View style={styles.tabSelector}>
      {[
        { key: 'overview', label: 'Overview' },
        { key: 'spending', label: 'Spending' },
        { key: 'products', label: 'Products' },
        { key: 'orders', label: 'Orders' }
      ].map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={[
            styles.tabButton,
            selectedTab === tab.key && styles.tabButtonActive
          ]}
          onPress={() => setSelectedTab(tab.key as any)}
        >
          <Text style={[
            styles.tabButtonText,
            selectedTab === tab.key && styles.tabButtonTextActive
          ]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#800000" />
        <Text style={styles.loadingText}>Loading analytics...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your Analytics</Text>
        <View style={styles.placeholder} />
      </View>

      {renderPeriodSelector()}
      {renderTabSelector()}

      <ScrollView style={styles.content}>
        {selectedTab === 'overview' && renderOverviewTab()}
        {selectedTab === 'spending' && renderSpendingTab()}
        {selectedTab === 'products' && renderProductsTab()}
        {selectedTab === 'orders' && renderOrdersTab()}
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
  placeholder: {
    width: 40,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    marginHorizontal: 4,
  },
  periodButtonActive: {
    backgroundColor: '#800000',
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
    textAlign: 'center',
  },
  periodButtonTextActive: {
    color: 'white',
  },
  tabSelector: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    marginHorizontal: 2,
  },
  tabButtonActive: {
    backgroundColor: '#800000',
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6c757d',
    textAlign: 'center',
  },
  tabButtonTextActive: {
    color: 'white',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  tabContent: {
    paddingBottom: 20,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  metricCard: {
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
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#800000',
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'center',
  },
  favoriteCategoryCard: {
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
  card: {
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
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
  },
  favoriteCategory: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2c3e50',
    marginBottom: 4,
  },
  favoriteCategoryDescription: {
    fontSize: 14,
    color: '#6c757d',
  },
  statusBreakdown: {
    gap: 12,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  statusText: {
    flex: 1,
    fontSize: 16,
    color: '#2c3e50',
  },
  statusCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  categoryLegend: {
    marginTop: 16,
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  legendText: {
    fontSize: 14,
    color: '#2c3e50',
  },
  productItem: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productRank: {
    width: 40,
    height: 40,
    backgroundColor: '#e74c3c',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  rankNumber: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  productDetails: {
    fontSize: 12,
    color: '#6c757d',
  },
  productTotal: {
    alignItems: 'flex-end',
  },
  productTotalText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#800000',
  },
  orderItem: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  orderInfo: {
    flex: 1,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  orderStatus: {
    fontSize: 12,
    color: '#2ecc71',
    fontWeight: '600',
  },
  orderTotal: {
    alignItems: 'flex-end',
  },
  orderTotalText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#800000',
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
  },
});

export default UserAnalyticsScreen;
