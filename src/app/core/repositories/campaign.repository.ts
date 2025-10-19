import { Injectable } from '@angular/core';
import { BACKEND_SERVICE, IBackendService } from '../tokens/backend.token';
import { Inject } from '@angular/core';
import {
  Campaign,
  ActiveCampaign,
  CreateCampaignRequest,
  UpdateCampaignRequest,
  CampaignProductRequest,
  CampaignWithProducts
} from '../models/campaign.model';
import { Product } from '../models/product.model';
import { ApiListResponse, ApiResponse } from '../types/backend.types';

// Campaign product ID response interface
interface CampaignProductIdResponse {
  product_id: number;
}

@Injectable({
  providedIn: 'root'
})
export class CampaignRepository {
  constructor(@Inject(BACKEND_SERVICE) private supabaseService: IBackendService) {}

  /**
   * Aktif kampanyaları getirir (active_campaigns view'ini kullanır)
   */
  async getActiveCampaigns(): Promise<ActiveCampaign[]> {
    try {
      const { data, error } = await this.supabaseService
        .query<ActiveCampaign>('active_campaigns', (q) => q.select('*').order('display_order', { ascending: true }));

      if (error) {
        throw new Error(`Error fetching active campaigns: ${(error as Error).message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching active campaigns:', error);
      throw error;
    }
  }

  /**
   * Tüm kampanyaları getirir (admin için)
   */
  async getAllCampaigns(): Promise<Campaign[]> {
    try {
      const { data, error } = await this.supabaseService
        .query<Campaign>('campaigns', (q) => q.select('*').order('display_order', { ascending: true }));

      if (error) {
        throw new Error(`Error fetching campaigns: ${(error as Error).message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      throw error;
    }
  }

  /**
   * Kampanyayı ID ile getirir
   */
  async getCampaignById(id: number): Promise<Campaign | null> {
    try {
      const { data, error } = await this.supabaseService
        .query<Campaign>('campaigns', (q) => q.select('*').eq('id', id).single());

      if (error) {
        if ((error as { code: string }).code === 'PGRST116') {
          return null; // Campaign not found
        }
        throw new Error(`Error fetching campaign: ${(error as Error).message}`);
      }

      return data as Campaign | null;
    } catch (error) {
      console.error('Error fetching campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanyayı slug ile getirir
   */
  async getCampaignBySlug(slug: string): Promise<Campaign | null> {
    try {
      const { data, error } = await this.supabaseService
        .query<Campaign>('campaigns', (q) => q.select('*').eq('slug', slug).single());

      if (error) {
        if ((error as { code: string }).code === 'PGRST116') {
          return null; // Campaign not found
        }
        throw new Error(`Error fetching campaign: ${(error as Error).message}`);
      }

      return data as Campaign | null;
    } catch (error) {
      console.error('Error fetching campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanyaya ait ürünleri getirir (get_products_by_campaign_slug fonksiyonunu kullanır)
   */
  async getProductsByCampaignSlug(slug: string): Promise<Product[]> {
    try {
      const { data, error } = await this.supabaseService
        .rpc<Product[]>('get_products_by_campaign_slug', { p_campaign_slug: slug });

      if (error) {
        throw new Error(`Error fetching campaign products: ${(error as Error).message}`);
      }

      return (data as Product[]) || [];
    } catch (error) {
      console.error('Error fetching campaign products:', error);
      throw error;
    }
  }

  /**
   * Kampanyayı ürünleri ile birlikte getirir
   */
  async getCampaignWithProducts(slug: string): Promise<CampaignWithProducts | null> {
    try {
      const campaign = await this.getCampaignBySlug(slug);
      if (!campaign) {
        return null;
      }

      const products = await this.getProductsByCampaignSlug(slug);

      return {
        ...campaign,
        products: products.map(product => ({
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          category_id: product.category_id,
          attributes: product.attributes,
          is_featured: product.is_featured || false,
          created_at: product.created_at
        }))
      };
    } catch (error) {
      console.error('Error fetching campaign with products:', error);
      throw error;
    }
  }

  /**
   * Yeni kampanya oluşturur
   */
  async createCampaign(campaign: CreateCampaignRequest): Promise<Campaign> {
    try {
      const { data, error } = await this.supabaseService
        .query<Campaign>('campaigns', (q) => q.insert(campaign).select().single());

      if (error) {
        throw new Error(`Error creating campaign: ${(error as Error).message}`);
      }

      return (Array.isArray(data) ? data[0] : data) as Campaign;
    } catch (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanyayı günceller
   */
  async updateCampaign(id: number, campaign: UpdateCampaignRequest): Promise<Campaign> {
    try {
      const { data, error } = await this.supabaseService
        .query<Campaign>('campaigns', (q) => q.update(campaign).eq('id', id).select().single());

      if (error) {
        throw new Error(`Error updating campaign: ${(error as Error).message}`);
      }

      return (Array.isArray(data) ? data[0] : data) as Campaign;
    } catch (error) {
      console.error('Error updating campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanyayı siler
   */
  async deleteCampaign(id: number): Promise<void> {
    try {
      const { error } = await this.supabaseService
        .delete('campaigns', id);

      if (error) {
        throw new Error(`Error deleting campaign: ${(error as Error).message}`);
      }
    } catch (error) {
      console.error('Error deleting campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanyaya ürün ekler
   */
  async addProductToCampaign(request: CampaignProductRequest): Promise<void> {
    try {
      const { error } = await this.supabaseService
        .query<CampaignProductRequest>('campaign_products', (q) => q.insert(request));

      if (error) {
        throw new Error(`Error adding product to campaign: ${(error as Error).message}`);
      }
    } catch (error) {
      console.error('Error adding product to campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanyadan ürün çıkarır
   */
  async removeProductFromCampaign(request: CampaignProductRequest): Promise<void> {
    try {
      const { error } = await this.supabaseService
        .deleteWhere('campaign_products', { campaign_id: request.campaign_id, product_id: request.product_id });

      if (error) {
        throw new Error(`Error removing product from campaign: ${(error as Error).message}`);
      }
    } catch (error) {
      console.error('Error removing product from campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanyaya ait ürün ID'lerini getirir
   */
  async getCampaignProductIds(campaignId: number): Promise<number[]> {
    try {
      const { data, error } = await this.supabaseService
        .query<CampaignProductIdResponse>('campaign_products', (q) => q.select('product_id').eq('campaign_id', campaignId));

      if (error) {
        throw new Error(`Error fetching campaign product IDs: ${(error as Error).message}`);
      }

      return (data || []).map((item: CampaignProductIdResponse) => item.product_id);
    } catch (error) {
      console.error('Error fetching campaign product IDs:', error);
      throw error;
    }
  }
}
