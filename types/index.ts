export interface User {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: "customer" | "admin";
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
}

export interface ProductSKU {
  id: number;
  product_id: number;
  label: string;
  price: number;
  weight_grams: number;
  stock: number;
  is_active: boolean;
}

export interface Product {
  id: number;
  category_id: number | null;
  category?: Category;
  name: string;
  slug: string;
  description: string;
  images: string[];
  is_active: boolean;
  created_at: string;
  skus?: ProductSKU[];
}

export interface Cart {
  id: number;
  user_id: number;
  items: CartItem[];
}

export interface CartItem {
  id: number;
  cart_id: number;
  sku_id: number;
  quantity: number;
  sku?: ProductSKU;
}

export interface Order {
  id: number;
  user_id: number;
  user?: User;
  status: string;
  total: number;
  shipping_fee: number;
  grand_total: number;
  note: string;
  slip_url: string;
  receipt_no: string;
  address_snapshot: AddressSnapshot;
  created_at: string;
  items: OrderItem[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  sku_label: string;
  price: number;
  quantity: number;
  weight_grams: number;
}

export interface Address {
  id: number;
  user_id: number;
  label: string;
  name: string;
  phone: string;
  line1: string;
  district: string;
  city: string;
  province: string;
  zip: string;
}

export interface AddressSnapshot {
  name: string;
  phone: string;
  line1: string;
  district: string;
  city: string;
  province: string;
  zip: string;
}

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}
