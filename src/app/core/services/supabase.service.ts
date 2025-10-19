import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from '@supabase/supabase-js';
import { IBackendService, BackendUser, BackendClient } from '../tokens/backend.token';
import { ApiResponse, ApiListResponse } from '../types/backend.types';
import { LoggerService } from '../../shared/services/logger.service';
import { map } from 'rxjs/operators';

// Deprecated: kept for backward compatibility within the codebase
export interface SupabaseResponse<T> extends ApiResponse<T> {}
export interface SupabaseListResponse<T> extends ApiListResponse<T> {}

// Query builder function type
export type SupabaseQuery<T = unknown> = {
  select: (columns?: string, options?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }) => SupabaseQuery<T>;
  eq: (column: string, value: unknown) => SupabaseQuery<T>;
  single: () => Promise<ApiResponse<T>>;
  [key: string]: unknown;
};

// Product with relations interface
export interface ProductWithRelations {
  id: string;
  name: string;
  description?: string;
  slug: string;
  category_id: number;
  attributes?: Record<string, unknown>;
  is_featured?: boolean;
  created_at: string;
  product_variants: Array<{
    id: number;
    price: number;
    stock_quantity?: number;
    sku?: string;
    attributes?: Record<string, unknown>;
    sale_price?: number;
    discount_rate?: number;
  }>;
  product_images: Array<{
    id: number;
    image_url: string;
    alt_text?: string;
    display_order?: number;
  }>;
  categories: {
    name: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseService implements IBackendService {
  private supabase: SupabaseClient;
  private userSubject = new BehaviorSubject<User | null>(null);
  public user$: Observable<BackendUser | null> = this.userSubject.asObservable().pipe(
    map(user => user ? this.convertToBackendUser(user) : null)
  );

  constructor(private logger: LoggerService) {
    if (!environment.supabaseUrl || !environment.supabaseKey) {
      throw new Error('Supabase URL and Key must be provided in environment configuration');
    }

    this.supabase = createClient(environment.supabaseUrl, environment.supabaseKey);
    this.initializeAuth();
    if (!environment.production) {
      this.logger.debug('Supabase client initialized');
    }
  }

  private async initializeAuth(): Promise<void> {
    const { data } = await this.supabase.auth.getUser();
    this.userSubject.next(data?.user ?? null);
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.userSubject.next(session?.user ?? null);
    });
  }

  public get client(): BackendClient {
    return this.supabase as any as BackendClient;
  }

  // Convert Supabase User to BackendUser
  private convertToBackendUser(user: User): BackendUser {
    return {
      id: user.id,
      email: user.email || '',
      name: user.user_metadata?.['name'] || undefined,
      surname: user.user_metadata?.['surname'] || undefined,
      phone_number: user.user_metadata?.['phone_number'] || undefined,
      created_at: user.created_at || undefined
    };
  }

  // Add supabaseClient getter for backwards compatibility
  public get supabaseClient(): SupabaseClient {
    return this.supabase;
  }

  // Generic CRUD Operations

  /**
   * Select data from a table
   */
  from(table: string): unknown {
    return this.supabase.from(table);
  }

  /**
   * Get all records from a table
   */
  async getAll<T>(table: string, select = '*'): Promise<ApiListResponse<T>> {
    const { data, error, count } = await this.supabase
      .from(table)
      .select(select, { count: 'exact' });
    return { data: data as T[] | null, error, count: count ?? undefined };
  }

  /**
   * Get a record by ID
   */
  async getById<T>(table: string, id: string | number, select = '*'): Promise<ApiResponse<T>> {
    const { data, error } = await this.supabase
      .from(table)
      .select(select)
      .eq('id', id)
      .single();
    return { data: data as T | null, error };
  }

  /**
   * Insert a record
   */
  async insert<T>(table: string, entity: Partial<T>): Promise<ApiResponse<T>> {
    const { data, error } = await this.supabase
      .from(table)
      .insert(entity)
      .select()
      .single();
    return { data: data as T | null, error };
  }

  /**
   * Update a record
   */
  async update<T>(table: string, id: string | number, updates: Partial<T>): Promise<ApiResponse<T>> {
    const { data, error } = await this.supabase
      .from(table)
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    return { data: data as T | null, error };
  }

  /**
   * Delete a record
   */
  async delete(table: string, id: string | number): Promise<ApiResponse<null>> {
    const { error } = await this.supabase
      .from(table)
      .delete()
      .eq('id', id);
    return { data: null, error };
  }

  /**
   * Update records matching a filter
   */
  async updateWhere<T>(table: string, match: Record<string, unknown>, updates: Partial<T>): Promise<ApiResponse<T>> {
    const { data, error } = await this.supabase
      .from(table)
      .update(updates)
      .match(match)
      .select();
    // Return first updated row for convenience; callers usually don't need the result
    const first = Array.isArray(data) ? (data[0] as T) : (data as T);
    return { data: (first ?? null) as T | null, error };
  }

  /**
   * Delete records matching a filter
   */
  async deleteWhere(table: string, match: Record<string, unknown>): Promise<ApiResponse<null>> {
    const { error } = await this.supabase
      .from(table)
      .delete()
      .match(match);
    return { data: null, error };
  }

