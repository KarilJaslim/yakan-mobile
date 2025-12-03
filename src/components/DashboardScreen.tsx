import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { authApi, orderApi, cartApi } from '../services/apiTypes';

interface DashboardStats {
  totalOrders: number;
  customOrders: number;
  cartItems: number;
  pendingOrders: number;
}

interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

interface DashboardScreenProps {
  user: User;
  onLogout: () => void;
  onNavigate: (screen: string) => void;
}

const DashboardScreen: React.FC<DashboardScreenProps> = ({ user, onLogout, onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    customOrders: 0,
    cartItems: 0,
    pendingOrders: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [ordersResponse, customOrdersResponse, cartResponse] = await Promise.all([
        orderApi.getOrders().catch(() => ({ data: { success: false, data: [] } })),
        orderApi.getCustomOrders().catch(() => ({ data: { success: false, data: [] } })),
        cartApi.getCart().catch(() => ({ data: { success: false, data: [] } })),
      ]);

      const orders = ordersResponse.data.success ? ordersResponse.data.data : [];
      const customOrders = customOrdersResponse.data.success ? customOrdersResponse.data.data : [];
      const cartItems = cartResponse.data.success ? cartResponse.data.data : [];

      setStats({
        totalOrders: orders.length,
        customOrders: customOrders.length,
        cartItems: cartItems.length,
        pendingOrders: [...orders, ...customOrders].filter(order => 
          order.status === 'pending' || order.status === 'processing'
        ).length,
      });
    } catch (error) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: onLogout }
      ]
    );
  };

  const QuickActionCard = ({ 
    title, 
    subtitle, 
    icon, 
    color, 
    onPress, 
    badge 
  }: {
    title: string;
    subtitle: string;
    icon: string;
    color: string;
    onPress: () => void;
    badge?: number;
  }) => (
    <TouchableOpacity style={[styles.actionCard, { borderLeftColor: color }]} onPress={onPress}>
      <View style={styles.actionCardContent}>
        <View style={styles.actionHeader}>
          <Text style={styles.actionIcon}>{icon}</Text>
          {badge && badge > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionSubtitle}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );

  const StatCard = ({ 
    label, 
    value, 
    icon, 
    color, 
    trend 
  }: {
    label: string;
    value: string | number;
    icon: string;
    color: string;
    trend?: 'up' | 'down' | 'neutral';
  }) => (
    <View style={[styles.statCard, { backgroundColor: color + '10' }]}>
      <View style={[styles.statIcon, { backgroundColor: color }]}>
        <Text style={styles.statIconText}>{icon}</Text>
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
      {trend && (
        <Text style={[
          styles.trendIcon,
          trend === 'up' && styles.trendUp,
          trend === 'down' && styles.trendDown
        ]}>
          {trend === 'up' ? '📈' : trend === 'down' ? '📉' : '➡️'}
        </Text>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#e74c3c"
            colors={['#e74c3c']}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Dashboard</Text>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Overview */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard
              label="Total Orders"
              value={stats.totalOrders}
              icon="📦"
              color="#3498db"
              trend="up"
            />
            <StatCard
              label="Custom Orders"
              value={stats.customOrders}
              icon="🎨"
              color="#9b59b6"
              trend="up"
            />
            <StatCard
              label="Cart Items"
              value={stats.cartItems}
              icon="🛒"
              color="#e74c3c"
              trend="neutral"
            />
            <StatCard
              label="Pending"
              value={stats.pendingOrders}
              icon="⏳"
              color="#f39c12"
              trend="down"
            />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <QuickActionCard
              title="Browse Products"
              subtitle="Shop our collection"
              icon="🛍️"
              color="#3498db"
              onPress={() => onNavigate('products')}
            />
            <QuickActionCard
              title="Shopping Cart"
              subtitle={`${stats.cartItems} items`}
              icon="🛒"
              color="#e74c3c"
              onPress={() => onNavigate('cart')}
              badge={stats.cartItems}
            />
            <QuickActionCard
              title="Order History"
              subtitle={`${stats.totalOrders} orders`}
              icon="📋"
              color="#27ae60"
              onPress={() => onNavigate('orders')}
            />
            <QuickActionCard
              title="Custom Orders"
              subtitle={`${stats.customOrders} designs`}
              icon="🎨"
              color="#9b59b6"
              onPress={() => onNavigate('custom-orders')}
            />
            <QuickActionCard
              title="Track Order"
              subtitle="Real-time tracking"
              icon="🔍"
              color="#f39c12"
              onPress={() => onNavigate('track-order')}
            />
            <QuickActionCard
              title="Edit Profile"
              subtitle="Update information"
              icon="👤"
              color="#95a5a6"
              onPress={() => onNavigate('profile')}
            />
          </View>
        </View>

        {/* Account Overview */}
        <View style={styles.accountSection}>
          <Text style={styles.sectionTitle}>Account Overview</Text>
          <View style={styles.accountCard}>
            <View style={styles.accountHeader}>
              <View style={styles.accountAvatar}>
                <Text style={styles.avatarText}>
                  {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                </Text>
              </View>
              <View style={styles.accountInfo}>
                <Text style={styles.accountName}>{user.name}</Text>
                <Text style={styles.accountEmail}>{user.email}</Text>
                <Text style={styles.memberSince}>
                  Member since {new Date(user.created_at).toLocaleDateString()}
                </Text>
              </View>
            </View>
            
            <View style={styles.accountActions}>
              <TouchableOpacity style={styles.accountActionButton}>
                <Text style={styles.accountActionText}>Edit Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.accountActionButton}>
                <Text style={styles.accountActionText}>Change Password</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.accountActionButton, styles.dangerButton]} onPress={handleLogout}>
                <Text style={[styles.accountActionText, styles.dangerButtonText]}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Support Section */}
        <View style={styles.supportSection}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.supportCard}>
            <View style={styles.supportItem}>
              <Text style={styles.supportIcon}>💬</Text>
              <View style={styles.supportContent}>
                <Text style={styles.supportTitle}>Contact Support</Text>
                <Text style={styles.supportSubtitle}>Get help with your orders</Text>
              </View>
              <TouchableOpacity style={styles.supportButton}>
                <Text style={styles.supportButtonText}>Contact</Text>
              </TouchableOpacity>
            </View>
            
            <View style={[styles.supportItem, styles.supportItemLast]}>
              <Text style={styles.supportIcon}>📚</Text>
              <View style={styles.supportContent}>
                <Text style={styles.supportTitle}>Help Center</Text>
                <Text style={styles.supportSubtitle}>FAQs and guides</Text>
              </View>
              <TouchableOpacity style={styles.supportButton}>
                <Text style={styles.supportButtonText}>Browse</Text>
              </TouchableOpacity>
            </View>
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
  content: {
    flex: 1,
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
    backgroundColor: 'white',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  welcomeSection: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: '#6c757d',
    fontWeight: '500',
  },
  userName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2c3e50',
  },
  logoutButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6c757d',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  statsSection: {
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  statIconText: {
    fontSize: 20,
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2c3e50',
  },
  statLabel: {
    fontSize: 12,
    color: '#6c757d',
    fontWeight: '500',
  },
  trendIcon: {
    fontSize: 16,
    marginLeft: 8,
  },
  trendUp: {
    color: '#27ae60',
  },
  trendDown: {
    color: '#e74c3c',
  },
  actionsSection: {
    marginBottom: 24,
  },
  actionsGrid: {
    paddingHorizontal: 16,
    gap: 12,
  },
  actionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  actionCardContent: {
    flex: 1,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionIcon: {
    fontSize: 24,
  },
  badge: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#6c757d',
  },
  accountSection: {
    marginBottom: 24,
  },
  accountCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  accountAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e74c3c',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: 'white',
    fontSize: 20,
    fontWeight: '700',
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  accountEmail: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 4,
  },
  memberSince: {
    fontSize: 12,
    color: '#95a5a6',
  },
  accountActions: {
    gap: 12,
  },
  accountActionButton: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  accountActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  dangerButton: {
    backgroundColor: '#fee',
  },
  dangerButtonText: {
    color: '#e74c3c',
  },
  supportSection: {
    marginBottom: 24,
    paddingBottom: 24,
  },
  supportCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  supportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  supportItemLast: {
    borderBottomWidth: 0,
  },
  supportIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  supportContent: {
    flex: 1,
  },
  supportTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  supportSubtitle: {
    fontSize: 14,
    color: '#6c757d',
  },
  supportButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  supportButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default DashboardScreen;
