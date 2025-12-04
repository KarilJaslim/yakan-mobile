// API Types and Interfaces

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image?: string;
  category?: string | { id: number; name: string; created_at: string; updated_at: string };
  rating?: number;
  created_at: string;
  updated_at: string;
  stock?: number;
  sku?: string;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  variants?: ProductVariant[];
  reviews?: ProductReview[];
  tags?: string[];
  is_featured?: boolean;
  is_active?: boolean;
  discount_price?: number;
  discount_percentage?: number;
  originalPrice?: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  name: string;
  price: number;
  sku?: string;
  stock?: number;
  attributes: {
    color?: string;
    size?: string;
    material?: string;
    [key: string]: string | undefined;
  };
}

export interface ProductReview {
  id: number;
  product_id: number;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string;
  helpful_count: number;
  verified_purchase?: boolean;
}

export interface Order {
  id: number;
  user_id: number;
  total_amount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  shipping_address?: string;
  tracking_number?: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
  product?: Product;
}

export interface CustomOrder {
  id: number;
  user_id: number;
  product_type?: string;
  specifications?: string;
  quantity: number;
  budget_range?: string;
  expected_date?: string;
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  dimensions?: string;
  phone: string;
  email: string;
  delivery_address: string;
  additional_notes?: string;
  design_upload?: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'approved' | 'in_progress' | 'completed';
  quoted_price?: number;
  final_price?: number;
  created_at: string;
  updated_at: string;
  
  // Tracking fields
  tracking_number?: string;
  shipped_at?: string;
  delivered_at?: string;
  estimated_delivery?: string;
  
  // Admin fields
  admin_notes?: string;
  approved_at?: string;
  rejected_at?: string;
  rejection_reason?: string;
  price_quoted_at?: string;
  user_notified_at?: string;
  
  // Payment fields
  payment_method?: 'online_banking' | 'bank_deposit';
  transaction_id?: string;
  payment_receipt?: string;
  payment_notes?: string;
  transfer_date?: string;
  product?: Product;
  payment_status?: 'pending' | 'paid' | 'failed' | 'refunded';
}

export interface User {
  id: number;
  name: string;
  email: string;
  role?: string;
  created_at: string;
  updated_at: string;
}

export interface Pattern {
  id: string;
  name: string;
  description: string;
  svg?: string;
  image?: string;
  colors?: string[];
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  estimated_time?: string;
  price_multiplier?: number;
}

export interface CustomOrderRequest {
  product_type?: string;
  specifications?: string;
  quantity: number;
  budget_range?: string;
  expected_date?: string;
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  dimensions?: string;
  phone: string;
  email: string;
  delivery_address: string;
  additional_notes?: string;
  design_upload?: File;
  patterns?: Pattern[];
  product_ids?: number[];
}

export interface PricingEstimate {
  estimated_price: number;
  breakdown: {
    base_price: number;
    complexity_fee: number;
    color_fee: number;
    quantity_discount: number;
    rush_fee?: number;
  };
  estimated_time: string;
  factors: {
    complexity: 'low' | 'medium' | 'high';
    colors_count: number;
    quantity: number;
    timeline: 'normal' | 'rush';
    pattern_count?: number;
    has_design_upload?: boolean;
  };
}

export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
  description?: string;
  theme: 'traditional' | 'modern' | 'vibrant' | 'pastel';
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: User;
    token: string;
  };
  message?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface CartItem {
  id: number;
  product_id: number;
}

// Mock data for testing when Laravel server is not available
const mockProducts = [
  {
    id: 1,
    name: 'Sample Product 1',
    description: 'This is a sample product description',
    price: 29.99,
    image: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDE1MCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNTAiIGhlaWdodD0iMTUwIiBmaWxsPSIjRjVGNUY1Ii8+Cjx0ZXh0IHg9Ijc1IiB5PSI4MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Qcm9kdWN0IDE8L3RleHQ+Cjwvc3ZnPg==',
    category: 'Electronics',
    stock: 10
  },
  {
    id: 2,
    name: 'Sample Product 2',
    description: 'Another sample product',
    price: 19.99,
    image: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDE1MCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNTAiIGhlaWdodD0iMTUwIiBmaWxsPSIjRTVFNUU1Ii8+Cjx0ZXh0IHg9Ijc1IiB5PSI4MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Qcm9kdWN0IDI8L3RleHQ+Cjwvc3ZnPg==',
    category: 'Clothing',
    stock: 5
  },
  {
    id: 3,
    name: 'Sample Product 3',
    description: 'Third sample product',
    price: 39.99,
    image: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDE1MCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNTAiIGhlaWdodD0iMTUwIiBmaWxsPSIjRUVFRUVFIi8+Cjx0ZXh0IHg9Ijc1IiB5PSI4MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Qcm9kdWN0IDM8L3RleHQ+Cjwvc3ZnPg==',
    category: 'Home',
    stock: 15
  }
];

// Custom Order Workflow Types
export interface CustomOrderStatus {
  order: CustomOrder;
  status_description: string;
  available_actions: string[];
  workflow_stage: 'admin_review' | 'user_decision' | 'payment' | 'production' | 'completed' | 'other';
}

export interface CustomOrderQuoteRequest {
  final_price: number;
  admin_notes?: string;
}

export interface CustomOrderRejectRequest {
  rejection_reason: string;
}

// Tracking Types
export interface LocationCoordinate {
  latitude: number;
  longitude: number;
}

export interface TrackingTimelineEvent {
  date: string;
  time: string;
  status: string;
  location: string;
  description: string;
  coordinates?: LocationCoordinate;
}

export interface TrackingData {
  id: number;
  tracking_number: string;
  status: string;
  created_at: string;
  estimated_delivery: string;
  current_location?: string;
  current_coordinates?: LocationCoordinate;
  delivery_address?: string;
  delivery_coordinates?: LocationCoordinate;
  timeline: TrackingTimelineEvent[];
}

export { mockProducts };
