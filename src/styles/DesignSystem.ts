import { StyleSheet, Dimensions, Platform, type ViewStyle, type TextStyle } from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Define colors first to avoid circular references
const colors = {
  primary: '#800000',        // Maroon primary brand color
  primaryDark: '#600000',     // Darker maroon shade
  primaryLight: '#A52A2A',    // Lighter maroon shade
  secondary: '#3498db',       // Secondary blue
  accent: '#f39c12',          // Accent orange
  success: '#27ae60',         // Success green
  warning: '#f39c12',         // Warning orange
  error: '#800000',           // Error maroon
  background: '#f8f9fa',     // Light background
  surface: '#ffffff',         // Card surfaces
  text: {
    primary: '#2c3e50',       // Primary text
    secondary: '#7f8c8d',      // Secondary text
    light: '#ffffff',          // White text
    muted: '#95a5a6',         // Muted text
  },
  border: {
    light: '#e9ecef',         // Light borders
    medium: '#dee2e6',        // Medium borders
    dark: '#adb5bd',          // Dark borders
  },
  shadow: 'rgba(0, 0, 0, 0.1)', // Shadow color
};

// Design System - Modern UI/UX Standards
const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

const shadows = {
  sm: Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
    } as ViewStyle,
    android: {
      elevation: 1,
      backgroundColor: 'transparent',
    } as ViewStyle,
    web: {
      boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.1)',
    } as ViewStyle,
    default: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 1,
    } as ViewStyle,
  }),
  md: Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
    } as ViewStyle,
    android: {
      elevation: 3,
      backgroundColor: 'transparent',
    } as ViewStyle,
    web: {
      boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.15)',
    } as ViewStyle,
    default: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 3,
    } as ViewStyle,
  }),
  lg: Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
    } as ViewStyle,
    android: {
      elevation: 6,
      backgroundColor: 'transparent',
    } as ViewStyle,
    web: {
      boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.2)',
    } as ViewStyle,
    default: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 6,
    } as ViewStyle,
  }),
};

export const DesignSystem = {
  // Colors
  colors,

  // Typography
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: '800' as const,
      lineHeight: 40,
    },
    h2: {
      fontSize: 24,
      fontWeight: '700' as const,
      lineHeight: 32,
    },
    h3: {
      fontSize: 20,
      fontWeight: '600' as const,
      lineHeight: 28,
    },
    h4: {
      fontSize: 18,
      fontWeight: '600' as const,
      lineHeight: 24,
    },
    body: {
      fontSize: 16,
      fontWeight: '400' as const,
      lineHeight: 24,
    },
    caption: {
      fontSize: 14,
      fontWeight: '400' as const,
      lineHeight: 20,
    },
    small: {
      fontSize: 12,
      fontWeight: '400' as const,
      lineHeight: 16,
    },
  },

  // Spacing
  spacing,

  // Border Radius
  borderRadius,

  // Shadows
  shadows,

  // Responsive breakpoints
  breakpoints: {
    small: screenWidth < 360,
    medium: screenWidth >= 360 && screenWidth < 480,
    large: screenWidth >= 480,
  },

  // Component-specific styles
  components: {
    // Button styles
    button: {
      primary: {
        backgroundColor: colors.primary,
        borderRadius: borderRadius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.md,
      },
      secondary: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border.light,
        borderRadius: borderRadius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: borderRadius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
      },
    },

    // Input styles
    input: {
      container: {
        backgroundColor: colors.surface,
        borderRadius: borderRadius.md,
        borderWidth: 1,
        borderColor: colors.border.light,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
      },
      focused: {
        borderColor: colors.primary,
        ...shadows.sm,
      },
      error: {
        borderColor: colors.error,
      },
    },

    // Card styles
    card: {
      container: {
        backgroundColor: colors.surface,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        ...shadows.md,
      },
      elevated: {
        ...shadows.lg,
      },
    },

    // Container styles
    container: {
      screen: {
        flex: 1,
        backgroundColor: colors.background,
      },
      safe: {
        flex: 1,
        backgroundColor: colors.background,
        paddingHorizontal: spacing.lg,
      },
      centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
      },
    },
  },
};

// Pre-computed styles for common use
export const Styles = StyleSheet.create({
  // Screen containers
  screen: DesignSystem.components.container.screen as ViewStyle,
  safeScreen: DesignSystem.components.container.safe as ViewStyle,
  centeredScreen: DesignSystem.components.container.centered as ViewStyle,

  // Typography
  h1: { ...DesignSystem.typography.h1, color: DesignSystem.colors.text.primary } as TextStyle,
  h2: { ...DesignSystem.typography.h2, color: DesignSystem.colors.text.primary } as TextStyle,
  h3: { ...DesignSystem.typography.h3, color: DesignSystem.colors.text.primary } as TextStyle,
  h4: { ...DesignSystem.typography.h4, color: DesignSystem.colors.text.primary } as TextStyle,
  body: { ...DesignSystem.typography.body, color: DesignSystem.colors.text.primary } as TextStyle,
  caption: { ...DesignSystem.typography.caption, color: DesignSystem.colors.text.secondary } as TextStyle,
  small: { ...DesignSystem.typography.small, color: DesignSystem.colors.text.muted } as TextStyle,

  // Buttons
  primaryButton: DesignSystem.components.button.primary as ViewStyle,
  secondaryButton: DesignSystem.components.button.secondary as ViewStyle,
  outlineButton: DesignSystem.components.button.outline as ViewStyle,

  // Inputs
  input: DesignSystem.components.input.container as ViewStyle,
  inputFocused: DesignSystem.components.input.focused as ViewStyle,
  inputError: DesignSystem.components.input.error as ViewStyle,

  // Cards
  card: DesignSystem.components.card.container as ViewStyle,
  elevatedCard: DesignSystem.components.card.elevated as ViewStyle,
});

export default DesignSystem;
