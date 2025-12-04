import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  FlatList, 
  Alert, 
  TextInput, 
  ActivityIndicator,
  SafeAreaView,
  Dimensions,
  Animated,
  Modal,
  ImageBackground
} from 'react-native';
import { CustomOrder, Product } from '../services/apiTypes';
import { customOrdersApi, productsApi } from '../services/apiEndpoints';
import { useAuth } from '../contexts/AuthContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface CustomOrderScreenProps {
  onNavigate?: (screen: string) => void;
}

const CustomOrderScreen: React.FC<CustomOrderScreenProps> = ({ onNavigate }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [specifications, setSpecifications] = useState('');
  const [selectedPatterns, setSelectedPatterns] = useState<string[]>([]);
  const [fadeAnim] = useState(new Animated.Value(0));

  const safeCustomOrders = Array.isArray(customOrders) ? customOrders : [];

  // Wizard state
  const [currentStep, setCurrentStep] = useState(1);
  const [wizardData, setWizardData] = useState({
    productType: '',
    category: '',
    quantity: '1',
    specifications: '',
    primaryColor: '',
    secondaryColor: '',
    size: '',
    material: '',
    specialInstructions: '',
    name: '',
    email: '',
    phone: '',
    deliveryAddress: '',
    budgetRange: ''
  });

  useEffect(() => {
    // Only load data when auth is initialized and user is authenticated
    if (!authLoading && isAuthenticated) {
      loadData();
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ordersResponse, productsResponse] = await Promise.all([
        customOrdersApi.getCustomOrders(),
        productsApi.getProducts(),
      ]);

      if (ordersResponse.data) {
        let ordersList: any = [];

        if (ordersResponse.data.success && Array.isArray(ordersResponse.data.data)) {
          ordersList = ordersResponse.data.data;
        } else if (Array.isArray(ordersResponse.data)) {
          ordersList = ordersResponse.data;
        } else if (Array.isArray(ordersResponse.data.data)) {
          ordersList = ordersResponse.data.data;
        } else if (Array.isArray((ordersResponse.data as any).custom_orders)) {
          ordersList = (ordersResponse.data as any).custom_orders;
        }

        setCustomOrders(Array.isArray(ordersList) ? ordersList : []);
      } else {
        setCustomOrders([]);
      }

      if (productsResponse.data.success) {
        setProducts(productsResponse.data.data);
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // --- LOGIN CHECK ---
  const checkLoginAndProceed = (action: () => void) => {
    if (!isAuthenticated) {
      Alert.alert(
        'Login Required',
        'You must log in to continue.',
        [{ text: 'OK', onPress: () => onNavigate?.('login') }]
      );
      return;
    }
    action();
  };

  // Called when user presses "+ Create"
  const handleCreateOrderPress = () => {
    checkLoginAndProceed(() => setShowCreateForm(true));
  };

  // Called when user presses "Start Custom Order Wizard"
  const handleWizardPress = () => {
    checkLoginAndProceed(() => onNavigate?.('custom-order-create'));
  };

  // --- FORM HANDLERS ---
  const createCustomOrder = async () => {
    if (!selectedProduct) {
      Alert.alert('Error', 'Please select a product');
      return;
    }
    if (!quantity || parseInt(quantity) < 1) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    try {
      const basePrice = 1000;
      const finalPrice = basePrice * parseInt(quantity);

      const orderData = {
        product_id: selectedProduct.id,
        quantity: parseInt(quantity),
        specifications: specifications || '',
        patterns: selectedPatterns,
        final_price: finalPrice,
        payment_method: 'online' as 'online' | 'bank',
      };

      const response = await customOrdersApi.createCustomOrder(orderData);
      if (response.data.success) {
        Alert.alert('Success', 'Custom order created successfully');
        setShowCreateForm(false);
        resetForm();
        loadData();
      }
    } catch (error: any) {
      Alert.alert('Error', `Failed to create custom order: ${JSON.stringify(error.response?.data?.errors || error.message)}`);
    }
  };

  const resetForm = () => {
    setSelectedProduct(null);
    setQuantity('1');
    setSpecifications('');
    setSelectedPatterns([]);
  };

  const togglePattern = (pattern: string) => {
    setSelectedPatterns(prev => 
      prev.includes(pattern) ? prev.filter(p => p !== pattern) : [...prev, pattern]
    );
  };

  // --- WIZARD HANDLERS ---
  const updateWizardData = (field: string, value: string) => {
    setWizardData(prev => ({ ...prev, [field]: value }));
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        if (!wizardData.productType && !wizardData.category) {
          Alert.alert('Validation Error', 'Please enter product type or category');
          return false;
        }
        break;
      case 2:
        if (!wizardData.primaryColor) {
          Alert.alert('Validation Error', 'Please select primary color');
          return false;
        }
        break;
      case 3:
        if (!wizardData.size) {
          Alert.alert('Validation Error', 'Please enter size');
          return false;
        }
        break;
      case 4:
        if (!wizardData.name || !wizardData.email || !wizardData.phone) {
          Alert.alert('Validation Error', 'Please fill in all contact information');
          return false;
        }
        break;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < 4) setCurrentStep(currentStep + 1);
      else handleWizardSubmit();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleWizardSubmit = async () => {
    try {
      const customOrderData = {
        product_type: wizardData.category || wizardData.productType,
        specifications: wizardData.specialInstructions,
        quantity: parseInt(wizardData.quantity) || 1,
        budget_range: wizardData.budgetRange,
        primary_color: wizardData.primaryColor,
        secondary_color: wizardData.secondaryColor,
        dimensions: wizardData.size,
        phone: wizardData.phone,
        email: wizardData.email,
        delivery_address: wizardData.deliveryAddress,
        additional_notes: wizardData.specifications,
        urgency: 'normal',
        estimated_price: 1000
      };

      const response = await customOrdersApi.createCustomOrder(customOrderData);
      
      if (response.data.success) {
        Alert.alert(
          'Success!',
          'Your custom order has been submitted successfully.',
          [{ text: 'OK', onPress: () => { setShowCreateForm(false); resetWizard(); loadData(); } }]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Failed to submit custom order');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to submit custom order. Please try again.');
    }
  };

  const resetWizard = () => {
    setCurrentStep(1);
    setWizardData({
      productType: '',
      category: '',
      quantity: '1',
      specifications: '',
      primaryColor: '',
      secondaryColor: '',
      size: '',
      material: '',
      specialInstructions: '',
      name: '',
      email: '',
      phone: '',
      deliveryAddress: '',
      budgetRange: ''
    });
  };

  // --- RENDER FUNCTIONS ---
  const renderProductItem = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={[styles.productItem, selectedProduct?.id === item.id && styles.productItemSelected]}
      onPress={() => setSelectedProduct(item)}
      activeOpacity={0.7}
    >
      <LinearGradient
        colors={selectedProduct?.id === item.id ? ['#FFD700', '#FFA500'] : ['#f8f9fa', '#e9ecef']}
        style={styles.productImage}
      >
        <Icon name="inventory" size={24} color={selectedProduct?.id === item.id ? '#fff' : '#800000'} />
      </LinearGradient>
      <View style={styles.productInfo}>
        <Text style={styles.productItemName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.productPrice}>₱{typeof item.price === 'number' ? item.price.toFixed(2) : '0.00'}</Text>
        <View style={styles.productBadge}>
          <Text style={styles.productBadgeText}>Customizable</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const patternData = [
    { id: 'diamond', name: 'Diamond', icon: 'shape-polygon' },
    { id: 'zigzag', name: 'Zigzag', icon: 'timeline' },
    { id: 'triangle', name: 'Triangle', icon: 'change-history' },
    { id: 'wave', name: 'Wave', icon: 'waves' },
    { id: 'circles', name: 'Circles', icon: 'circle' },
    { id: 'cross', name: 'Cross', icon: 'close' },
    { id: 'hexagon', name: 'Hexagon', icon: 'hexagon' },
    { id: 'star', name: 'Star', icon: 'star' },
  ];

  const renderPatternOption = (pattern: any) => (
    <TouchableOpacity
      key={pattern.id}
      style={[styles.patternOption, selectedPatterns.includes(pattern.id) && styles.patternSelected]}
      onPress={() => togglePattern(pattern.id)}
      activeOpacity={0.8}
    >
      <LinearGradient
        colors={selectedPatterns.includes(pattern.id) ? ['#800000', '#600000'] : ['#ffffff', '#f8f9fa']}
        style={styles.patternIconContainer}
      >
        <Icon 
          name={pattern.icon} 
          size={24} 
          color={selectedPatterns.includes(pattern.id) ? '#fff' : '#800000'} 
        />
      </LinearGradient>
      <Text style={[styles.patternText, selectedPatterns.includes(pattern.id) && styles.patternTextSelected]}>
        {pattern.name}
      </Text>
    </TouchableOpacity>
  );

  const renderCreateForm = () => (
    <Modal
      visible={showCreateForm}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowCreateForm(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <LinearGradient
            colors={['#800000', '#600000']}
            style={styles.formHeader}
          >
            <View style={styles.formHeaderContent}>
              <Icon name="create" size={24} color="#fff" />
              <Text style={styles.formTitle}>Create Custom Order</Text>
            </View>
            <TouchableOpacity 
              onPress={() => setShowCreateForm(false)}
              style={styles.closeButton}
            >
              <Icon name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView style={styles.formScrollView}>
            <View style={styles.formSection}>
              <View style={styles.sectionHeader}>
                <Icon name="shopping-bag" size={20} color="#800000" />
                <Text style={styles.sectionTitle}>Select Product</Text>
              </View>
              <FlatList
                data={products}
                renderItem={renderProductItem}
                keyExtractor={(item) => item.id.toString()}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.productList}
              />
            </View>

            <View style={styles.formSection}>
              <View style={styles.sectionHeader}>
                <Icon name="numbers" size={20} color="#800000" />
                <Text style={styles.sectionTitle}>Quantity</Text>
              </View>
              <View style={styles.quantityContainer}>
                <TouchableOpacity 
                  style={styles.quantityButton}
                  onPress={() => {
                    const newQty = Math.max(1, parseInt(quantity) - 1);
                    setQuantity(newQty.toString());
                  }}
                >
                  <Icon name="remove" size={20} color="#800000" />
                </TouchableOpacity>
                <TextInput
                  style={styles.quantityInput}
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="numeric"
                  textAlign="center"
                />
                <TouchableOpacity 
                  style={styles.quantityButton}
                  onPress={() => {
                    const newQty = parseInt(quantity) + 1;
                    setQuantity(newQty.toString());
                  }}
                >
                  <Icon name="add" size={20} color="#800000" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.formSection}>
              <View style={styles.sectionHeader}>
                <Icon name="description" size={20} color="#800000" />
                <Text style={styles.sectionTitle}>Specifications</Text>
              </View>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={specifications}
                onChangeText={setSpecifications}
                placeholder="Describe your custom requirements..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.formSection}>
              <View style={styles.sectionHeader}>
                <Icon name="pattern" size={20} color="#800000" />
                <Text style={styles.sectionTitle}>Yakan Patterns (Optional)</Text>
              </View>
              <View style={styles.patternsGrid}>
                {patternData.map(renderPatternOption)}
              </View>
            </View>

            <View style={styles.formActions}>
              <TouchableOpacity 
                style={[styles.formButton, styles.cancelButton]}
                onPress={() => setShowCreateForm(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.formButton, styles.createButton]}
                onPress={createCustomOrder}
              >
                <LinearGradient
                  colors={['#800000', '#600000']}
                  style={styles.createButtonGradient}
                >
                  <Icon name="check-circle" size={20} color="#fff" />
                  <Text style={styles.createButtonText}>Create Order</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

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
      <View style={styles.authContainer}>
        <LinearGradient
          colors={['#800000', '#600000']}
          style={styles.authHeader}
        >
          <Icon name="lock" size={64} color="#fff" />
          <Text style={styles.authTitle}>Access Required</Text>
        </LinearGradient>
        <View style={styles.authContent}>
          <Text style={styles.authMessage}>
            Please log in to view and create custom orders
          </Text>
          <TouchableOpacity 
            style={styles.loginButton} 
            onPress={() => onNavigate?.('login')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#800000', '#600000']}
              style={styles.loginButtonGradient}
            >
              <Icon name="login" size={20} color="#fff" />
              <Text style={styles.loginButtonText}>Log In</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Show loading while data is being fetched
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#800000" />
        <Text style={styles.loadingText}>Loading custom orders...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <LinearGradient
          colors={['#800000', '#600000']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <Icon name="customize" size={28} color="#fff" />
            <Text style={styles.headerTitle}>Custom Orders</Text>
          </View>
        </LinearGradient>

        <ScrollView style={styles.content}>
          <View style={styles.wizardIntro}>
            <LinearGradient
              colors={['#f8f9fa', '#ffffff']}
              style={styles.wizardCard}
            >
              <Icon name="auto-awesome" size={48} color="#800000" style={styles.wizardIcon} />
              <Text style={styles.wizardIntroTitle}>Modern Custom Order Wizard</Text>
              <Text style={styles.wizardIntroDescription}>
                Create your perfect custom order with our step-by-step wizard. 
                Choose patterns, colors, materials, and more!
              </Text>
              <TouchableOpacity 
                style={styles.startWizardButton}
                onPress={handleWizardPress}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#800000', '#600000']}
                  style={styles.wizardButtonGradient}
                >
                  <Icon name="play-arrow" size={24} color="#fff" />
                  <Text style={styles.startWizardButtonText}>Start Wizard</Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>

            {/* Quick Stats */}
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Icon name="inventory" size={24} color="#800000" />
                <Text style={styles.statNumber}>{safeCustomOrders.length}</Text>
                <Text style={styles.statLabel}>Total Orders</Text>
              </View>
              <View style={styles.statCard}>
                <Icon name="check-circle" size={24} color="#28a745" />
                <Text style={styles.statNumber}>
                  {safeCustomOrders.filter(o => o.status === 'completed').length}
                </Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statCard}>
                <Icon name="pending" size={24} color="#ffc107" />
                <Text style={styles.statNumber}>
                  {safeCustomOrders.filter(o => o.status === 'pending').length}
                </Text>
                <Text style={styles.statLabel}>Pending</Text>
              </View>
            </View>
          </View>

          {/* Recent Orders Section */}
          {safeCustomOrders.length > 0 && (
            <View style={styles.recentOrdersSection}>
              <View style={styles.sectionHeader}>
                <Icon name="history" size={24} color="#333" />
                <Text style={styles.sectionTitleLarge}>Recent Orders</Text>
              </View>
              {safeCustomOrders.slice(0, 3).map((order, index) => (
                <TouchableOpacity 
                  key={order.id} 
                  style={styles.orderCard}
                  activeOpacity={0.7}
                >
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderId}>Order #{order.id}</Text>
                    <View style={[styles.statusBadge, 
                      order.status === 'completed' ? styles.statusCompleted :
                      order.status === 'pending' ? styles.statusPending :
                      styles.statusProcessing
                    ]}>
                      <Text style={styles.statusText}>{order.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.orderProduct}>{order.product_type}</Text>
                  <View style={styles.orderFooter}>
                    <Text style={styles.orderPrice}>₱{order.final_price?.toFixed(2) || '0.00'}</Text>
                    <Text style={styles.orderDate}>
                      {new Date(order.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {renderCreateForm()}
      </Animated.View>
    </SafeAreaView>
  );
};

// --- STYLES ---
const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f5f5f5' 
  },
  header: { 
    padding: 20,
    paddingTop: 40,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  headerTitle: { 
    fontSize: 28, 
    fontWeight: 'bold', 
    color: '#fff',
    marginLeft: 12,
  },
  createOrderButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  createButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  createOrderButtonText: { 
    color: '#800000', 
    fontWeight: '700',
    fontSize: 16,
    marginLeft: 8,
  },
  content: {
    flex: 1,
  },
  wizardIntro: {
    padding: 20,
  },
  wizardCard: {
    padding: 24,
    borderRadius: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    alignItems: 'center',
  },
  wizardIcon: {
    marginBottom: 16,
  },
  wizardIntroTitle: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    color: '#333', 
    marginBottom: 12, 
    textAlign: 'center' 
  },
  wizardIntroDescription: { 
    fontSize: 16, 
    color: '#666', 
    textAlign: 'center', 
    marginBottom: 32, 
    lineHeight: 24 
  },
  startWizardButton: {
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
  },
  wizardButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  startWizardButtonText: { 
    color: 'white', 
    fontSize: 18, 
    fontWeight: 'bold',
    marginLeft: 8,
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: { 
    fontSize: 16, 
    color: '#666', 
    marginTop: 16, 
    textAlign: 'center' 
  },
  authContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  authHeader: {
    padding: 40,
    paddingTop: 60,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  authTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
  },
  authContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  authMessage: {
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 26,
  },
  loginButton: {
    borderRadius: 12,
    overflow: 'hidden',
    width: '80%',
  },
  loginButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
  },
  loginButtonText: { 
    color: 'white', 
    fontWeight: '600', 
    fontSize: 16,
    marginLeft: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  formHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  formTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#fff',
    marginLeft: 12,
  },
  closeButton: {
    padding: 4,
  },
  formScrollView: {
    paddingBottom: 30,
  },
  formSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: '#333',
    marginLeft: 8,
  },
  sectionTitleLarge: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginLeft: 8,
  },
  productList: {
    paddingVertical: 8,
  },
  productItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginRight: 12,
    width: 160,
    borderWidth: 2,
    borderColor: 'transparent',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  productItemSelected: { 
    borderColor: '#800000',
    backgroundColor: '#fff9f9',
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  productInfo: {
    flex: 1,
  },
  productItemName: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: '#333', 
    marginBottom: 4 
  },
  productPrice: { 
    fontSize: 14, 
    color: '#800000',
    fontWeight: '700',
    marginBottom: 8,
  },
  productBadge: {
    backgroundColor: '#80000010',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  productBadgeText: {
    fontSize: 10,
    color: '#800000',
    fontWeight: '600',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  quantityInput: {
    width: 60,
    height: 40,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginHorizontal: 10,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  textInput: { 
    borderWidth: 1, 
    borderColor: '#ddd', 
    borderRadius: 8, 
    padding: 12, 
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  textArea: { 
    height: 120, 
    textAlignVertical: 'top' 
  },
  patternsGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 12,
  },
  patternOption: {
    alignItems: 'center',
    width: (width - 64) / 4,
  },
  patternIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  patternSelected: {},
  patternText: { 
    fontSize: 12, 
    color: '#666',
    textAlign: 'center',
  },
  patternTextSelected: {
    color: '#800000',
    fontWeight: '600',
  },
  formActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  formButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  cancelButton: {
    borderWidth: 2,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    textAlign: 'center',
    paddingVertical: 14,
    color: '#666',
    fontWeight: '600',
    fontSize: 16,
  },
  createButton: {
    flex: 2,
  },
  createButtonText: { 
    color: 'white', 
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginVertical: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  recentOrdersSection: {
    padding: 20,
    paddingTop: 0,
  },
  orderCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderId: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusCompleted: {
    backgroundColor: '#28a74510',
  },
  statusPending: {
    backgroundColor: '#ffc10710',
  },
  statusProcessing: {
    backgroundColor: '#17a2b810',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderProduct: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#800000',
  },
  orderDate: {
    fontSize: 12,
    color: '#999',
  },
});

export default CustomOrderScreen;