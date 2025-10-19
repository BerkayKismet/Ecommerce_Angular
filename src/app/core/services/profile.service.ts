import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ProfileRepository } from '../repositories/profile.repository';
import { BACKEND_SERVICE, IBackendService } from '../tokens/backend.token';
import { Inject } from '@angular/core';
import { Profile, UserAddress } from '../models/profile.model';

export interface ProfileState {
  profile: Profile | null;
  addresses: UserAddress[];
  loading: boolean;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  // State management
  private stateSubject = new BehaviorSubject<ProfileState>({
    profile: null,
    addresses: [],
    loading: false,
    error: null
  });

  public state$ = this.stateSubject.asObservable();

  constructor(
    private profileRepository: ProfileRepository,
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService
  ) {
    this.initializeProfile();
  }

  private async initializeProfile(): Promise<void> {
    // Listen to auth state changes
    this.supabaseService.user$.subscribe(async (user) => {
      if (user) {
        await this.loadProfile(user.id);
        await this.loadAddresses(user.id);
      } else {
        this.resetState();
      }
    });
  }

  /**
   * Load user profile
   */
  async loadProfile(userId: string): Promise<void> {
    this.updateState({ loading: true, error: null });

    try {
      const response = await this.profileRepository.getByUserId(userId);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Profil yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      this.updateState({
        profile: response.data,
        loading: false
      });
    } catch (error) {
      this.updateState({
        loading: false,
        error: error instanceof Error ? error.message : 'Profil yüklenirken hata oluştu'
      });
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: Partial<Profile>): Promise<boolean> {
    this.updateState({ loading: true, error: null });

    try {
      const response = await this.profileRepository.updateByUserId(userId, updates);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Profil güncellenirken hata oluştu';
        throw new Error(errorMessage);
      }

      this.updateState({
        profile: response.data,
        loading: false
      });

      return true;
    } catch (error) {
      this.updateState({
        loading: false,
        error: error instanceof Error ? error.message : 'Profil güncellenirken hata oluştu'
      });
      return false;
    }
  }

  /**
   * Create or update profile (upsert)
   */
  async upsertProfile(profile: Profile): Promise<boolean> {
    this.updateState({ loading: true, error: null });

    try {
      const response = await this.profileRepository.upsertProfile(profile);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Profil kaydedilirken hata oluştu';
        throw new Error(errorMessage);
      }

      this.updateState({
        profile: response.data,
        loading: false
      });

      return true;
    } catch (error) {
      this.updateState({
        loading: false,
        error: error instanceof Error ? error.message : 'Profil kaydedilirken hata oluştu'
      });
      return false;
    }
  }

  // Address methods

  /**
   * Load user addresses
   */
  async loadAddresses(userId: string): Promise<void> {
    try {
      const response = await this.profileRepository.getUserAddresses(userId);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Adresler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      this.updateState({
        addresses: response.data || []
      });
    } catch (error) {
      console.error('Error loading addresses:', error);
    }
  }

  /**
   * Get default address
   */
  async getDefaultAddress(userId: string): Promise<UserAddress | null> {
    try {
      const response = await this.profileRepository.getDefaultAddress(userId);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Varsayılan adres yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      return response.data;
    } catch (error) {
      console.error('Error fetching default address:', error);
      return null;
    }
  }

  /**
   * Add new address
   */
  async addAddress(address: Omit<UserAddress, 'id'>): Promise<boolean> {
    try {
      const response = await this.profileRepository.addAddress(address);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Adres eklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      // Reload addresses
      await this.loadAddresses(address.user_id);
      return true;
    } catch (error) {
      console.error('Error adding address:', error);
      return false;
    }
  }

  /**
   * Update address
   */
  async updateAddress(addressId: number, userId: string, updates: Partial<UserAddress>): Promise<boolean> {
    try {
      const response = await this.profileRepository.updateAddress(addressId, userId, updates);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Adres güncellenirken hata oluştu';
        throw new Error(errorMessage);
      }

      // Reload addresses
      await this.loadAddresses(userId);
      return true;
    } catch (error) {
      console.error('Error updating address:', error);
      return false;
    }
  }

  /**
   * Delete address
   */
  async deleteAddress(addressId: number, userId: string): Promise<boolean> {
    try {
      const response = await this.profileRepository.deleteAddress(addressId, userId);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Adres silinirken hata oluştu';
        throw new Error(errorMessage);
      }

      // Reload addresses
      await this.loadAddresses(userId);
      return true;
    } catch (error) {
      console.error('Error deleting address:', error);
      return false;
    }
  }

  /**
   * Set default address
   */
  async setDefaultAddress(addressId: number, userId: string): Promise<boolean> {
    try {
      const response = await this.profileRepository.setDefaultAddress(addressId, userId);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Varsayılan adres ayarlanırken hata oluştu';
        throw new Error(errorMessage);
      }

      // Reload addresses
      await this.loadAddresses(userId);
      return true;
    } catch (error) {
      console.error('Error setting default address:', error);
      return false;
    }
  }

  // Location data methods (these can stay as direct Supabase calls since they're reference data)

  /**
   * Get all provinces
   */
  async getProvinces(): Promise<{ id: number; name: string }[]> {
    const { data, error } = await this.supabaseService.query<any>('provinces', (q) =>
      q.select('id, name').order('name', { ascending: true })
    );

    if (error) {
      console.error('Error fetching provinces:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get districts by province
   */
  async getDistricts(provinceId: number): Promise<{ id: number; name: string }[]> {
    const { data, error } = await this.supabaseService.query<any>('districts', (q) =>
      q.select('id, name').eq('province_id', provinceId).order('name', { ascending: true })
    );

    if (error) {
      console.error('Error fetching districts:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get neighbourhoods by district
   */
  async getNeighbourhoods(districtId: number): Promise<{ id: number; name: string }[]> {
    const { data, error } = await this.supabaseService.query<any>('neighbourhoods', (q) =>
      q.select('id, name').eq('district_id', districtId).order('name', { ascending: true })
    );

    if (error) {
      console.error('Error fetching neighbourhoods:', error);
      return [];
    }

    return data || [];
  }

  // Additional public methods for backwards compatibility

  /**
   * Get profile by user ID
   */
  async getProfile(userId: string): Promise<Profile | null> {
    try {
      const response = await this.profileRepository.getByUserId(userId);
      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Profil alınırken hata oluştu';
        throw new Error(errorMessage);
      }
      return response.data;
    } catch (error) {
      console.error('Error getting profile:', error);
      return null;
    }
  }

  /**
   * Get addresses by user ID
   */
  async getAddresses(userId: string): Promise<UserAddress[]> {
    console.log('ProfileService: Getting addresses for user ID:', userId);
    try {
      const response = await this.profileRepository.getUserAddresses(userId);
      console.log('ProfileService: Repository response:', response);

      if (response.error) {
        console.error('ProfileService: Error from repository:', response.error);
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Adresler alınırken hata oluştu';
        throw new Error(errorMessage);
      }

      const addresses = response.data || [];
      console.log('ProfileService: Processed addresses:', addresses);
      return addresses;
    } catch (error) {
      console.error('Error getting addresses:', error);
      return [];
    }
  }

  // Helper methods

  /**
   * Reset state
   */
  private resetState(): void {
    this.stateSubject.next({
      profile: null,
      addresses: [],
      loading: false,
      error: null
    });
  }

  /**
   * Update state
   */
  private updateState(partialState: Partial<ProfileState>): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      ...partialState
    });
  }
}
