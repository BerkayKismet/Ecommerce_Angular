// Campaign (Kampanya) modeli
export interface Campaign {
  id: number; // bigint in DB
  created_at: string;
  name: string;
  title?: string; // nullable in DB
  description?: string; // nullable in DB
  image_url: string;
  slug: string;
  start_date?: string; // nullable in DB, timestamp with time zone
  end_date?: string; // nullable in DB, timestamp with time zone
  is_active: boolean; // default false in DB
  display_order: number; // integer, default 0 in DB
}

// Campaign Products ara tablo modeli
export interface CampaignProduct {
  campaign_id: number; // bigint in DB
  product_id: number; // bigint in DB
}

// Aktif kampanyalar için view modeli
export interface ActiveCampaign {
  id: number;
  name: string;
  title?: string;
  description?: string;
  image_url: string;
  slug: string;
  display_order: number;
}

// Kampanya oluşturma için input modeli
export interface CreateCampaignRequest {
  name: string;
  title?: string;
  description?: string;
  image_url: string;
  slug: string;
  start_date?: string; // timestamp with time zone
  end_date?: string; // timestamp with time zone
  is_active?: boolean; // default false
  display_order?: number; // default 0
}

// Kampanya güncelleme için input modeli
export interface UpdateCampaignRequest {
  name?: string;
  title?: string;
  description?: string;
  image_url?: string;
  slug?: string;
  start_date?: string; // timestamp with time zone
  end_date?: string; // timestamp with time zone
  is_active?: boolean;
  display_order?: number;
}

// Kampanyaya ürün ekleme/çıkarma için input modeli
export interface CampaignProductRequest {
  campaign_id: number; // bigint
  product_id: number; // bigint
}

// Ürün özellikleri için import
import { ProductAttributes } from './product.model';

// Kampanya ile birlikte ürünleri getiren genişletilmiş model
export interface CampaignWithProducts extends Campaign {
  products?: {
    id: number;
    name: string;
    slug: string;
    description?: string;
    category_id: number;
    attributes?: ProductAttributes;
    is_featured: boolean;
    created_at: string;
  }[];
}
