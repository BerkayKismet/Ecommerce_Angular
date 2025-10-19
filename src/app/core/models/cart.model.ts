// Import variant attributes from product model
import { VariantAttributes } from './product.model';

export interface CartItem {
  id: number; // bigint in DB
  created_at: string;
  user_id: string; // UUID
  product_variant_id: number; // bigint in DB
  quantity: number; // integer in DB, default 1, check constraint: quantity > 0
}

// Frontend'de kullanım için genişletilmiş model
export interface CartItemWithDetails extends CartItem {
  product: {
    id: number;
    name: string;
    description?: string;
    slug: string;
  };
  variant: {
    id: number;
    price: number; // NOT NULL in DB, numeric type
    sale_price?: number; // nullable, numeric(10,2) type
    stock_quantity?: number; // nullable, bigint type
    sku?: string; // nullable
    attributes?: VariantAttributes; // jsonb
    discount_rate?: number; // integer, default 0
  };
  product_images?: {
    id: number;
    image_url: string;
    alt_text?: string;
    display_order?: number; // integer, default 0
  }[];
}

// Sepete ekleme için (add_to_cart fonksiyonu için)
export interface AddToCartRequest {
  product_variant_id: number; // bigint
  quantity: number; // integer, must be > 0
}

// Sepet güncelleme için
export interface UpdateCartItemRequest {
  product_variant_id: number; // bigint
  quantity: number; // integer, must be > 0
}
