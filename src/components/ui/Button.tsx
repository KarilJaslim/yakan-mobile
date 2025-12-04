import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import ModernDesignSystem from '../../styles/ModernDesignSystem';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'disabled';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
}) => {
  const getButtonStyle = (): ViewStyle => {
    const baseStyle = {
      borderRadius: ModernDesignSystem.borderRadius.lg,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    };

    const sizeStyles = {
      sm: {
        paddingVertical: ModernDesignSystem.spacing[8],
        paddingHorizontal: ModernDesignSystem.spacing[16],
      },
      md: {
        paddingVertical: ModernDesignSystem.spacing[12],
        paddingHorizontal: ModernDesignSystem.spacing[20],
      },
      lg: {
        paddingVertical: ModernDesignSystem.spacing[16],
        paddingHorizontal: ModernDesignSystem.spacing[24],
      },
    };

    const variantStyles = {
      primary: {
        backgroundColor: ModernDesignSystem.colors.primary[500],
        ...ModernDesignSystem.shadows.md,
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: ModernDesignSystem.colors.primary[500],
      },
      ghost: {
        backgroundColor: 'transparent',
      },
      disabled: {
        backgroundColor: ModernDesignSystem.colors.neutral[300],
      },
    };

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[disabled ? 'disabled' : variant],
    };
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle = {
      fontFamily: ModernDesignSystem.typography.fontFamily.sans,
      fontWeight: ModernDesignSystem.typography.fontWeight.semibold,
    };

    const sizeStyles = {
      sm: { fontSize: ModernDesignSystem.typography.fontSize.sm },
      md: { fontSize: ModernDesignSystem.typography.fontSize.base },
      lg: { fontSize: ModernDesignSystem.typography.fontSize.lg },
    };

    const variantStyles = {
      primary: { color: '#FFFFFF' },
      outline: { color: ModernDesignSystem.colors.primary[500] },
      ghost: { color: ModernDesignSystem.colors.primary[500] },
      disabled: { color: ModernDesignSystem.colors.neutral[500] },
    };

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[disabled ? 'disabled' : variant],
    };
  };

  return (
    <TouchableOpacity
      style={[getButtonStyle(), style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator 
          color={variant === 'primary' ? '#FFFFFF' : ModernDesignSystem.colors.primary[500]} 
          size="small" 
        />
      ) : (
        <Text style={[getTextStyle(), textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

export default Button;
