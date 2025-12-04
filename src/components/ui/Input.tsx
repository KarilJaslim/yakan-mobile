import React from 'react';
import { TextInput, TextInputProps, StyleSheet, ViewStyle, TextStyle, Platform } from 'react-native';
import ModernDesignSystem from '../../styles/ModernDesignSystem';

interface InputProps extends TextInputProps {
  error?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Input: React.FC<InputProps> = ({
  error = false,
  disabled = false,
  style,
  leftIcon,
  rightIcon,
  ...props
}) => {
  const getInputStyle = (): TextStyle => {
    const baseStyle = {
      backgroundColor: ModernDesignSystem.colors.surface.default,
      borderRadius: ModernDesignSystem.borderRadius.lg,
      borderWidth: 1,
      paddingVertical: ModernDesignSystem.spacing[12],
      paddingHorizontal: ModernDesignSystem.spacing[16],
      fontSize: ModernDesignSystem.typography.fontSize.base,
      color: '#000000', // Explicit black color for better visibility
      fontFamily: Platform.OS === 'ios' ? 'Arial' : 'Roboto', // Use standard fonts
    };

    if (error) {
      return {
        ...baseStyle,
        borderColor: ModernDesignSystem.colors.semantic.error[500],
        borderWidth: 2,
      };
    }

    if (disabled) {
      return {
        ...baseStyle,
        backgroundColor: ModernDesignSystem.colors.neutral[100],
        color: ModernDesignSystem.colors.neutral[500],
      };
    }

    return {
      ...baseStyle,
      borderColor: ModernDesignSystem.colors.neutral[300],
    };
  };

  return (
    <TextInput
      style={[getInputStyle(), style]}
      placeholderTextColor={ModernDesignSystem.colors.neutral[500]}
      editable={!disabled}
      {...props}
    />
  );
};

export default Input;
