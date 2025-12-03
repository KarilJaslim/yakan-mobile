import EnvironmentManager from '../config/environment';

/**
 * Converts a relative image URL to an absolute URL
 * @param imageUrl - The image URL from the API (can be relative or absolute)
 * @returns Absolute URL for the image
 */
export const getAbsoluteImageUrl = (imageUrl: string | undefined | null): string => {
  // Return empty string if no image URL provided
  if (!imageUrl) {
    return '';
  }

  // If already an absolute URL (starts with http:// or https://), return as-is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  // Get the API base URL from environment config
  const config = EnvironmentManager.getConfig();
  const apiUrl = config.apiUrl;

  // Remove /api/v1 suffix from API URL to get the base domain
  const baseUrl = apiUrl.replace(/\/api\/v1\/?$/, '');

  // Ensure the image path starts with a slash
  const imagePath = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;

  // Combine base URL with image path
  const absoluteUrl = `${baseUrl}${imagePath}`;

  console.log('🖼️ Image URL conversion:', {
    original: imageUrl,
    baseUrl,
    absolute: absoluteUrl
  });

  return absoluteUrl;
};

/**
 * Converts image URLs in a product object
 * @param product - Product object with potential relative image URLs
 * @returns Product with absolute image URLs
 */
export const normalizeProductImages = <T extends Record<string, any>>(product: T): T => {
  if (!product || !product.image) {
    return product;
  }

  return {
    ...product,
    image: getAbsoluteImageUrl(product.image)
  };
};

/**
 * Converts image URLs in an array of products
 * @param products - Array of products with potential relative image URLs
 * @returns Array of products with absolute image URLs
 */
export const normalizeProductsImages = <T extends Record<string, any>>(products: T[]): T[] => {
  return products.map(product => normalizeProductImages(product));
};
