import { Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest, debounceTime, distinctUntilChanged } from 'rxjs';
import { ProductRepository, ProductFilters, ProductSortOptions } from '../../../core/repositories/product.repository';
import { Product } from '../../../core/models/product.model';

export interface ProductListState {
  products: Product[];
  loading: boolean;
  error: string | null;
  totalCount: number;
  currentPage: number;
  hasMore: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  // State management
  private stateSubject = new BehaviorSubject<ProductListState>({
    products: [],
    loading: false,
    error: null,
    totalCount: 0,
    currentPage: 1,
    hasMore: true
  });

  public state$ = this.stateSubject.asObservable();

  // Filters and sorting
  private filtersSubject = new BehaviorSubject<ProductFilters>({});
  private sortSubject = new BehaviorSubject<ProductSortOptions>({ field: 'created_at', direction: 'desc' });
  private searchSubject = new BehaviorSubject<string>('');

  public filters$ = this.filtersSubject.asObservable();
  public sort$ = this.sortSubject.asObservable();
  public search$ = this.searchSubject.asObservable();

  private readonly pageSize = 20;

  constructor(private productRepository: ProductRepository) {
    this.setupAutoSearch();
  }

  private setupAutoSearch(): void {
    // Auto-search when filters, sort, or search term changes
    combineLatest([
      this.filters$,
      this.sort$,
      this.search$.pipe(debounceTime(300), distinctUntilChanged())
    ]).subscribe(([filters, sort, search]) => {
      // Combine filters with search term, removing undefined search
      const combinedFilters = { ...filters };
      if (search && search.trim() !== '') {
        combinedFilters.search = search.trim();
      } else {
        delete combinedFilters.search;
      }
      this.loadProducts(combinedFilters, sort, 1, true);
    });
  }

  /**
   * Load products with filters and sorting
   */
  async loadProducts(
    filters?: ProductFilters,
    sort?: ProductSortOptions,
    page = 1,
    reset = false
  ): Promise<void> {
    const currentState = this.stateSubject.value;

    this.updateState({
      loading: true,
      error: null,
      ...(reset && { products: [], currentPage: 1 })
    });

    try {
      const response = await this.productRepository.getFilteredProducts(
        filters,
        sort,
        page,
        this.pageSize
      );

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Ürünler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      const products = response.data || [];
      const totalCount = response.count || 0;

      this.updateState({
        products: reset ? products : [...currentState.products, ...products],
        loading: false,
        totalCount,
        currentPage: page,
        hasMore: products.length === this.pageSize && (currentState.products.length + products.length) < totalCount
      });
    } catch (error) {
      console.error('Product service error:', error);
      this.updateState({
        loading: false,
        error: error instanceof Error ? error.message : 'Ürünler yüklenirken hata oluştu'
      });
    }
  }

  /**
   * Load more products (pagination)
   */
  async loadMore(): Promise<void> {
    const currentState = this.stateSubject.value;

    if (!currentState.hasMore || currentState.loading) {
      return;
    }

    const filters = this.filtersSubject.value;
    const sort = this.sortSubject.value;
    const search = this.searchSubject.value;
    const combinedFilters = { ...filters, search: search || undefined };

    await this.loadProducts(combinedFilters, sort, currentState.currentPage + 1, false);
  }

  /**
   * Get single product by ID
   */
  async getProduct(id: number): Promise<Product | null> {
    try {
      const response = await this.productRepository.getById(id, `
        *,
        product_images(*),
        product_variants(*)
      `);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Ürün yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      return response.data;
    } catch (error) {
      console.error('Error fetching product:', error);
      return null;
    }
  }

  /**
   * Get product by slug
   */
  async getProductBySlug(slug: string): Promise<Product | null> {
    try {
      const response = await this.productRepository.getBySlug(slug);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Ürün yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      return response.data;
    } catch (error) {
      console.error('Error fetching product by slug:', error);
      return null;
    }
  }

  /**
   * Get featured products (marked as featured in DB)
   */
  async getFeaturedProducts(limit = 10): Promise<Product[]> {
    try {
      const response = await this.productRepository.getFeaturedProducts(limit);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Öne çıkan ürünler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      return response.data || [];
    } catch (error) {
      console.error('Error fetching featured products:', error);
      return [];
    }
  }

  /**
   * Get newest products
   */
  async getNewestProducts(limit = 10): Promise<Product[]> {
    try {
      const response = await this.productRepository.getNewestProducts(limit);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Yeni ürünler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      return response.data || [];
    } catch (error) {
      console.error('Error fetching newest products:', error);
      return [];
    }
  }