  /**
   * Execute custom query with filters
   */
  async query<T>(table: string, queryBuilder: (query: any) => any): Promise<ApiListResponse<T>> {
    const query = this.supabase.from(table);
    const result = await queryBuilder(query);

    // Handle both single and list results
    if (result && typeof result.then === 'function') {
      // It's a promise, await it
      const { data, error, count } = await result;
      return { data: data as T[] | null, error, count };
    } else if (result && 'data' in result) {
      // It's already resolved
      return {
        data: result.data as T[] | null,
        error: result.error,
        count: result.count
      };
    } else {
      // Return the result directly if it matches our expected format
      return result as ApiListResponse<T>;
    }
  }

  /**
   * Call a Postgres function (RPC)
   */
  async rpc<T = unknown>(fnName: string, args?: Record<string, unknown>): Promise<ApiResponse<T>> {
    const { data, error } = await this.supabase.rpc(fnName, args);
    return { data: data as T | null, error };
  }

  // Product-specific methods
  async getProductById(id: string | null): Promise<ProductWithRelations | null> {
    if (!id) {
      return null;
    }

    const { data, error } = await this.supabase
      .from('products')
      .select(`
        *,
        product_variants (*),
        product_images (*),
        categories (name)
      `)
      .eq('id', id)
      .single();

    if (error) {
      this.logger.error('Get product by ID error:', error);
      throw error;
    }
    return data as ProductWithRelations;
  }

  // Authentication Methods

  /**
   * User registration with additional user metadata
   */
  async signUp(email: string, password: string, name?: string, surname?: string, phone_number?: string): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    const metadata: Record<string, string> = {};
    if (name) metadata['name'] = name;
    if (surname) metadata['surname'] = surname;
    if (phone_number) metadata['phone_number'] = phone_number;

    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: Object.keys(metadata).length > 0 ? { data: metadata } : undefined
    });

    if (error) {
      this.logger.error('Sign up error:', error);
      return { user: null, error };
    }

    return {
      user: data.user ? this.convertToBackendUser(data.user) : null,
      error: null,
      session: data.session as any
    };
  }

  /**
   * User sign in
   */
  async signIn(email: string, password: string): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      this.logger.error('Sign in error:', error);
      return { user: null, error };
    }

    return {
      user: data.user ? this.convertToBackendUser(data.user) : null,
      error: null,
      session: data.session as any
    };
  }

  /**
   * User sign out
   */
  async signOut(): Promise<void> {
    const { error } = await this.supabase.auth.signOut();
    if (error) {
      this.logger.error('Sign out error:', error);
      throw error;
    }
  }

  /**
   * OAuth sign in
   */
  async signInWithOAuth(provider: 'google' | 'facebook' | 'apple'): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    const { data, error } = await this.supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    });

    if (error) {
      this.logger.error(`${provider} OAuth error:`, error);
      return { user: null, error };
    }

    return { user: null, error: null }; // OAuth redirect doesn't return user immediately
  }

  /**
   * Google OAuth sign in
   */
  async signInWithGoogle(): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    return this.signInWithOAuth('google');
  }

  /**
   * Facebook OAuth sign in
   */
  async signInWithFacebook(): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    return this.signInWithOAuth('facebook');
  }

  /**
   * Apple OAuth sign in
   */
  async signInWithApple(): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    return this.signInWithOAuth('apple');
  }

  /**
   * Update user email
   */
  async updateUserEmail(newEmail: string): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    const { data, error } = await this.supabase.auth.updateUser({
      email: newEmail
    });

    if (error) {
      this.logger.error('Update email error:', error);
      return { user: null, error };
    }

    return {
      user: data.user ? this.convertToBackendUser(data.user) : null,
      error: null
    };
  }

  /**
   * Update user password
   */
  async updatePassword(newPassword: string): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    const { data, error } = await this.supabase.auth.updateUser({
      password: newPassword
    });

    if (error) {
      this.logger.error('Update password error:', error);
      return { user: null, error };
    }

    return {
      user: data.user ? this.convertToBackendUser(data.user) : null,
      error: null
    };
  }

  /**
   * Set session with access and refresh tokens
   */
  async setSession(accessToken: string, refreshToken: string): Promise<{ user: BackendUser | null; error?: unknown; session?: { access_token: string; refresh_token: string; [key: string]: unknown } }> {
    const { data, error } = await this.supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken
    });

    if (error) {
      this.logger.error('Set session error:', error);
      return { user: null, error };
    }

    return {
      user: data.user ? this.convertToBackendUser(data.user) : null,
      error: null,
      session: data.session as any
    };
  }

  /**
   * Reset password
   */
  async resetPassword(email: string): Promise<{ error?: unknown }> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`
    });

    if (error) {
      this.logger.error('Reset password error:', error);
    }

    return { error };
  }

  // User utility methods

  /**
   * Check if current user is guest
   */
  isGuestUser(): boolean {
    return this.userSubject.value === null;
  }

  /**
   * Get current user
   */
  async getCurrentUser(): Promise<BackendUser | null> {
    const { data } = await this.supabase.auth.getUser();
    return data?.user ? this.convertToBackendUser(data.user) : null;
  }

  /**
   * Ensure user is authenticated
   */
  async ensureUser(): Promise<{ user: BackendUser | null }> {
    const user = await this.getCurrentUser();
    return { user };
  }

  /**
   * Refresh current user session
   */
  async refreshUser(): Promise<void> {
    const { data } = await this.supabase.auth.refreshSession();
    this.userSubject.next(data?.user ?? null);
  }
}
