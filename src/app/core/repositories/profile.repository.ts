import { Injectable } from '@angular/core';
import { BaseRepositoryImpl } from './base.repository';
import { Profile, UserAddress } from '../models/profile.model';
import { ApiResponse } from '../types/backend.types';
import { BACKEND_SERVICE, IBackendService } from '../tokens/backend.token';
import { Inject } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ProfileRepository extends BaseRepositoryImpl<Profile> {
  protected tableName = 'profiles';

  constructor(@Inject(BACKEND_SERVICE) supabaseService: IBackendService) {
    super(supabaseService);
  }

  /**
   * Get profile by user ID
   */
  async getByUserId(userId: string): Promise<ApiResponse<Profile>> {
    return this.getById(userId);
  }

  /**
   * Update profile by user ID
   */
  async updateByUserId(userId: string, updates: Partial<Profile>): Promise<ApiResponse<Profile>> {
    return this.update(userId, updates);
  }

  /**
   * Create or update profile (upsert)
   */
  async upsertProfile(profile: Profile): Promise<ApiResponse<Profile>> {
    const { data, error } = await this.supabaseService.query<Profile>('profiles', (q) =>
      q.upsert(profile).select().single()
    );

    return { data: data as Profile | null, error };
  }

  // Address methods

  /**
   * Get user addresses
   */
  async getUserAddresses(userId: string): Promise<{ data: UserAddress[] | null; error: Error | null }> {
    try {
      const { data, error } = await this.supabaseService.query<UserAddress>('user_addresses', (q) =>
        q
          .select(`
            *,
            provinces!inner(name),
            districts!inner(name),
            neighbourhoods!inner(name)
          `)
          .eq('user_id', userId)
          .order('is_default', { ascending: false })
      );

      if (error) {
        console.error('ProfileRepository: Error fetching addresses:', error);
        return { data: [], error: error as Error };
      }

      // Transform the nested data to flat structure
      const transformedData = data?.map((address: UserAddress & { provinces?: { name: string }, districts?: { name: string }, neighbourhoods?: { name: string } }) => ({
        ...address,
        province_name: address.provinces?.name || '',
        district_name: address.districts?.name || '',
        neighbourhood_name: address.neighbourhoods?.name || ''
      })) || [];

      return { data: transformedData, error: null };
    } catch (error: any) {
      console.error('ProfileRepository: Error in getUserAddresses:', error);
      return { data: [], error: error as Error };
    }
  }

  /**
   * Get default address
   */
  async getDefaultAddress(userId: string): Promise<ApiResponse<UserAddress>> {
    const { data, error } = await this.supabaseService.query<UserAddress>('user_addresses', (q) =>
      q
        .select(`
          *,
          provinces(name),
          districts(name),
          neighbourhoods(name)
        `)
        .eq('user_id', userId)
        .eq('is_default', true)
        .single()
    );

    return { data: data as UserAddress | null, error };
  }

  /**
   * Add new address
   */
  async addAddress(address: Omit<UserAddress, 'id'>): Promise<ApiResponse<UserAddress>> {
    // If this is set as default, unset other defaults first
    if (address.is_default) {
      await this.supabaseService.updateWhere('user_addresses', { user_id: address.user_id }, { is_default: false });
    }

    const { data, error } = await this.supabaseService.query<UserAddress>('user_addresses', (q) =>
      q
        .insert(address)
        .select(`
          *,
          provinces(name),
          districts(name),
          neighbourhoods(name)
        `)
        .single()
    );

    return { data: data as UserAddress | null, error };
  }

  /**
   * Update address
   */
  async updateAddress(
    addressId: number,
    userId: string,
    updates: Partial<UserAddress>
  ): Promise<ApiResponse<UserAddress>> {
    // If this is set as default, unset other defaults first
    if (updates.is_default) {
      await this.supabaseService.updateWhere('user_addresses', { user_id: userId }, { is_default: false });
    }

    const { data, error } = await this.supabaseService.query<UserAddress>('user_addresses', (q) =>
      q
        .update(updates)
        .eq('id', addressId)
        .eq('user_id', userId)
        .select(`
          *,
          provinces(name),
          districts(name),
          neighbourhoods(name)
        `)
        .single()
    );

    return { data: data as UserAddress | null, error };
  }

  /**
   * Delete address
   */
  async deleteAddress(addressId: number, userId: string): Promise<ApiResponse<null>> {
  const { error } = await this.supabaseService.deleteWhere('user_addresses', { id: addressId, user_id: userId });

  const data = null;

    return { data, error };
  }

  /**
   * Set default address
   */
  async setDefaultAddress(addressId: number, userId: string): Promise<ApiResponse<UserAddress>> {
    // First, unset all defaults
  await this.supabaseService.updateWhere('user_addresses', { user_id: userId }, { is_default: false });

    // Then set the new default
    return this.updateAddress(addressId, userId, { is_default: true });
  }
}
