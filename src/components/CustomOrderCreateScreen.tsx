// Enhanced Custom Order Create Screen for Yakan Patterns Only
import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert, 
  TextInput, 
  ActivityIndicator,
  StatusBar,
  Animated,
  Dimensions,
  Platform,
  SafeAreaView,
  Modal,
  TouchableWithoutFeedback,
  Keyboard
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { customOrdersApi } from '../services/apiEndpoints';
import ModernDesignSystem from '../styles/ModernDesignSystem';

const { width, height } = Dimensions.get('window');

interface YakanPattern {
  id: string;
  name: string;
  description: string;
  culturalMeaning: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  colors: string[];
  icon: string;
  estimatedTime: string;
  basePrice: number;
}

interface CustomOrderCreateScreenProps {
  onNavigate?: (screen: string) => void;
}

const CustomOrderCreateScreen: React.FC<CustomOrderCreateScreenProps> = ({ onNavigate }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedPattern, setSelectedPattern] = useState<YakanPattern | null>(null);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [quantity, setQuantity] = useState('1');
  const [specifications, setSpecifications] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'online_banking' | 'bank_deposit'>('online_banking');
  const [loading, setLoading] = useState(false);
  const [showPatternDetail, setShowPatternDetail] = useState<YakanPattern | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [customColors, setCustomColors] = useState<string[]>([]);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const progressAnim = useRef(new Animated.Value(0.33)).current;
  const patternScale = useRef(new Map<string, Animated.Value>()).current;

  // Yakan Patterns Data
  const yakanPatterns: YakanPattern[] = [
    {
      id: 'binali',
      name: 'Binali',
      description: 'Traditional diamond pattern representing strength and unity',
      culturalMeaning: 'Symbolizes unity and strength of the Yakan community',
      difficulty: 'Hard',
      colors: ['#B22222', '#8B0000', '#DC143C', '#FF0000', '#CD5C5C'],
      icon: 'gem',
      estimatedTime: '3-4 weeks',
      basePrice: 3500
    },
    {
      id: 'sinaluan',
      name: 'Sinaluan',
      description: 'Flowing wave design inspired by sea currents',
      culturalMeaning: 'Represents the flow of life and sea connections',
      difficulty: 'Medium',
      colors: ['#1E90FF', '#4169E1', '#0000CD', '#4682B4', '#5F9EA0'],
      icon: 'water',
      estimatedTime: '2-3 weeks',
      basePrice: 2800
    },
    {
      id: 'pinantupan',
      name: 'Pinantupan',
      description: 'Circular spiral motif symbolizing growth',
      culturalMeaning: 'Symbolizes continuous growth and spiritual journey',
      difficulty: 'Hard',
      colors: ['#9370DB', '#8A2BE2', '#9400D3', '#9932CC', '#BA55D3'],
      icon: 'sync-alt',
      estimatedTime: '4-5 weeks',
      basePrice: 4000
    },
    {
      id: 'puloh',
      name: 'Puloh',
      description: 'Sharp zigzag lines representing energy',
      culturalMeaning: 'Represents lightning and divine energy',
      difficulty: 'Easy',
      colors: ['#FFD700', '#FFA500', '#FF8C00', '#DA70D6', '#BA55D3'],
      icon: 'bolt',
      estimatedTime: '1-2 weeks',
      basePrice: 2200
    },
    {
      id: 'duyan',
      name: 'Duyan',
      description: 'Delicate flower pattern with intricate details',
      culturalMeaning: 'Symbolizes fertility, beauty, and nature',
      difficulty: 'Medium',
      colors: ['#FF69B4', '#FF1493', '#DB7093', '#C71585', '#FFB6C1'],
      icon: 'spa',
      estimatedTime: '2-3 weeks',
      basePrice: 3200
    },
    {
      id: 'tumpal',
      name: 'Tumpal',
      description: 'Radiating star design for celestial inspiration',
      culturalMeaning: 'Represents celestial bodies and guidance',
      difficulty: 'Hard',
      colors: ['#FFD700', '#FFA500', '#FF8C00', '#FF6347', '#FF4500'],
      icon: 'star',
      estimatedTime: '3-4 weeks',
      basePrice: 3800
    },
    {
      id: 'sapakan',
      name: 'Sapakan',
      description: 'Geometric triangles for modern appeal',
      culturalMeaning: 'Symbolizes mountains and stability',
      difficulty: 'Medium',
      colors: ['#32CD32', '#228B22', '#008000', '#006400', '#9ACD32'],
      icon: 'play',
      estimatedTime: '2-3 weeks',
      basePrice: 2900
    },
    {
      id: 'palipadan',
      name: 'Palipadan',
      description: 'Traditional cross pattern with cultural significance',
      culturalMeaning: 'Represents protection and spiritual connection',
      difficulty: 'Easy',
      colors: ['#800000', '#8B0000', '#A52A2A', '#B22222', '#DC143C'],
      icon: 'plus',
      estimatedTime: '1-2 weeks',
      basePrice: 2500
    }
  ];

  // Predefined color palettes for Yakan weaving
  const colorPalettes = [
    {
      name: 'Traditional Red',
      colors: ['#B22222', '#8B0000', '#A52A2A', '#800000', '#DC143C']
    },
    {
      name: 'Ocean Blue',
      colors: ['#1E90FF', '#4169E1', '#0000CD', '#4682B4', '#5F9EA0']
    },
    {
      name: 'Royal Purple',
      colors: ['#9370DB', '#8A2BE2', '#9400D3', '#9932CC', '#BA55D3']
    },
    {
      name: 'Sunset Gold',
      colors: ['#FFD700', '#FFA500', '#FF8C00', '#FF6347', '#FF4500']
    },
    {
      name: 'Forest Green',
      colors: ['#32CD32', '#228B22', '#008000', '#006400', '#9ACD32']
    },
    {
      name: 'Floral Pink',
      colors: ['#FF69B4', '#FF1493', '#DB7093', '#C71585', '#FFB6C1']
    }
  ];

  // Initialize animations
  useEffect(() => {
    yakanPatterns.forEach(pattern => {
      patternScale.set(pattern.id, new Animated.Value(1));
    });

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: currentStep / 3,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: currentStep / 3,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentStep]);

  const handlePatternSelect = (pattern: YakanPattern) => {
    const scaleValue = patternScale.get(pattern.id);
    if (scaleValue) {
      Animated.sequence([
        Animated.spring(scaleValue, {
          toValue: 0.95,
          tension: 150,
          friction: 3,
          useNativeDriver: true,
        }),
        Animated.spring(scaleValue, {
          toValue: 1,
          tension: 150,
          friction: 3,
          useNativeDriver: true,
        }),
      ]).start();
    }

    setSelectedPattern(pattern);
    // Set default colors from pattern
    if (selectedColors.length === 0) {
      setSelectedColors(pattern.colors.slice(0, 3));
    }
  };

  const handleColorSelect = (color: string) => {
    if (selectedColors.includes(color)) {
      setSelectedColors(selectedColors.filter(c => c !== color));
    } else if (selectedColors.length < 5) {
      setSelectedColors([...selectedColors, color]);
    }
  };

  const handleColorPaletteSelect = (palette: { colors: string[] }) => {
    setSelectedColors(palette.colors.slice(0, 5));
  };

  const handleCustomColorAdd = (color: string) => {
    if (!customColors.includes(color) && customColors.length < 5) {
      setCustomColors([...customColors, color]);
    }
  };

  const calculateTotalPrice = () => {
    if (!selectedPattern) return 0;
    
    const basePrice = selectedPattern.basePrice;
    const quantityNum = parseInt(quantity) || 1;
    const difficultyMultiplier = selectedPattern.difficulty === 'Hard' ? 1.5 : 
                                selectedPattern.difficulty === 'Medium' ? 1.2 : 1;
    
    return Math.round(basePrice * quantityNum * difficultyMultiplier);
  };

  const handleTestApiCall = async () => {
    console.log('=== Testing Custom Orders API ===');
    
    try {
      // Test 1: Check if we can create an order
      const testData = {
        product_type: 'Test Custom Order',
        specifications: 'Test specifications for debugging',
        quantity: 1,
        primary_color: '#FF0000',
        phone: '+639123456789',
        email: 'test@example.com',
        delivery_address: 'Test Address',
        payment_method: 'online_banking',
        final_price: 1000
      };
      
      console.log('Creating test order with data:', testData);
      const createResponse = await customOrdersApi.createCustomOrder(testData);
      console.log('Create Order Response:', createResponse.data);
      
      // Test 2: Try to fetch all custom orders
      console.log('Fetching all custom orders...');
      const fetchResponse = await customOrdersApi.getCustomOrders();
      console.log('Fetch Orders Response:', fetchResponse.data);
      console.log('Is response an array?', Array.isArray(fetchResponse.data));
      
      // Test 3: Check response structure
      if (fetchResponse.data) {
        console.log('Response data keys:', Object.keys(fetchResponse.data));
        if (fetchResponse.data.data) {
          console.log('Response.data.data:', fetchResponse.data.data);
          console.log('Is response.data.data an array?', Array.isArray(fetchResponse.data.data));
        }
      }
      
      Alert.alert(
        'API Test Complete',
        `Create Response: ${JSON.stringify(createResponse.data, null, 2)}\n\nFetch Response: ${JSON.stringify(fetchResponse.data, null, 2)}`,
        [{ text: 'OK' }]
      );
      
    } catch (error: any) {
      console.error('API Test Error:', error);
      console.error('Error response:', error.response?.data);
      
      Alert.alert(
        'API Test Failed',
        `Error: ${error.message}\n\nResponse: ${JSON.stringify(error.response?.data || 'No response data', null, 2)}`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleSubmit = async () => {
    // Validation
    if (!selectedPattern) {
      Alert.alert('Error', 'Please select a pattern');
      return;
    }
    
    if (!quantity || parseInt(quantity) < 1) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    setLoading(true);
    
    try {
      const totalPrice = calculateTotalPrice();
      const quantityNum = parseInt(quantity);
      
      // Prepare order data for API
      const orderData = {
        product_type: `Custom Yakan - ${selectedPattern.name}`,
        specifications: specifications || `Custom ${selectedPattern.name} pattern with ${selectedColors.length > 0 ? selectedColors.join(', ') : 'traditional'} colors. ${dimensions ? `Dimensions: ${dimensions}.` : ''}`,
        quantity: quantityNum,
        primary_color: selectedColors.length > 0 ? selectedColors[0] : undefined,
        secondary_color: selectedColors.length > 1 ? selectedColors[1] : undefined,
        accent_color: selectedColors.length > 2 ? selectedColors[2] : undefined,
        phone: '+639123456789', // Default phone - you may want to add customer info fields
        email: 'customer@example.com', // Default email - you may want to add customer info fields
        delivery_address: 'Default Address', // Default address - you may want to add customer info fields
        payment_method: 'online_banking',
        final_price: totalPrice,
        patterns: [{
          id: selectedPattern.id,
          name: selectedPattern.name,
          description: selectedPattern.description,
          cultural_meaning: selectedPattern.culturalMeaning,
          difficulty: selectedPattern.difficulty,
          colors: selectedColors
        }]
      };

      console.log('Submitting custom order:', orderData);

      // Call the API to create the custom order
      const response = await customOrdersApi.createCustomOrder(orderData);
      
      console.log('Order created successfully:', response.data);
      
      Alert.alert(
        'Order Created Successfully!',
        `Your custom ${selectedPattern.name} order has been submitted. Order ID: ${response.data?.id || 'N/A'}\n\nWe will contact you soon to confirm the details and provide payment instructions.`,
        [
          {
            text: 'View My Orders',
            onPress: () => {
              // Navigate to orders screen
              if (onNavigate) {
                onNavigate('orders');
              }
            }
          },
          {
            text: 'Create Another',
            onPress: () => {
              // Reset form
              setCurrentStep(1);
              setSelectedPattern(null);
              setSelectedColors([]);
              setQuantity('1');
              setSpecifications('');
              setDimensions('');
            }
          }
        ]
      );
      
    } catch (error: any) {
      console.error('Error creating custom order:', error);
      
      let errorMessage = 'Failed to create order. Please try again.';
      
      if (error.response) {
        if (error.response.data && error.response.data.message) {
          errorMessage = error.response.data.message;
        } else if (error.response.data && error.response.data.errors) {
          const errors = error.response.data.errors;
          errorMessage = Object.values(errors).flat().join('\n');
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else {
        errorMessage = error.message || 'An unexpected error occurred.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderPatternCard = (pattern: YakanPattern) => {
    const scaleValue = patternScale.get(pattern.id) || new Animated.Value(1);
    const isSelected = selectedPattern?.id === pattern.id;

    return (
      <Animated.View
        key={pattern.id}
        style={[
          styles.patternCardWrapper,
          { transform: [{ scale: scaleValue }] }
        ]}
      >
        <TouchableOpacity
          style={[
            styles.patternCard,
            isSelected && styles.patternCardSelected
          ]}
          onPress={() => handlePatternSelect(pattern)}
          onLongPress={() => setShowPatternDetail(pattern)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={isSelected ? 
              [ModernDesignSystem.colors.primary[500], ModernDesignSystem.colors.primary[600]] :
              ['#ffffff', '#f8fafc']
            }
            style={styles.patternGradient}
          >
            <View style={styles.patternCardContent}>
              <View style={styles.patternHeader}>
                <View style={[
                  styles.patternIconContainer,
                  isSelected && styles.patternIconContainerSelected
                ]}>
                  <FontAwesome5 
                    name={pattern.icon} 
                    size={24} 
                    color={isSelected ? 'white' : ModernDesignSystem.colors.primary[500]} 
                  />
                </View>
                
                <View style={styles.patternInfo}>
                  <Text style={[
                    styles.patternName,
                    isSelected && styles.patternNameSelected
                  ]}>
                    {pattern.name}
                  </Text>
                  
                  <View style={styles.patternMeta}>
                    <View style={[
                      styles.difficultyBadge,
                      pattern.difficulty === 'Easy' && styles.difficultyEasy,
                      pattern.difficulty === 'Medium' && styles.difficultyMedium,
                      pattern.difficulty === 'Hard' && styles.difficultyHard,
                    ]}>
                      <Text style={styles.difficultyText}>
                        {pattern.difficulty}
                      </Text>
                    </View>
                    
                    <View style={styles.timeBadge}>
                      <Ionicons name="time-outline" size={12} color={isSelected ? 'rgba(255,255,255,0.8)' : '#666'} />
                      <Text style={[
                        styles.timeText,
                        isSelected && styles.timeTextSelected
                      ]}>
                        {pattern.estimatedTime}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
              
              <Text style={[
                styles.patternDescription,
                isSelected && styles.patternDescriptionSelected
              ]}>
                {pattern.description}
              </Text>
              
              <View style={styles.colorPreview}>
                {pattern.colors.slice(0, 4).map((color, index) => (
                  <View 
                    key={index} 
                    style={[styles.colorDot, { backgroundColor: color }]}
                  />
                ))}
                {pattern.colors.length > 4 && (
                  <Text style={[
                    styles.moreColors,
                    isSelected && styles.moreColorsSelected
                  ]}>
                    +{pattern.colors.length - 4}
                  </Text>
                )}
              </View>
              
              <View style={styles.patternFooter}>
                <Text style={[
                  styles.patternPrice,
                  isSelected && styles.patternPriceSelected
                ]}>
                  Starting at ₱{pattern.basePrice.toLocaleString()}
                </Text>
                
                <TouchableOpacity
                  style={styles.detailButton}
                  onPress={() => setShowPatternDetail(pattern)}
                  activeOpacity={0.7}
                >
                  <Ionicons 
                    name="information-circle-outline" 
                    size={20} 
                    color={isSelected ? 'rgba(255,255,255,0.8)' : ModernDesignSystem.colors.primary[500]} 
                  />
                </TouchableOpacity>
              </View>
            </View>
            
            {isSelected && (
              <View style={styles.selectedIndicator}>
                <Ionicons name="checkmark-circle" size={24} color="white" />
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderPatternDetailModal = () => (
    <Modal
      visible={!!showPatternDetail}
      transparent
      animationType="slide"
      onRequestClose={() => setShowPatternDetail(null)}
    >
      <TouchableWithoutFeedback onPress={() => setShowPatternDetail(null)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              {showPatternDetail && (
                <>
                  <LinearGradient
                    colors={[ModernDesignSystem.colors.primary[500], ModernDesignSystem.colors.primary[700]]}
                    style={styles.modalHeader}
                  >
                    <View style={styles.modalHeaderContent}>
                      <FontAwesome5 
                        name={showPatternDetail.icon} 
                        size={32} 
                        color="white" 
                      />
                      <Text style={styles.modalTitle}>{showPatternDetail.name}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.closeButton}
                      onPress={() => setShowPatternDetail(null)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="close" size={24} color="white" />
                    </TouchableOpacity>
                  </LinearGradient>
                  
                  <ScrollView style={styles.modalBody}>
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Cultural Meaning</Text>
                      <Text style={styles.modalText}>
                        {showPatternDetail.culturalMeaning}
                      </Text>
                    </View>
                    
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Description</Text>
                      <Text style={styles.modalText}>
                        {showPatternDetail.description}
                      </Text>
                    </View>
                    
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Pattern Details</Text>
                      <View style={styles.detailGrid}>
                        <View style={styles.detailItem}>
                          <Ionicons name="time-outline" size={20} color={ModernDesignSystem.colors.primary[500]} />
                          <Text style={styles.detailLabel}>Estimated Time</Text>
                          <Text style={styles.detailValue}>{showPatternDetail.estimatedTime}</Text>
                        </View>
                        
                        <View style={styles.detailItem}>
                          <Ionicons name="speedometer-outline" size={20} color={ModernDesignSystem.colors.primary[500]} />
                          <Text style={styles.detailLabel}>Difficulty</Text>
                          <Text style={styles.detailValue}>{showPatternDetail.difficulty}</Text>
                        </View>
                        
                        <View style={styles.detailItem}>
                          <Ionicons name="cash-outline" size={20} color={ModernDesignSystem.colors.primary[500]} />
                          <Text style={styles.detailLabel}>Base Price</Text>
                          <Text style={styles.detailValue}>₱{showPatternDetail.basePrice.toLocaleString()}</Text>
                        </View>
                      </View>
                    </View>
                    
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Traditional Colors</Text>
                      <View style={styles.modalColors}>
                        {showPatternDetail.colors.map((color, index) => (
                          <View key={index} style={styles.modalColorItem}>
                            <View style={[styles.modalColorDot, { backgroundColor: color }]} />
                            <Text style={styles.modalColorCode}>{color}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                    
                    <TouchableOpacity
                      style={styles.selectPatternButton}
                      onPress={() => {
                        handlePatternSelect(showPatternDetail);
                        setShowPatternDetail(null);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.selectPatternButtonText}>
                        Select This Pattern
                      </Text>
                    </TouchableOpacity>
                  </ScrollView>
                </>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  const renderColorSelection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <MaterialIcons name="color-lens" size={24} color={ModernDesignSystem.colors.primary[500]} />
        <Text style={styles.sectionTitle}>Select Colors</Text>
      </View>
      
      <View style={styles.colorSelectionContent}>
        {/* Selected Colors Preview */}
        <View style={styles.selectedColorsContainer}>
          <Text style={styles.selectedColorsTitle}>Selected Colors ({selectedColors.length}/5)</Text>
          <View style={styles.selectedColorsGrid}>
            {selectedColors.map((color, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.selectedColorChip, { backgroundColor: color }]}
                onPress={() => handleColorSelect(color)}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle" size={16} color="white" />
              </TouchableOpacity>
            ))}
            {selectedColors.length < 5 && (
              <TouchableOpacity
                style={styles.addColorButton}
                onPress={() => setShowColorPicker(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="add-circle" size={24} color={ModernDesignSystem.colors.primary[500]} />
              </TouchableOpacity>
            )}
          </View>
        </View>
        
        {/* Predefined Color Palettes */}
        <View style={styles.colorPalettesSection}>
          <Text style={styles.colorPalettesTitle}>Traditional Color Palettes</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.palettesScroll}
          >
            {colorPalettes.map((palette, index) => (
              <TouchableOpacity
                key={index}
                style={styles.colorPaletteCard}
                onPress={() => handleColorPaletteSelect(palette)}
                activeOpacity={0.8}
              >
                <Text style={styles.paletteName}>{palette.name}</Text>
                <View style={styles.paletteColors}>
                  {palette.colors.map((color, colorIndex) => (
                    <View 
                      key={colorIndex} 
                      style={[styles.paletteColorDot, { backgroundColor: color }]}
                    />
                  ))}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </View>
  );

  const renderOrderDetails = () => {
    const totalPrice = calculateTotalPrice();

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="receipt-long" size={24} color={ModernDesignSystem.colors.primary[500]} />
          <Text style={styles.sectionTitle}>Order Details</Text>
        </View>
        
        <View style={styles.formContainer}>
          {/* Quantity and Dimensions */}
          <View style={styles.formRow}>
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Quantity</Text>
              <TextInput
                style={styles.textInput}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="numeric"
                placeholder="1"
                placeholderTextColor={ModernDesignSystem.colors.neutral[400]}
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Dimensions (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={dimensions}
                onChangeText={setDimensions}
                placeholder="e.g., 2m x 1.5m"
                placeholderTextColor={ModernDesignSystem.colors.neutral[400]}
              />
            </View>
          </View>
          
          {/* Specifications */}
          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Special Instructions</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={specifications}
              onChangeText={setSpecifications}
              placeholder="Any special requirements or additional details..."
              placeholderTextColor={ModernDesignSystem.colors.neutral[400]}
              multiline
              numberOfLines={4}
            />
          </View>
          
          {/* Order Summary */}
          <View style={styles.summarySection}>
            <LinearGradient
              colors={[ModernDesignSystem.colors.primary[50], '#f8fafc']}
              style={styles.summaryCard}
            >
              <View style={styles.summaryHeader}>
                <MaterialIcons name="summarize" size={24} color={ModernDesignSystem.colors.primary[600]} />
                <Text style={styles.summaryTitle}>Order Summary</Text>
              </View>
              
              <View style={styles.summaryContent}>
                {selectedPattern && (
                  <>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Pattern:</Text>
                      <Text style={styles.summaryValue}>{selectedPattern.name}</Text>
                    </View>
                    
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Difficulty:</Text>
                      <View style={[
                        styles.difficultyBadgeSmall,
                        selectedPattern.difficulty === 'Easy' && styles.difficultyEasy,
                        selectedPattern.difficulty === 'Medium' && styles.difficultyMedium,
                        selectedPattern.difficulty === 'Hard' && styles.difficultyHard,
                      ]}>
                        <Text style={styles.difficultyTextSmall}>
                          {selectedPattern.difficulty}
                        </Text>
                      </View>
                    </View>
                    
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Est. Time:</Text>
                      <Text style={styles.summaryValue}>{selectedPattern.estimatedTime}</Text>
                    </View>
                  </>
                )}
                
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Quantity:</Text>
                  <Text style={styles.summaryValue}>{quantity}</Text>
                </View>
                
                {selectedColors.length > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Colors:</Text>
                    <View style={styles.summaryColors}>
                      {selectedColors.map((color, index) => (
                        <View 
                          key={index} 
                          style={[styles.summaryColorDot, { backgroundColor: color }]}
                        />
                      ))}
                    </View>
                  </View>
                )}
                
                {dimensions && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Dimensions:</Text>
                    <Text style={styles.summaryValue}>{dimensions}</Text>
                  </View>
                )}
                
                <View style={[styles.summaryRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total Price:</Text>
                  <Text style={styles.totalValue}>₱{totalPrice.toLocaleString()}</Text>
                </View>
              </View>
            </LinearGradient>
          </View>
        </View>
      </View>
    );
  };

  const renderStepIndicator = () => (
    <View style={styles.stepContainer}>
      <View style={styles.progressBarContainer}>
        <Animated.View 
          style={[
            styles.progressBar,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%']
              })
            }
          ]}
        />
      </View>
      <View style={styles.stepIndicator}>
        {['Pattern', 'Colors', 'Details'].map((step, index) => (
          <TouchableOpacity
            key={index}
            style={styles.step}
            onPress={() => setCurrentStep(index + 1)}
            activeOpacity={0.7}
            disabled={index === 2 && !selectedPattern}
          >
            <View style={[
              styles.stepCircleContainer,
              currentStep > index + 1 && styles.stepCircleContainerCompleted,
              currentStep === index + 1 && styles.stepCircleContainerActive
            ]}>
              <Animated.View style={[
                styles.stepCircle,
                currentStep > index + 1 && styles.stepCircleCompleted,
                currentStep === index + 1 && styles.stepCircleActive
              ]}>
                <Text style={[
                  styles.stepNumberText,
                  currentStep > index + 1 && styles.stepNumberTextCompleted,
                  currentStep === index + 1 && styles.stepNumberTextActive
                ]}>
                  {currentStep > index + 1 ? (
                    <Ionicons name="checkmark" size={16} color="white" />
                  ) : (
                    index + 1
                  )}
                </Text>
              </Animated.View>
            </View>
            <Text style={[
              styles.stepTitle,
              currentStep >= index + 1 && styles.stepTitleActive
            ]}>
              {step}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.gradientBackground}>
          {/* Header */}
          <Animated.View 
            style={[
              styles.header,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}
          >
            <View style={styles.headerContent}>
              <TouchableOpacity 
                style={styles.backButtonHeader}
                onPress={() => onNavigate && onNavigate('back')}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-back" size={24} color="#1e293b" />
              </TouchableOpacity>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>Custom Yakan Pattern</Text>
                <Text style={styles.headerSubtitle}>Design your traditional masterpiece</Text>
              </View>
              <View style={styles.stepCounter}>
                <Text style={styles.stepCounterText}>Step {currentStep} of 3</Text>
              </View>
            </View>
          </Animated.View>

          {/* Main Content */}
          <ScrollView 
            style={styles.content} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {renderStepIndicator()}
            
            {currentStep === 1 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons name="pattern" size={24} color={ModernDesignSystem.colors.primary[500]} />
                  <Text style={styles.sectionTitle}>Select Yakan Pattern</Text>
                </View>
                <Text style={styles.sectionSubtitle}>
                  Choose from our traditional Yakan weaving patterns. Each pattern has cultural significance.
                </Text>
                
                <View style={styles.patternsGrid}>
                  {yakanPatterns.map(pattern => renderPatternCard(pattern))}
                </View>
              </View>
            )}
            
            {currentStep === 2 && renderColorSelection()}
            {currentStep === 3 && renderOrderDetails()}
            
            <View style={styles.bottomSpacer} />
          </ScrollView>

          {/* Navigation */}
          <View style={styles.navigation}>
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={styles.navigationGradient}
            >
              <View style={styles.navButtonsContainer}>
                {/* Test button for debugging */}
                <TouchableOpacity
                  style={styles.testButton}
                  onPress={handleTestApiCall}
                  activeOpacity={0.7}
                >
                  <Ionicons name="bug-outline" size={18} color="white" />
                  <Text style={styles.testButtonText}>Test API</Text>
                </TouchableOpacity>
                
                {currentStep > 1 && (
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => setCurrentStep(currentStep - 1)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="arrow-back" size={18} color={ModernDesignSystem.colors.neutral[700]} />
                    <Text style={styles.backButtonText}>Back</Text>
                  </TouchableOpacity>
                )}
                
                {currentStep < 3 ? (
                  <TouchableOpacity
                    style={[
                      styles.nextButton,
                      (!selectedPattern && currentStep === 1) && styles.nextButtonDisabled
                    ]}
                    onPress={() => setCurrentStep(currentStep + 1)}
                    disabled={!selectedPattern && currentStep === 1}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.nextButtonText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={18} color="white" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    {loading ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle-outline" size={18} color="white" />
                        <Text style={styles.submitButtonText}>Create Order</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </LinearGradient>
          </View>

          {renderPatternDetailModal()}
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  gradientBackground: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButtonHeader: {
    padding: 8,
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: ModernDesignSystem.colors.neutral[900],
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  stepCounter: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  stepCounterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  stepContainer: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    marginBottom: 24,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: ModernDesignSystem.colors.primary[500],
    borderRadius: 2,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  step: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircleContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepCircleContainerActive: {
    backgroundColor: ModernDesignSystem.colors.primary[100],
  },
  stepCircleContainerCompleted: {
    backgroundColor: '#10b981',
  },
  stepCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleActive: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
  },
  stepCircleCompleted: {
    backgroundColor: '#10b981',
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#475569',
  },
  stepNumberTextActive: {
    color: 'white',
  },
  stepNumberTextCompleted: {
    color: 'white',
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
    textAlign: 'center',
  },
  stepTitleActive: {
    color: ModernDesignSystem.colors.primary[600],
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginLeft: 12,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 24,
    lineHeight: 20,
  },
  patternsGrid: {
    gap: 16,
  },
  patternCardWrapper: {
    width: '100%',
  },
  patternCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  patternCardSelected: {
    shadowColor: ModernDesignSystem.colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  patternGradient: {
    padding: 20,
  },
  patternCardContent: {
    position: 'relative',
  },
  patternHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  patternIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.primary[100],
  },
  patternIconContainerSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  patternInfo: {
    flex: 1,
  },
  patternName: {
    fontSize: 18,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: 6,
  },
  patternNameSelected: {
    color: 'white',
  },
  patternMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 60,
    alignItems: 'center',
  },
  difficultyEasy: {
    backgroundColor: '#10b98120',
  },
  difficultyMedium: {
    backgroundColor: '#f59e0b20',
  },
  difficultyHard: {
    backgroundColor: '#ef444420',
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  difficultyTextSmall: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  difficultyBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    minWidth: 50,
    alignItems: 'center',
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
    marginLeft: 4,
  },
  timeTextSelected: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  patternDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 12,
  },
  patternDescriptionSelected: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  colorPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  moreColors: {
    fontSize: 12,
    color: '#94a3b8',
    marginLeft: 4,
  },
  moreColorsSelected: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  patternFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  patternPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: ModernDesignSystem.colors.primary[500],
  },
  patternPriceSelected: {
    color: 'white',
  },
  detailButton: {
    padding: 6,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  colorSelectionContent: {
    gap: 24,
  },
  selectedColorsContainer: {
    gap: 12,
  },
  selectedColorsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
  },
  selectedColorsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  selectedColorChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  addColorButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.primary[200],
    borderStyle: 'dashed',
  },
  colorPalettesSection: {
    gap: 12,
  },
  colorPalettesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
  },
  palettesScroll: {
    marginHorizontal: -24,
    paddingHorizontal: 24,
  },
  colorPaletteCard: {
    width: 150,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  paletteName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  paletteColors: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  paletteColorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  formContainer: {
    gap: 20,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formGroup: {
    flex: 1,
    gap: 8,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: '#ffffff',
    color: '#1e293b',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  summarySection: {
    marginTop: 24,
  },
  summaryCard: {
    borderRadius: 20,
    padding: 20,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginLeft: 12,
  },
  summaryContent: {
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '600',
  },
  summaryColors: {
    flexDirection: 'row',
    gap: 6,
  },
  summaryColorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  totalRow: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '800',
    color: ModernDesignSystem.colors.primary[600],
  },
  navigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  navigationGradient: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  navButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f59e0b',
    gap: 6,
  },
  testButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    gap: 8,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: ModernDesignSystem.colors.primary[500],
    gap: 8,
    shadowColor: ModernDesignSystem.colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  nextButtonDisabled: {
    backgroundColor: '#cbd5e1',
    shadowColor: '#cbd5e1',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#10b981',
    gap: 8,
    flex: 1,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  bottomSpacer: {
    height: 120,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 24,
    overflow: 'hidden',
    maxHeight: height * 0.8,
  },
  modalHeader: {
    padding: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 24,
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
  },
  modalText: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 22,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  detailItem: {
    flex: 1,
    minWidth: 100,
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '700',
  },
  modalColors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalColorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
    gap: 8,
  },
  modalColorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  modalColorCode: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  selectPatternButton: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  selectPatternButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});

export default CustomOrderCreateScreen;