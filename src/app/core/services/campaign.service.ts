import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { CampaignRepository } from '../repositories/campaign.repository';
import {
  Campaign,
  ActiveCampaign,
  CreateCampaignRequest,
  UpdateCampaignRequest,
  CampaignProductRequest,
  CampaignWithProducts
} from '../models/campaign.model';
import { Product } from '../models/product.model';

export interface CampaignState {
  activeCampaigns: ActiveCampaign[];
  loading: boolean;
  error: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class CampaignService {
  private stateSubject = new BehaviorSubject<CampaignState>({
    activeCampaigns: [],
    loading: false,
    error: null
  });

  public state$ = this.stateSubject.asObservable();

  constructor(private campaignRepository: CampaignRepository) {}

  /**
   * Aktif kampanyaları yükler
   */
  async loadActiveCampaigns(): Promise<void> {
    this.updateState({ loading: true, error: null });

    try {
      const activeCampaigns = await this.campaignRepository.getActiveCampaigns();
      this.updateState({
        activeCampaigns,
        loading: false,
        error: null
      });
    } catch (error) {
      console.error('Error loading active campaigns:', error);
      this.updateState({
        loading: false,
        error: error instanceof Error ? error.message : 'Error loading campaigns'
      });
    }
  }

  /**
   * Kampanyayı slug ile getirir
   */
  async getCampaignBySlug(slug: string): Promise<Campaign | null> {
    try {
      return await this.campaignRepository.getCampaignBySlug(slug);
    } catch (error) {
      console.error('Error getting campaign by slug:', error);
      throw error;
    }
  }

  /**
   * Kampanyaya ait ürünleri getirir
   */
  async getCampaignProducts(slug: string): Promise<Product[]> {
    try {
      return await this.campaignRepository.getProductsByCampaignSlug(slug);
    } catch (error) {
      console.error('Error getting campaign products:', error);
      throw error;
    }
  }

  /**
   * Kampanyayı ürünleriyle birlikte getirir
   */
  async getCampaignWithProducts(slug: string): Promise<CampaignWithProducts | null> {
    try {
      return await this.campaignRepository.getCampaignWithProducts(slug);
    } catch (error) {
      console.error('Error getting campaign with products:', error);
      throw error;
    }
  }

  /**
   * Tüm kampanyaları getirir (admin için)
   */
  async getAllCampaigns(): Promise<Campaign[]> {
    try {
      return await this.campaignRepository.getAllCampaigns();
    } catch (error) {
      console.error('Error getting all campaigns:', error);
      throw error;
    }
  }

  /**
   * Kampanya oluşturur
   */
  async createCampaign(campaign: CreateCampaignRequest): Promise<Campaign> {
    try {
      const newCampaign = await this.campaignRepository.createCampaign(campaign);

      // Aktif kampanyalar listesini yenile
      if (newCampaign.is_active) {
        await this.loadActiveCampaigns();
      }

      return newCampaign;
    } catch (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanya günceller
   */
  async updateCampaign(id: number, updates: UpdateCampaignRequest): Promise<Campaign> {
    try {
      const updatedCampaign = await this.campaignRepository.updateCampaign(id, updates);

      // Eğer aktif durumu değiştiyse, aktif kampanyalar listesini yenile
      if (updates.is_active !== undefined) {
        await this.loadActiveCampaigns();
      }

      return updatedCampaign;
    } catch (error) {
      console.error('Error updating campaign:', error);
      throw error;
    }
  }

  /**
   * Kampanya siler
   */
  async deleteCampaign(id: number): Promise<void> {
    try {
      await this.campaignRepository.deleteCampaign(id);

      // Aktif kampanyalar listesini yenile
      await this.loadActiveCampaigns();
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
      await this.campaignRepository.addProductToCampaign(request);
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
      await this.campaignRepository.removeProductFromCampaign(request);
    } catch (error) {
      console.error('Error removing product from campaign:', error);
      throw error;
    }
  }

  /**
   * Mevcut state'i günceller
   */
  private updateState(partialState: Partial<CampaignState>): void {
    const currentState = this.stateSubject.value;
    this.stateSubject.next({
      ...currentState,
      ...partialState
    });
  }

  /**
   * Mevcut state'i döndürür
   */
  getCurrentState(): CampaignState {
    return this.stateSubject.value;
  }

  /**
   * Aktif kampanyalar listesini döndürür
   */
  getActiveCampaigns(): ActiveCampaign[] {
    return this.stateSubject.value.activeCampaigns;
  }

  /**
   * State'i temizler
   */
  clearState(): void {
    this.stateSubject.next({
      activeCampaigns: [],
      loading: false,
      error: null
    });
  }
}
