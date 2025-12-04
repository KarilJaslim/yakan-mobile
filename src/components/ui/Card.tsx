import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import ModernDesignSystem from '../../styles/ModernDesignSystem';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'glass';
  padding?: number;
  style?: ViewStyle;
}

const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  padding = ModernDesignSystem.spacing[16],
  style,
}) => {
  const getCardStyle = (): ViewStyle => {
    const baseStyle = {
      backgroundColor: ModernDesignSystem.colors.surface.default,
      borderRadius: ModernDesignSystem.borderRadius.lg,
      padding,
    };

    const variantStyles = {
      default: ModernDesignSystem.shadows.md,
      elevated: ModernDesignSystem.shadows.lg,
      glass: {
        backgroundColor: ModernDesignSystem.colors.surface.glass,
        borderWidth: 1,
        borderColor: ModernDesignSystem.colors.neutral[200],
        ...ModernDesignSystem.shadows.md,
      },
    };

    return {
      ...baseStyle,
      ...variantStyles[variant],
    };
  };

  return <View style={[getCardStyle(), style]}>{children}</View>;
};

export default Card;
