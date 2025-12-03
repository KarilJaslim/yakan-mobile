/**
 * Modern E-Commerce Typography System
 * Inspired by Amazon, Shopify, and modern commerce apps
 */

export const Typography = {
  // Headings (Amazon-style hierarchy)
  h1: {
    fontSize: 32,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
    lineHeight: 40,
    color: '#171717',
  },
  h2: {
    fontSize: 24,
    fontWeight: '700' as const,
    letterSpacing: -0.25,
    lineHeight: 32,
    color: '#171717',
  },
  h3: {
    fontSize: 20,
    fontWeight: '600' as const,
    letterSpacing: 0,
    lineHeight: 28,
    color: '#171717',
  },
  h4: {
    fontSize: 18,
    fontWeight: '600' as const,
    letterSpacing: 0,
    lineHeight: 24,
    color: '#171717',
  },

  // Body Text (Shopify-inspired readability)
  body1: {
    fontSize: 16,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 24,
    color: '#404040',
  },
  body2: {
    fontSize: 14,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 20,
    color: '#525252',
  },
  body3: {
    fontSize: 12,
    fontWeight: '400' as const,
    letterSpacing: 0.25,
    lineHeight: 16,
    color: '#737373',
  },

  // E-Commerce Specific Typography
  price: {
    fontSize: 20,
    fontWeight: '800' as const,
    letterSpacing: -0.25,
    lineHeight: 24,
    color: '#171717',
  },
  discountPrice: {
    fontSize: 16,
    fontWeight: '500' as const,
    letterSpacing: 0,
    lineHeight: 20,
    color: '#737373',
    textDecorationLine: 'line-through' as const,
  },
  badge: {
    fontSize: 10,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
    lineHeight: 12,
    color: '#FFFFFF',
  },
  button: {
    fontSize: 16,
    fontWeight: '600' as const,
    letterSpacing: 0.25,
    lineHeight: 20,
    color: '#FFFFFF',
  },
  caption: {
    fontSize: 11,
    fontWeight: '500' as const,
    letterSpacing: 0.25,
    lineHeight: 14,
    color: '#737373',
  },

  // Navigation Typography
  navLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    letterSpacing: 0.5,
    lineHeight: 16,
    color: '#525252',
  },
  navLabelActive: {
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
    lineHeight: 16,
    color: '#F97316',
  },
};

// Font families for modern e-commerce look
export const FontFamilies = {
  primary: 'Inter', // Modern, clean font like Shopify
  heading: 'Inter', // Bold, impactful like Amazon
  body: 'Inter', // Readable like modern commerce apps
  mono: 'SF Mono', // For codes and prices
};

// Text presets for quick usage
export const TextPresets = {
  // Product card typography
  productName: Typography.h4,
  productPrice: Typography.price,
  productDescription: Typography.body3,
  productBadge: Typography.badge,

  // Button typography
  buttonText: Typography.button,
  linkText: {
    ...Typography.body2,
    color: '#F97316',
    fontWeight: '600',
  },

  // Header typography
  headerTitle: Typography.h2,
  headerSubtitle: Typography.body2,

  // Form typography
  inputLabel: Typography.body2,
  inputText: Typography.body1,
  errorText: {
    ...Typography.body3,
    color: '#EF4444',
  },
};
