import { StyleSheet, Dimensions, Platform, type ViewStyle, type TextStyle } from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Modern Design System - Advanced UI/UX Standards
export const ModernDesignSystem = {
  // Enhanced Color Palette (Yakan-ecommerce inspired)
  colors: {
    // Brand Colors - Red theme from yakan-ecommerce
    primary: {
      50: '#FEF2F2',
      100: '#FEE2E2',
      200: '#FECACA',
      300: '#FCA5A5',
      400: '#F87171',
      500: '#FF0000', // Primary brand (bright red for testing)
      600: '#B91C1C',
      700: '#991B1B',
      800: '#7F1D1D',
      900: '#880900',
    },
    accent: {
      50: '#EBF8FF',
      100: '#BEE3F8',
      200: '#90CDF4',
      300: '#63B3ED',
      400: '#4299E1',
      500: '#3182CE', // Accent blue
      600: '#2C5282',
      700: '#2A4E7C',
      800: '#2C4E7C',
      900: '#2A4E7C',
    },
    neutral: {
      0: '#FFFFFF',
      50: '#F7FAFC',
      100: '#EDF2F7',
      200: '#E2E8F0',
      300: '#CBD5E0',
      400: '#A0AEC0',
      500: '#718096',
      600: '#4A5568',
      700: '#2D3748',
      800: '#1A202C',
      900: '#171923',
      950: '#0A0E1A',
    },
    semantic: {
      success: {
        50: '#F0FFF4',
        100: '#C6F6D5',
        200: '#9AE6B4',
        300: '#68D391',
        400: '#48BB78',
        500: '#38A169',
        600: '#2F855A',
        700: '#276749',
        800: '#22543D',
        900: '#1C4532',
      },
      warning: {
        50: '#FFFBEB',
        100: '#FEF3C7',
        200: '#FDE68A',
        300: '#FCD34D',
        400: '#FBBF24',
        500: '#F59E0B',
        600: '#D97706',
        700: '#B45309',
        800: '#92400E',
        900: '#78350F',
      },
      error: {
        50: '#FFF5F5',
        100: '#FED7D7',
        200: '#FEB2B2',
        300: '#FC8181',
        400: '#F56565',
        500: '#E53E3E',
        600: '#C53030',
        700: '#9B2C2C',
        800: '#742A2A',
        900: '#5B1B1B',
      },
      info: {
        50: '#EBF8FF',
        100: '#BEE3F8',
        200: '#90CDF4',
        300: '#63B3ED',
        400: '#4299E1',
        500: '#3182CE',
        600: '#2C5282',
        700: '#2A4E7C',
        800: '#2C4E7C',
        900: '#2A4E7C',
      },
    },
    // Gradient colors for modern effects
    gradients: {
      primary: ['#DC2626', '#DC2626', '#DC2626'],
      hero: ['#DC2626', '#B91C1C', '#991B1B'],
      card: ['#FEFEFE', '#F9FAFB'],
      dark: ['#1F2937', '#374151'],
      light: ['#FEF2F2', '#FEE2E2'],
    },
    surface: {
      default: '#FFFFFF',
      elevated: '#F7FAFC',
      overlay: 'rgba(0, 0, 0, 0.5)',
      glass: 'rgba(255, 255, 255, 0.9)',
      glassDark: 'rgba(0, 0, 0, 0.8)',
      background: '#F7FAFC',
    },
    // Text colors for convenience
    text: {
      primary: '#1A202C',
      secondary: '#4A5568',
      muted: '#718096',
      textSecondary: '#4A5568',
    },
  },

  // Advanced Spacing System
  spacing: {
    0: 0,
    1: 2,
    2: 4,
    3: 6,
    4: 8,
    5: 10,
    6: 12,
    8: 16,
    10: 20,
    12: 24,
    14: 28,
    16: 32,
    20: 40,
    24: 48,
    28: 56,
    32: 64,
    36: 72,
    40: 80,
    44: 88,
    48: 96,
    52: 104,
    56: 112,
    60: 120,
    64: 128,
    72: 144,
    80: 160,
    96: 192,
  },

  // Enhanced Border Radius
  borderRadius: {
    none: 0,
    xs: 2,
    sm: 4,
    md: 6,
    lg: 8,
    xl: 12,
    '2xl': 16,
    '3xl': 20,
    '4xl': 24,
    full: 9999,
  },

  // Enhanced Shadows (inspired by yakan-ecommerce)
  shadows: {
    xs: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 5,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 20,
      elevation: 10,
    },
    xl: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.25,
      shadowRadius: 30,
      elevation: 15,
    },
    '2xl': {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 25 },
      shadowOpacity: 0.3,
      shadowRadius: 35,
      elevation: 20,
    },
    colored: {
      primary: Platform.select({
        ios: {
          shadowColor: '#E53E3E',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
        } as ViewStyle,
        android: {
          elevation: 8,
          backgroundColor: 'transparent',
        } as ViewStyle,
        web: {
          boxShadow: '0px 4px 8px rgba(229, 62, 62, 0.3)',
        } as ViewStyle,
        default: {
          shadowColor: '#E53E3E',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
        } as ViewStyle,
      }),
    },
  },

  // Typography System
  typography: {
    fontFamily: {
      sans: 'System',
      serif: 'Georgia',
      mono: 'Monaco',
      medium: 'System',
    },
    fontSize: {
      xs: 12,
      sm: 14,
      base: 16,
      lg: 18,
      xl: 20,
      '2xl': 24,
      '3xl': 30,
      '4xl': 36,
      '5xl': 48,
      '6xl': 60,
      '7xl': 72,
      '8xl': 96,
      '9xl': 128,
    },
    fontWeight: {
      thin: '100',
      extralight: '200',
      light: '300',
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
      extrabold: '800',
      black: '900',
    },
    lineHeight: {
      tight: 1.25,
      snug: 1.375,
      normal: 1.5,
      relaxed: 1.625,
      loose: 2,
    },
    letterSpacing: {
      tighter: -0.05,
      tight: -0.025,
      normal: 0,
      wide: 0.025,
      wider: 0.05,
      widest: 0.1,
    },
  },

  // Animation System
  animation: {
    duration: {
      fast: 150,
      normal: 300,
      slow: 500,
      slower: 750,
    },
    easing: {
      ease: 'ease',
      easeIn: 'ease-in',
      easeOut: 'ease-out',
      easeInOut: 'ease-in-out',
      linear: 'linear',
    },
  },

  // Layout System
  layout: {
    container: {
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      '2xl': 1536,
    },
    sidebar: {
      width: 280,
      collapsedWidth: 80,
    },
    header: {
      height: 64,
    },
  },

  // Z-Index System
  zIndex: {
    hide: -1,
    auto: 'auto',
    base: 0,
    docked: 10,
    dropdown: 1000,
    sticky: 1100,
    banner: 1200,
    overlay: 1300,
    modal: 1400,
    popover: 1500,
    skipLink: 1600,
    toast: 1700,
    tooltip: 1800,
  },

  // Breakpoints
  breakpoints: {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1400,
  },
};

