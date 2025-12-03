/**
 * Modern E-Commerce Design System
 * Inspired by Amazon, Shopify, Instagram Shopping, and modern commerce apps
 */

export const Colors = {
  // Primary Brand Colors (Amazon-inspired orange with modern twist)
  primary: {
    50: '#FFF7ED',
    100: '#FFEDD5', 
    200: '#FED7AA',
    300: '#FDBA74',
    400: '#FB923C',
    500: '#F97316', // Primary brand color
    600: '#EA580C',
    700: '#C2410C',
    800: '#9A3412',
    900: '#7C2D12',
  },

  // Accent Colors (Shopify-inspired)
  accent: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E', // Success green
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
  },

  // Neutral Grays (Modern e-commerce standard)
  neutral: {
    0: '#FFFFFF',
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#E5E5E5',
    300: '#D4D4D4',
    400: '#A3A3A3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
    950: '#0A0A0A',
  },

  // Semantic Colors
  semantic: {
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },

  // E-Commerce Specific Colors
  ecommerce: {
    discount: '#DC2626', // Red for discounts
    badge: '#FBBF24', // Gold for badges
    premium: '#8B5CF6', // Purple for premium
    flash: '#EC4899', // Pink for flash sales
  },

  // Surface Colors (Card backgrounds, etc.)
  surface: {
    default: '#FFFFFF',
    elevated: '#FAFAFA',
    overlay: 'rgba(0, 0, 0, 0.5)',
    glass: 'rgba(255, 255, 255, 0.8)',
  },

  // Shadow Colors (Modern depth)
  shadow: {
    light: 'rgba(0, 0, 0, 0.05)',
    medium: 'rgba(0, 0, 0, 0.1)',
    dark: 'rgba(0, 0, 0, 0.15)',
    colored: 'rgba(249, 115, 22, 0.15)', // Brand-colored shadow
  },

  // Gradient Presets (Instagram-inspired)
  gradients: {
    primary: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
    success: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
    sunset: 'linear-gradient(135deg, #F97316 0%, #EC4899 100%)',
    ocean: 'linear-gradient(135deg, #3B82F6 0%, #06B6D4 100%)',
    premium: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)',
  }
};

// Quick access colors for common usage
export const primary = Colors.primary[500];
export const accent = Colors.accent[500];
export const background = Colors.neutral[50];
export const surface = Colors.surface.default;
export const text = Colors.neutral[900];
export const textSecondary = Colors.neutral[600];
