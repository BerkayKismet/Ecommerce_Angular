// Ürün görselleri için interface
export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  alt_text?: string;
  display_order?: number;
}

// Ürün özellikleri için interface
export interface ProductAttributes {
  [key: string]: string | number | boolean;
}

// Varyant özellikleri için interface
export interface VariantAttributes {
  color?: string;
  size?: string;
  material?: string;
  weight?: number;
  dimensions?: {
    length?: number;
    width?: number;
    height?: number;
  };
  [key: string]: string | number | boolean | object | undefined;
}

// Ürün varyantları için interface
export interface ProductVariant {
  id: number;
  created_at: string;
  price: number; // numeric type, NOT NULL in DB
  stock_quantity?: number; // nullable in DB, bigint type
  sku?: string; // nullable in DB
  attributes?: VariantAttributes; // jsonb - ör: { color: string; size: string; }
  product_id: number;
  sale_price?: number; // İndirimli fiyat - nullable, numeric(10,2) type
  discount_rate?: number; // İndirim yüzdesi - otomatik hesaplanır, integer type, default 0
}

// Ana ürün için interface
export interface Product {
  id: number;
  created_at: string;
  name: string; // NOT NULL in DB
  description?: string; // nullable in DB
  category_id: number;
  slug: string;
  attributes?: ProductAttributes; // jsonb - nullable
  is_featured?: boolean; // featured product flag - default false
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
}

// Ürün oluşturma için input modeli
export interface CreateProductRequest {
  name: string;
  description?: string;
  category_id: number;
  slug: string;
  attributes?: ProductAttributes; // jsonb
  is_featured?: boolean; // featured product flag
}

// Ürün güncelleme için input modeli
export interface UpdateProductRequest {
  name?: string;
  description?: string;
  category_id?: number;
  slug?: string;
  attributes?: ProductAttributes; // jsonb
  is_featured?: boolean; // featured product flag
}

// Product Variant oluşturma için input modeli
export interface CreateProductVariantRequest {
  product_id: number;
  price: number; // numeric, NOT NULL
  stock_quantity?: number; // bigint
  sku?: string;
  attributes?: VariantAttributes; // jsonb
  sale_price?: number; // numeric(10,2)
  // discount_rate otomatik hesaplanır, input olarak verilmez
}

// Product Variant güncelleme için input modeli
export interface UpdateProductVariantRequest {
  price?: number; // numeric
  stock_quantity?: number; // bigint
  sku?: string;
  attributes?: VariantAttributes; // jsonb
  sale_price?: number; // numeric(10,2)
  // discount_rate otomatik hesaplanır, input olarak verilmez
}