  /**
   * Get related products
   */
  async getRelatedProducts(productId: number, categoryId: number, limit = 6): Promise<Product[]> {
    try {
      const response = await this.productRepository.getRelatedProducts(productId, categoryId, limit);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'İlgili ürünler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      return response.data || [];
    } catch (error) {
      console.error('Error fetching related products:', error);
      return [];
    }
  }

  /**
   * Search products
   */
  async searchProducts(searchTerm: string, limit = 20): Promise<Product[]> {
    try {
      const response = await this.productRepository.searchProducts(searchTerm, limit);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Ürün arama hatası';
        throw new Error(errorMessage);
      }

      return response.data || [];
    } catch (error) {
      console.error('Error searching products:', error);
      return [];
    }
  }

  /**
   * Update filters
   */
  setFilters(filters: ProductFilters): void {
    this.filtersSubject.next(filters);
  }

  /**
   * Update sort options
   */
  setSort(sort: ProductSortOptions): void {
    this.sortSubject.next(sort);
  }

  /**
   * Update search term
   */
  setSearch(search: string): void {
    this.searchSubject.next(search);
  }

  /**
   * Clear all filters and search
   */
  clearFilters(): void {
    this.filtersSubject.next({});
    this.sortSubject.next({ field: 'created_at', direction: 'desc' });
    this.searchSubject.next('');
  }

  /**
   * Reset state
   */
  resetState(): void {
    this.stateSubject.next({
      products: [],
      loading: false,
      error: null,
      totalCount: 0,
      currentPage: 1,
      hasMore: true
    });
  }

  // Helper methods

  /**
   * Get price range for a product (considering discounted prices)
   */
  getProductPriceRange(product: Product): { min: number; max: number; hasDiscount: boolean } | null {
    if (!product.product_variants || product.product_variants.length === 0) {
      return null;
    }

    // İndirimli fiyatı olanlar için indirimli fiyatı, olmayanlar için normal fiyatı kullan
    const prices = product.product_variants
      .map(variant => variant.sale_price || variant.price)
      .filter((price): price is number => price !== null && price !== undefined);

    if (prices.length === 0) {
      return null;
    }

    // İndirim var mı kontrol et
    const hasDiscount = product.product_variants.some(variant =>
      variant.sale_price && variant.price && variant.sale_price < variant.price
    );

    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      hasDiscount
    };
  }

  /**
   * Get original price range for a product (before discount)
   */
  getProductOriginalPriceRange(product: Product): { min: number; max: number } | null {
    if (!product.product_variants || product.product_variants.length === 0) {
      return null;
    }

    const prices = product.product_variants
      .map(variant => variant.price)
      .filter((price): price is number => price !== null && price !== undefined);

    if (prices.length === 0) {
      return null;
    }

    return {
      min: Math.min(...prices),
      max: Math.max(...prices)
    };
  }

  /**
   * Get the maximum discount rate for a product
   */
  getProductMaxDiscountRate(product: Product): number {
    if (!product.product_variants || product.product_variants.length === 0) {
      return 0;
    }

    const discountRates = product.product_variants
      .map(variant => variant.discount_rate || 0)
      .filter(rate => rate > 0);

    return discountRates.length > 0 ? Math.max(...discountRates) : 0;
  }

  /**
   * Check if product has any discounted variants
   */
  hasProductDiscount(product: Product): boolean {
    if (!product.product_variants || product.product_variants.length === 0) {
      return false;
    }

    return product.product_variants.some(variant =>
      variant.discount_rate && variant.discount_rate > 0
    );
  }

  /**
   * Check if product is in stock
   */
  isProductInStock(product: Product): boolean {
    if (!product.product_variants || product.product_variants.length === 0) {
      return false;
    }

    return product.product_variants.some(variant => (variant.stock_quantity || 0) > 0);
  }

  /**
   * Check if product is featured
   */
  isProductFeatured(product: Product): boolean {
    return product.is_featured === true;
  }

  /**
   * Get product main image
   */
  getProductMainImage(product: Product): string | null {
    if (!product.product_images || product.product_images.length === 0) {
      return null;
    }

    // Sort by display_order and get first
    const sortedImages = product.product_images.sort((a, b) =>
      (a.display_order || 999) - (b.display_order || 999)
    );

    return sortedImages[0].image_url;
  }

  private updateState(partialState: Partial<ProductListState>): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      ...partialState
    });
  }
}
