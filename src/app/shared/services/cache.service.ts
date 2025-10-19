import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

export interface CacheConfig {
  ttl?: number;
  maxSize?: number;
}

@Injectable({
  providedIn: 'root'
})
export class CacheService {
  private cache = new Map<string, CacheEntry<unknown>>();
  private cacheSubject = new BehaviorSubject<Map<string, CacheEntry<unknown>>>(new Map());

  private readonly DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes
  private readonly DEFAULT_MAX_SIZE = 100;

  /**
   * Get data from cache
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if cache entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.updateCacheSubject();
      return null;
    }

    return entry.data as T;
  }

  /**
   * Set data in cache
   */
  set<T>(key: string, data: T, config?: CacheConfig): void {
    const ttl = config?.ttl || this.DEFAULT_TTL;

    // Check cache size limit
    if (this.cache.size >= (config?.maxSize || this.DEFAULT_MAX_SIZE)) {
      this.clearOldest();
    }

    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl
    };

    this.cache.set(key, entry as CacheEntry<unknown>);
    this.updateCacheSubject();
  }

  /**
   * Get data from cache or set it using a provider function
   */
  async getOrSet<T>(
    key: string,
    provider: () => Promise<T>,
    config?: CacheConfig
  ): Promise<T> {
    const cached = this.get<T>(key);

    if (cached !== null) {
      return cached;
    }

    const data = await provider();
    this.set(key, data, config);
    return data;
  }

  /**
   * Get data from cache or set it using an Observable provider
   */
  getOrSetObservable<T>(
    key: string,
    provider: () => Observable<T>,
    config?: CacheConfig
  ): Observable<T> {
    const cached = this.get<T>(key);

    if (cached !== null) {
      return of(cached);
    }

    return provider().pipe(
      tap(data => this.set(key, data, config))
    );
  }

  /**
   * Delete a cache entry
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.updateCacheSubject();
    }
    return deleted;
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
    this.updateCacheSubject();
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Check if key exists in cache (and is not expired)
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Get all cache keys
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Clean expired entries
   */
  cleanExpired(): void {
    const now = Date.now();
    let hasChanges = false;

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
        hasChanges = true;
      }
    }

    if (hasChanges) {
      this.updateCacheSubject();
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; keys: string[] } {
    this.cleanExpired(); // Clean expired entries first
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }

  /**
   * Get cache as observable for reactive programming
   */
  cache$(): Observable<Map<string, CacheEntry<unknown>>> {
    return this.cacheSubject.asObservable();
  }

  private clearOldest(): void {
    if (this.cache.size === 0) return;

    let oldestKey = '';
    let oldestTimestamp = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  private updateCacheSubject(): void {
    this.cacheSubject.next(new Map(this.cache));
  }
}
