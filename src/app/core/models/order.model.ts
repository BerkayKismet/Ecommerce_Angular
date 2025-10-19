// Address modelleri artık address.model.ts'de
import type { Province, District, Neighbourhood } from './address.model';

export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  PAYMENT_SUCCESSFUL = 'payment_successful',
  PARTIALLY_SHIPPED = 'partially_shipped',
  REFUNDED = 'refunded'
}

export enum OrderItemStatus {
  PENDING = 'pending',
  PREPARING = 'preparing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  RETURNED = 'returned'
}

export enum ShippingCompany {
  ARAS_KARGO = 'Aras Kargo',
  MNG_KARGO = 'MNG Kargo',
  YURTICI_KARGO = 'Yurtiçi Kargo',
  SURAT_KARGO = 'Sürat Kargo',
  PTT_KARGO = 'PTT Kargo',
  UPS_KARGO = 'UPS Kargo',
  DIGER = 'Diğer'
}

export interface Order {
  id: number; // bigint in DB
  created_at: string;
  order_number: string;
  user_id?: string; // UUID, nullable
  guest_name?: string; // nullable
  guest_surname?: string; // nullable  
  guest_email?: string; // nullable
  guest_phone?: string; // nullable
  province_id: number; // smallint in DB
  district_id: number; // integer in DB
  neighbourhood_id: number; // bigint in DB
  address_line: string;
  total_price: number; // numeric(10,2) in DB
  subtotal: number; // numeric(10,2) in DB
  shipping_fee: number; // numeric(10,2) in DB
  status: OrderStatus;
  shipping_company?: ShippingCompany; // nullable
  tracking_code?: string; // nullable
  user_address_id?: number; // bigint, nullable
  order_items?: OrderItem[];
  // Adres join bilgileri
  province?: Province;
  district?: District;
  neighbourhood?: Neighbourhood;
}

export interface OrderItem {
  id: number; // bigint in DB
  order_id: number; // bigint in DB
  product_variant_id: number; // bigint in DB
  quantity: number; // integer in DB
  price_at_purchase: number; // numeric(10,2) in DB
  product_name: string;
  variant_name?: string; // nullable
  sku?: string; // nullable
  status: OrderItemStatus;
}

// Sipariş oluşturma için input tipleri
export interface CartItemInput {
  variant_id: number;
  quantity: number;
}

// Veritabanı fonksiyonu için composite type (create_order fonksiyonu için)
export interface CartItemInputDB {
  variant_id: number;
  quantity: number;
}

export interface CreateOrderRequest {
  cart_items: CartItemInput[];
  user_id?: string; // UUID
  user_address_id?: number; // bigint
  guest_name?: string;
  guest_surname?: string;
  guest_email?: string;
  guest_phone?: string;
  province_id?: number; // smallint
  district_id?: number; // integer
  neighbourhood_id?: number; // bigint
  address_line?: string;
  shipping_fee: number; // numeric(10,2)
}

export interface CreateOrderResponse {
  order_id: number; // bigint
  order_number: string;
}

// Checkout form için tip
export interface CheckoutFormData {
  // Kişisel bilgiler
  name?: string;
  surname?: string;
  email?: string;
  phone?: string;
  
  // Adres bilgileri
  selectedAddressId?: number; // bigint
  province_id?: number; // smallint
  district_id?: number; // integer
  neighbourhood_id?: number; // bigint
  address_line?: string;
  
  // Ödeme ve kargo
  shipping_fee: number; // numeric(10,2)
}