// Pre-computed styles for common patterns
export const ModernStyles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.neutral[100], // Changed from neutral[50] to be more visible
  },
  containerDark: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.neutral[900],
  },
  safeContainer: {
    flex: 1,
    backgroundColor: ModernDesignSystem.colors.neutral[50],
    paddingTop: Platform.OS === 'ios' ? 44 : 0,
  },

  // Card styles
  card: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    padding: ModernDesignSystem.spacing[16],
    ...ModernDesignSystem.shadows.md,
  },
  cardElevated: {
    backgroundColor: ModernDesignSystem.colors.surface.elevated,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[20],
    ...ModernDesignSystem.shadows.lg,
  },
  cardGlass: {
    backgroundColor: ModernDesignSystem.colors.surface.glass,
    borderRadius: ModernDesignSystem.borderRadius.xl,
    padding: ModernDesignSystem.spacing[20],
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.md,
  },

  // Button styles
  button: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    paddingVertical: ModernDesignSystem.spacing[12],
    paddingHorizontal: ModernDesignSystem.spacing[20],
    alignItems: 'center',
    justifyContent: 'center',
    ...ModernDesignSystem.shadows.md,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderRadius: ModernDesignSystem.borderRadius.lg,
    paddingVertical: ModernDesignSystem.spacing[12],
    paddingHorizontal: ModernDesignSystem.spacing[20],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: ModernDesignSystem.colors.primary[500],
  },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderRadius: ModernDesignSystem.borderRadius.lg,
    paddingVertical: ModernDesignSystem.spacing[12],
    paddingHorizontal: ModernDesignSystem.spacing[20],
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: ModernDesignSystem.colors.neutral[300],
    borderRadius: ModernDesignSystem.borderRadius.lg,
    paddingVertical: ModernDesignSystem.spacing[12],
    paddingHorizontal: ModernDesignSystem.spacing[20],
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Input styles
  input: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderRadius: ModernDesignSystem.borderRadius.lg,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[300],
    paddingVertical: ModernDesignSystem.spacing[12],
    paddingHorizontal: ModernDesignSystem.spacing[16],
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
  },
  inputFocused: {
    borderColor: ModernDesignSystem.colors.primary[500],
    borderWidth: 2,
    ...ModernDesignSystem.shadows.colored.primary,
  },
  inputError: {
    borderColor: ModernDesignSystem.colors.semantic.error[500],
    borderWidth: 2,
  },

  // Text styles
  text: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },
  textLight: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[600],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },
  textMuted: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[500],
    fontFamily: ModernDesignSystem.typography.fontFamily.sans,
  },

  // Header styles
  header: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[16],
    paddingVertical: ModernDesignSystem.spacing[12],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  headerElevated: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[16],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.md,
  },

  // Navigation styles
  navigation: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    borderTopWidth: 1,
    borderTopColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  navigationItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: ModernDesignSystem.spacing[8],
  },
  navigationItemActive: {
    backgroundColor: ModernDesignSystem.colors.primary[50],
  },

  // Utility styles
  flex1: { flex: 1 },
  flexRow: { flexDirection: 'row' },
  flexCol: { flexDirection: 'column' },
  itemsCenter: { alignItems: 'center' },
  justifyCenter: { justifyContent: 'center' },
  justifyBetween: { justifyContent: 'space-between' },
  wFull: { width: '100%' },
  hFull: { height: '100%' },
});

// Helper functions for dynamic styling
export const createDynamicStyle = (base: any, overrides: any) => ({ ...base, ...overrides });
export const getColor = (colorPath: string) => {
  const paths = colorPath.split('.');
  let color: any = ModernDesignSystem.colors;
  for (const path of paths) {
    color = color[path];
  }
  return color;
};
export const getSpacing = (size: number | string) => {
  if (typeof size === 'number') return size;
  return ModernDesignSystem.spacing[size as unknown as keyof typeof ModernDesignSystem.spacing] || 0;
};
export const getShadow = (shadowName: string) => ModernDesignSystem.shadows[shadowName as unknown as keyof typeof ModernDesignSystem.shadows] || {};

export default ModernDesignSystem;
