// apiEndpoints.ts
import api from './api';

// ==========================
// Auth API
// ==========================
export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    api.post('/auth/login', credentials),
  register: (userData: {
    first_name: string;
    middle_initial?: string;
    last_name: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  getUser: () => api.get('/auth/user'),
  refreshToken: () => api.post('/auth/refresh'),
  updateProfile: (userData: any) => api.put('/auth/profile', userData),
  changePassword: (passwords: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }) => api.put('/auth/password', passwords),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data: {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) => api.post('/auth/reset-password', data),
};

// ==========================
// Products API
// ==========================
export const productsApi = {
  getProducts: (params?: any) => api.get('/products', { params }),
  getProduct: (id: number) => api.get(`/products/${id}`),
  createProduct: (product: any) => api.post('/products', product),
  updateProduct: (id: number, product: any) => api.put(`/products/${id}`, product),
  deleteProduct: (id: number) => api.delete(`/products/${id}`),
  searchProducts: (query: string) => api.get('/products/search', { params: { q: query } }),
  getFeaturedProducts: () => api.get('/products/featured'),
  getCategories: () => api.get('/categories'),
};

// ==========================
// Cart API
// ==========================
export const cartApi = {
  getCart: () => api.get('/cart'),
  addToCart: (productId: number, quantity: number = 1) =>
    api.post('/cart/add', { product_id: productId, quantity }),
  updateCartItem: (itemId: number, quantity: number) => api.put(`/cart/${itemId}`, { quantity }),
  removeFromCart: (itemId: number) => api.delete(`/cart/${itemId}`),
  clearCart: () => api.delete('/cart'),
  applyCoupon: (couponCode: string) => api.post('/cart/apply-coupon', { coupon_code: couponCode }),
  removeCoupon: () => api.delete('/cart/coupon'),
};

// ==========================
// Orders API
// ==========================
export const ordersApi = {
  getOrders: (params?: any) => api.get('/orders', { params }),
  getOrder: (id: number) => api.get(`/orders/${id}`),
  createOrder: (orderData: any) => api.post('/orders', orderData),
  updateOrder: (id: number, orderData: any) => api.put(`/orders/${id}`, orderData),
  cancelOrder: (id: number) => api.post(`/orders/${id}/cancel`),
};

// ==========================
// Custom Orders API
// ==========================
export const customOrdersApi = {
  getCustomOrders: (params?: any) => api.get('/custom-orders', { params }),
  getCustomOrder: (id: number) => api.get(`/custom-orders/${id}`),
  createCustomOrder: (orderData: any) => api.post('/custom-orders', orderData),
  updateCustomOrder: (id: number, orderData: any) => api.put(`/custom-orders/${id}`, orderData),
  deleteCustomOrder: (id: number) => api.delete(`/custom-orders/${id}`),
  getCustomOrderPatterns: () => api.get('/custom-orders/patterns'),
  uploadCustomOrderImage: (orderId: number, image: any) =>
    api.post(`/custom-orders/${orderId}/upload`, image),
  processCustomOrderPayment: (orderId: number, paymentData: any) =>
    api.post(`/custom-orders/${orderId}/payment`, paymentData),
  // User decision flow
  acceptPrice: (id: number) => api.post(`/custom-orders/${id}/accept-price`),
  rejectPrice: (id: number) => api.post(`/custom-orders/${id}/reject-price`),
  cancel: (id: number) => api.post(`/custom-orders/${id}/cancel`),
};

// ==========================
// Tracking API
// ==========================
export const trackingApi = {
  trackOrder: (trackingNumber: string) => api.get(`/track/${trackingNumber}`),
};

// ==========================
// Review API
// ==========================
export const reviewApi = {
  getProductReviews: (productId: number) => api.get(`/products/${productId}/reviews`),
  submitReview: (productId: number, review: { rating: number; comment: string }) =>
    api.post(`/products/${productId}/reviews`, review),
  updateReview: (reviewId: number, review: { rating: number; comment: string }) =>
    api.put(`/reviews/${reviewId}`, review),
  deleteReview: (reviewId: number) => api.delete(`/reviews/${reviewId}`),
  getUserReviews: () => api.get('/user/reviews'),
  markReviewHelpful: (reviewId: number) => api.post(`/reviews/${reviewId}/helpful`),
};

// ==========================
// Wishlist API
// ==========================
export const wishlistApi = {
  getWishlist: () => api.get('/wishlist'),
  addToWishlist: (productId: number) => api.post('/wishlist', { product_id: productId }),
  removeFromWishlist: (productId: number) => api.delete(`/wishlist/${productId}`),
  clearWishlist: () => api.delete('/wishlist'),
};
