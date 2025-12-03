/**
 * Modern E-Commerce Spacing System
 * 8-point grid system inspired by Material Design and modern commerce apps
 */

export const Spacing = {
  // Base spacing unit (8px)
  xs: 4,    // 0.5rem
  sm: 8,    // 1rem
  md: 16,   // 2rem
  lg: 24,   // 3rem
  xl: 32,   // 4rem
  xxl: 48,  // 6rem
  xxxl: 64, // 8rem

  // E-Commerce specific spacing
  productCard: {
    padding: 16,
    margin: 8,
    gap: 12,
  },
  section: {
    padding: 24,
    margin: 16,
  },
  header: {
    padding: 20,
    marginVertical: 8,
  },
  button: {
    padding: 16,
    margin: 8,
  },
  input: {
    padding: 12,
    margin: 8,
  },
};

// Border radius for modern e-commerce look
export const BorderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  full: 9999,
  
  // E-Commerce specific
  card: 12,
  button: 12,
  input: 8,
  badge: 6,
  image: 8,
};

// Shadow system for depth (Amazon/Shopify inspired)
export const Shadows = {
  none: 'none',
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  
  // E-Commerce specific shadows
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  cardHover: {
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  button: {
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
};

// Container sizes for responsive design
export const Container = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1536,
};

// Grid system for product layouts
export const Grid = {
  columns: {
    1: 1,
    2: 2,
    3: 3,
    4: 4,
  },
  gap: {
    sm: 8,
    md: 16,
    lg: 24,
  },
};
