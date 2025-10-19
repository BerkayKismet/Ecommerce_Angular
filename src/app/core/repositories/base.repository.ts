import { ApiResponse, ApiListResponse } from '../types/backend.types';
import { CacheService } from '../../shared/services/cache.service';
import { inject } from '@angular/core';
import { IBackendService } from '../tokens/backend.token';

export interface BaseRepository<T> {
  getAll(select?: string): Promise<ApiListResponse<T>>;
  getById(id: string | number, select?: string): Promise<ApiResponse<T>>;
  create(entity: Partial<T>): Promise<ApiResponse<T>>;
  update(id: string | number, updates: Partial<T>): Promise<ApiResponse<T>>;
  delete(id: string | number): Promise<ApiResponse<null>>;
}

export interface CacheOptions {
  useCache?: boolean;
  ttl?: number;
  invalidateOnChange?: boolean;
}

export abstract class BaseRepositoryImpl<T> implements BaseRepository<T> {
  protected abstract tableName: string;
  protected cacheService = inject(CacheService);

  // Keep the property name as supabaseService for backwards compatibility across repositories
  constructor(protected supabaseService: IBackendService) {}

  async getAll(select = '*', options?: CacheOptions): Promise<ApiListResponse<T>> {
    const cacheKey = `${this.tableName}_all_${select}`;

    if (options?.useCache) {
      return this.cacheService.getOrSet(
        cacheKey,
        () => this.supabaseService.getAll<T>(this.tableName, select),
        { ttl: options.ttl }
      );
    }

    return this.supabaseService.getAll<T>(this.tableName, select);
  }

  async getById(id: string | number, select = '*', options?: CacheOptions): Promise<ApiResponse<T>> {
    const cacheKey = `${this.tableName}_${id}_${select}`;

    if (options?.useCache) {
      return this.cacheService.getOrSet(
        cacheKey,
        () => this.supabaseService.getById<T>(this.tableName, id, select),
        { ttl: options.ttl }
      );
    }

    return this.supabaseService.getById<T>(this.tableName, id, select);
  }

  async create(entity: Partial<T>, options?: CacheOptions): Promise<ApiResponse<T>> {
    const result = await this.supabaseService.insert<T>(this.tableName, entity);

    // Invalidate cache if successful and cache invalidation is enabled
    if (result.data && options?.invalidateOnChange !== false) {
      this.invalidateCache();
    }

    return result;
  }

  async update(id: string | number, updates: Partial<T>, options?: CacheOptions): Promise<ApiResponse<T>> {
    const result = await this.supabaseService.update<T>(this.tableName, id, updates);

    // Invalidate cache if successful and cache invalidation is enabled
    if (result.data && options?.invalidateOnChange !== false) {
      this.invalidateCache();
      this.invalidateItemCache(id);
    }

    return result;
  }

  async delete(id: string | number, options?: CacheOptions): Promise<ApiResponse<null>> {
    const result = await this.supabaseService.delete(this.tableName, id);

    // Invalidate cache if successful and cache invalidation is enabled
    if (!result.error && options?.invalidateOnChange !== false) {
      this.invalidateCache();
      this.invalidateItemCache(id);
    }

    return result;
  }

  /**
   * Invalidate all cache entries for this table
   */
  protected invalidateCache(): void {
    const stats = this.cacheService.getStats();
    const keysToDelete = stats.keys.filter((key: string) => key.startsWith(this.tableName));
    keysToDelete.forEach((key: string) => this.cacheService.delete(key));
  }

  /**
   * Invalidate cache for specific item
   */
  protected invalidateItemCache(id: string | number): void {
    const stats = this.cacheService.getStats();
    const keysToDelete = stats.keys.filter((key: string) =>
      key.startsWith(this.tableName) && key.includes(`_${id}_`)
    );
    keysToDelete.forEach((key: string) => this.cacheService.delete(key));
  }

  /**
   * Manually clear cache for this repository
   */
  clearCache(): void {
    this.invalidateCache();
  }
}
