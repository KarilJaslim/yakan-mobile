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
} from 'react-native';
import { Colors } from '../theme/Colors';
import { Typography } from '../theme/Typography';
import { Spacing, BorderRadius, Shadows } from '../theme/Spacing';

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
    items.reduce((acc, item) => {
      acc[item.key] = new Animated.Value(item.key === activeTab ? 1 : 0);
      return acc;
    }, {} as Record<string, Animated.Value>)
  );

  const indicatorPosition = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    // Animate indicator position
    const activeIndex = items.findIndex(item => item.key === activeTab);
    const tabWidth = screenWidth / items.length;
    const newPosition = activeIndex * tabWidth;
    
    Animated.spring(indicatorPosition, {
      toValue: newPosition,
      tension: 300,
      friction: 30,
      useNativeDriver: false,
    }).start();

    // Animate individual tabs
    items.forEach(item => {
      Animated.spring(animValues[item.key], {
        toValue: item.key === activeTab ? 1 : 0,
        tension: 300,
        friction: 30,
        useNativeDriver: false,
      }).start();
    });
  }, [activeTab]);

  const handleTabPress = (tabKey: string) => {
    if (tabKey !== activeTab) {
      onTabPress(tabKey);
    }
  };

  const renderTab = (item: NavItem, index: number) => {
    const isActive = item.key === activeTab;
    const animValue = animValues[item.key];
    const tabWidth = screenWidth / items.length;

    // Animated styles
    const iconScale = animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.2],
    });

    const iconColor = animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [Colors.neutral[500], Colors.primary[500]],
    });

    const textColor = animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [Colors.neutral[500], Colors.primary[500]],
    });

    return (
      <TouchableOpacity
        key={item.key}
        style={styles.tab}
        onPress={() => handleTabPress(item.key)}
        activeOpacity={0.7}
      >
        <View style={styles.tabContent}>
          {/* Icon */}
          <Animated.View style={[styles.iconContainer, { transform: [{ scale: iconScale }] }]}>
            <Animated.Text style={[styles.icon, { color: iconColor }]}>
              {isActive && item.activeIcon ? item.activeIcon : item.icon}
            </Animated.Text>
            {/* Cart Badge */}
            {item.key === 'cart' && cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {cartCount > 99 ? '99+' : cartCount}
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Label */}
          <Animated.Text style={[styles.label, { color: textColor }]}>
            {item.title}
          </Animated.Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Animated Indicator */}
      <Animated.View
        style={[
          styles.indicator,
          {
            transform: [{ translateX: indicatorPosition }],
            width: screenWidth / items.length,
          },
        ]}
      />

      {/* Navigation Items */}
      <View style={styles.tabsContainer}>
        {items.map((item, index) => renderTab(item, index))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: Colors.surface.default,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral[200],
    ...Shadows.lg,
  },
  tabsContainer: {
    flex: 1,
    flexDirection: 'row',
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 4,
  },
  tabContent: {
    alignItems: 'center',
    gap: 2,
  },
  iconContainer: {
    position: 'relative',
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 22,
    textAlign: 'center',
  },
  label: {
    ...Typography.caption,
    fontSize: screenWidth < 375 ? 9 : 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  indicator: {
    position: 'absolute',
    top: 0,
    height: 3,
    backgroundColor: Colors.primary[500],
    borderRadius: 2,
  },
  cartBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: Colors.ecommerce.discount,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: Colors.surface.default,
  },
  cartBadgeText: {
    ...Typography.badge,
    fontSize: 8,
    color: '#FFFFFF',
  },
});

export default ModernBottomNavigation;
