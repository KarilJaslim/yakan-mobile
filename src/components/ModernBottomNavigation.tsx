/**
 * Modern E-Commerce Bottom Navigation
 * Inspired by Instagram Shopping, Amazon, and modern commerce apps
 */

import React, { useState, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';

const { width: screenWidth } = Dimensions.get('window');

interface NavItem {
  key: string;
  title: string;
  icon: string;
  activeIcon?: string;
}

interface ModernBottomNavigationProps {
  activeTab: string;
  onTabPress: (tabKey: string) => void;
  items: NavItem[];
  cartCount?: number;
}

const ModernBottomNavigation: React.FC<ModernBottomNavigationProps> = ({
  activeTab,
  onTabPress,
  items,
  cartCount = 0,
}) => {
  const [animValues] = useState(
    (items || []).reduce((acc, item) => {
      acc[item.key] = new Animated.Value(item.key === activeTab ? 1 : 0);
      return acc;
    }, {} as Record<string, Animated.Value>)
  );

  const indicatorPosition = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (!items || items.length === 0) return;
    
    // Animate indicator position with smooth spring
    const activeIndex = items.findIndex(item => item.key === activeTab);
    const tabWidth = screenWidth / items.length;
    const newPosition = activeIndex * tabWidth;
    
    Animated.spring(indicatorPosition, {
      toValue: newPosition,
      tension: 200, // Reduced tension for smoother animation
      friction: 25, // Adjusted friction
      useNativeDriver: false,
    }).start();

    // Animate individual tabs with staggered timing
    items.forEach((item, index) => {
      const delay = index * 50; // Stagger animation
      Animated.spring(animValues[item.key], {
        toValue: item.key === activeTab ? 1 : 0,
        tension: 300,
        friction: 30,
        delay,
        useNativeDriver: false,
      }).start();
    });
  }, [activeTab]);

  const handleTabPress = (tabKey: string) => {
    if (tabKey !== activeTab) {
      // Add haptic feedback if available
      if (Platform.OS === 'ios') {
        // Haptic feedback could be added here
      }
      onTabPress(tabKey);
    }
  };

  const renderTab = (item: NavItem, index: number) => {
    if (!items || items.length === 0) return null;
    
    const isActive = item.key === activeTab;
    const animValue = animValues[item.key];
    const tabWidth = screenWidth / items.length;

    // Animated styles
    const iconScale = animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.15], // Slightly more pronounced scale
    });

    const iconColor = animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [ModernDesignSystem.colors.neutral[500], ModernDesignSystem.colors.primary[500]],
    });

    const textColor = animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [ModernDesignSystem.colors.neutral[500], ModernDesignSystem.colors.primary[500]],
    });

    return (
      <TouchableOpacity
        key={item.key}
        style={[ModernStyles.navigation, { height: 80, paddingTop: ModernDesignSystem.spacing[8] }]}
        onPress={() => handleTabPress(item.key)}
        activeOpacity={0.7}
      >
        <View style={[ModernStyles.navigationItem, { gap: ModernDesignSystem.spacing[2], minHeight: 60 }]}>
          {/* Icon */}
          <Animated.View style={[{ position: 'relative', width: 24, height: 24, justifyContent: 'center', alignItems: 'center' }, { transform: [{ scale: iconScale }] }]}>
            <Animated.Text style={[{ fontSize: 22, textAlign: 'center' }, { color: iconColor }]}>
              {isActive && item.activeIcon ? item.activeIcon : item.icon}
            </Animated.Text>
            {/* Cart Badge */}
            {item.key === 'cart' && cartCount > 0 && (
              <View style={[{ position: 'absolute', top: -6, right: -6, backgroundColor: ModernDesignSystem.colors.semantic.error[500], borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: ModernDesignSystem.spacing[4], borderWidth: 2, borderColor: ModernDesignSystem.colors.surface.default }]}>
                <Text style={[{ fontSize: ModernDesignSystem.typography.fontSize.xs, fontWeight: '600', color: '#FFFFFF' }]}>
                  {cartCount > 99 ? '99+' : cartCount}
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Label */}
          <Animated.Text style={[{ fontSize: screenWidth < 375 ? ModernDesignSystem.typography.fontSize.xs : ModernDesignSystem.typography.fontSize.sm, fontWeight: '600', textAlign: 'center', marginTop: ModernDesignSystem.spacing[2] }, { color: textColor }]}>
            {item.title}
          </Animated.Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[ModernStyles.navigation, { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80 }]}>
      {/* Animated Indicator */}
      {items && items.length > 0 && (
        <Animated.View
          style={[{ position: 'absolute', top: 0, height: 3, backgroundColor: ModernDesignSystem.colors.primary[500], borderRadius: ModernDesignSystem.borderRadius.xs },
            {
              transform: [{ translateX: indicatorPosition }],
              width: screenWidth / items.length,
            },
          ]}
        />
      )}

      {/* Navigation Items */}
      <View style={[{ flex: 1, flexDirection: 'row', paddingTop: ModernDesignSystem.spacing[8] }]}>
        {(items || []).map((item, index) => renderTab(item, index))}
      </View>
    </View>
  );
};

export default ModernBottomNavigation;
