import { Injectable } from '@angular/core';
import { BaseRepositoryImpl, CacheOptions } from './base.repository';
import { Product } from '../models/product.model';
import { ApiListResponse, ApiResponse } from '../types/backend.types';
import { BACKEND_SERVICE, IBackendService } from '../tokens/backend.token';
import { Inject } from '@angular/core';
import { CategoryRepository } from './category.repository';

export interface ProductFilters {
  categoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  inStock?: boolean;
  isFeatured?: boolean; // featured product filter
  type?: 'newest' | 'sale' | 'featured'; // product type filter for home page sections
  attributes?: Record<string, string | number | boolean>; // Kategori özelliklerine göre dinamik filtreler
}

export interface ProductSortOptions {
  field: 'name' | 'created_at' | 'price';
  direction: 'asc' | 'desc';
}

@Injectable({
  providedIn: 'root'
})
export class ProductRepository extends BaseRepositoryImpl<Product> {
  protected tableName = 'products';

  constructor(
    @Inject(BACKEND_SERVICE) supabaseService: IBackendService,
    private categoryRepository: CategoryRepository
  ) {
    super(supabaseService);
  }

  /**
   * Get product by id with related images and variants
   */
  async getByIdWithRelations(id: number): Promise<ApiResponse<Product>> {
    const { data, error } = await this.supabaseService.query<Product>('products', (q) =>
      q
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `)
        .eq('id', id)
        .single()
    );

    return { data: data as Product | null, error };
  }

  /**
   * Get products with filters and sorting - with cache support
   */
  async getFilteredProducts(
    filters?: ProductFilters,
    sort?: ProductSortOptions,
    page = 1,
    limit = 20,
    options?: CacheOptions
  ): Promise<ApiListResponse<Product>> {
    // Create cache key based on all parameters
    const cacheKey = this.createFilterCacheKey(filters, sort, page, limit);

    if (options?.useCache) {
      return this.cacheService.getOrSet(
        cacheKey,
        () => this.executeFilteredProductsQuery(filters, sort, page, limit),
        { ttl: options.ttl || 600 } // 10 minutes default for filtered results
      );
    }

    return this.executeFilteredProductsQuery(filters, sort, page, limit);
  }

  private createFilterCacheKey(
    filters?: ProductFilters,
    sort?: ProductSortOptions,
    page = 1,
    limit = 20
  ): string {
    const filterParts = [
      `page:${page}`,
      `limit:${limit}`,
      filters?.categoryId ? `cat:${filters.categoryId}` : '',
      filters?.minPrice !== undefined ? `minP:${filters.minPrice}` : '',
      filters?.maxPrice !== undefined ? `maxP:${filters.maxPrice}` : '',
      filters?.search ? `search:${encodeURIComponent(filters.search.toLowerCase())}` : '',
      filters?.inStock !== undefined ? `stock:${filters.inStock}` : '',
      filters?.isFeatured !== undefined ? `featured:${filters.isFeatured}` : '',
      filters?.type ? `type:${filters.type}` : '',
      filters?.attributes ? `attr:${encodeURIComponent(JSON.stringify(filters.attributes))}` : '',
      sort ? `sort:${sort.field}:${sort.direction}` : ''
    ].filter(Boolean).join('_');

    return `${this.tableName}_filtered_${filterParts}`;
  }

  private async executeFilteredProductsQuery(
    filters?: ProductFilters,
    sort?: ProductSortOptions,
    page = 1,
    limit = 20
  ): Promise<ApiListResponse<Product>> {
    // If categoryId filter is provided, get all descendant categories first
    let categoryIds: number[] | undefined;
    if (filters?.categoryId) {
      const { data: categoryTree, error: treeError } = await this.categoryRepository.getCategoryTree(filters.categoryId);

      if (!treeError && categoryTree && categoryTree.length > 0) {
        categoryIds = categoryTree.map(cat => cat.id);
      } else {
        categoryIds = [filters.categoryId]; // Fallback to just the selected category
      }
    }

    // For price sorting, get products first then sort in memory
    const { data: products, error } = await this.supabaseService.query<Product>('products', (query) => {
      let builder = query.select(`
        *,
        product_images(*),
        product_variants(*)
      `, { count: 'exact' });

      // Apply category filter using the category IDs
      if (categoryIds && categoryIds.length > 0) {
        builder = builder.in('category_id', categoryIds);
      }

      // Apply basic filters
      if (filters?.search) {
        builder = builder.ilike('name', `%${filters.search}%`);
      }

      // Apply is_featured filter
      if (filters?.isFeatured !== undefined) {
        builder = builder.eq('is_featured', filters.isFeatured);
      }

      // Apply type filter for home page sections
      if (filters?.type) {
        switch (filters.type) {
          case 'featured':
            builder = builder.eq('is_featured', true);
            break;
          case 'sale':
            // Filter will be applied after data retrieval for sale products
            // since we need to check product_variants for sale_price
            break;
          case 'newest':
            // For newest, we'll sort by created_at descending (applied below)
            break;
        }
      }

      // Price filters will be applied after data retrieval
      // Note: inStock filter is handled after data retrieval since
      // Supabase nested relation filtering is complex

      // Note: Attribute filters are handled after data retrieval to avoid
      // JSONB operator compatibility issues

      // Apply non-price sorting at database level
      if (sort && sort.field !== 'price') {
        builder = builder.order(sort.field, { ascending: sort.direction === 'asc' });
      } else if (!sort) {
        builder = builder.order('created_at', { ascending: false });
      }

      // For price sorting, we'll get all products and sort in memory due to pagination
      if (sort?.field === 'price') {
        // Get more products to handle pagination after sorting
        const expandedLimit = Math.max(limit * 5, 100); // Get more products for sorting
        const from = 0; // Start from beginning
        const to = expandedLimit - 1;
        builder = builder.range(from, to);
      } else {
        // Apply pagination for non-price sorting
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        builder = builder.range(from, to);
      }

      return builder;
    });

    if (error || !products) {
      return { data: null, error };
    }

    // Apply inStock filter after data retrieval
    let filteredProducts = products;
    if (filters?.inStock !== undefined) {
      if (filters.inStock) {
        // Show only products with stock
        filteredProducts = filteredProducts.filter(product =>
          product.product_variants &&
          product.product_variants.some(variant =>
            variant.stock_quantity !== undefined &&
            variant.stock_quantity !== null &&
            variant.stock_quantity > 0
          )
        );
      } else {
        // Show only products without stock
        filteredProducts = filteredProducts.filter(product =>
          !product.product_variants ||
          product.product_variants.length === 0 ||
          product.product_variants.every(variant =>
            variant.stock_quantity === undefined ||
            variant.stock_quantity === null ||
            variant.stock_quantity <= 0
          )
        );
      }
    }

    // Apply type filter for sale products after data retrieval
    if (filters?.type === 'sale') {
      filteredProducts = filteredProducts.filter(product =>
        product.product_variants &&
        product.product_variants.some(variant =>
          variant.sale_price &&
          variant.sale_price > 0 &&
          variant.sale_price < variant.price
        )
      );
    }

    // Apply attribute filters after data retrieval
    if (filters?.attributes && Object.keys(filters.attributes).length > 0) {
      filteredProducts = filteredProducts.filter(product => {
        if (!product.attributes || typeof product.attributes !== 'object') return false;

        return Object.entries(filters.attributes!).every(([key, value]) => {
          // Skip empty or null filters
          if (value === null || value === undefined || value === '') return true;

          const productAttrValue = product.attributes && product.attributes[key];
          if (productAttrValue === null || productAttrValue === undefined) return false;

          if (Array.isArray(value)) {
            // Checkbox filters - check if product attribute matches any selected value
            if (value.length === 0) return true;

            if (Array.isArray(productAttrValue)) {
              // Product attribute is also an array - check for intersection
              return value.some(v => productAttrValue.includes(v));
            } else {
              // Product attribute is a single value - check if it matches any filter value
              return value.some(v =>
                String(productAttrValue).toLowerCase().includes(String(v).toLowerCase())
              );
            }
          } else {
            // Text/select filters - check if product attribute contains the search value
            return String(productAttrValue).toLowerCase().includes(String(value).toLowerCase());
          }
        });
      });
    }

    // Apply price filters after data retrieval
    if (filters?.minPrice || filters?.maxPrice) {
      filteredProducts = filteredProducts.filter(product => {
        if (!product.product_variants || product.product_variants.length === 0) {
          return false;
        }

        const minProductPrice = this.getMinProductPrice(product);

        if (filters.minPrice && minProductPrice < filters.minPrice) {
          return false;
        }

        if (filters.maxPrice && minProductPrice > filters.maxPrice) {
          return false;
        }

        return true;
      });
    }

    // If price sorting, sort products in memory and apply pagination
    if (sort?.field === 'price') {
      const sortedProducts = this.sortProductsByPrice(filteredProducts, sort.direction);

      // Apply pagination after sorting
      const from = (page - 1) * limit;
      const to = from + limit;
      const paginatedProducts = sortedProducts.slice(from, to);

      return {
        data: paginatedProducts,
        error: null,
        count: filteredProducts.length // Use filtered count
      };
    }

    // For non-price sorting, return filtered products
    return {
      data: filteredProducts,
      error: null,
      count: filteredProducts.length // Use filtered count
    };
  }

  /**
   * Sort products by their minimum variant price
   */
  private sortProductsByPrice(products: Product[], direction: 'asc' | 'desc'): Product[] {
    return products.sort((a, b) => {
      const priceA = this.getMinProductPrice(a);
      const priceB = this.getMinProductPrice(b);

      if (direction === 'asc') {
        return priceA - priceB;
      } else {
        return priceB - priceA;
      }
    });
  }

  /**
   * Get minimum price from product variants
   */
  private getMinProductPrice(product: Product): number {
    if (!product.product_variants || product.product_variants.length === 0) {
      return 0;
    }

    const prices = product.product_variants
      .map(variant => variant.sale_price || variant.price)
      .filter((price): price is number => price !== null && price !== undefined && price > 0);

    if (prices.length === 0) {
      return 0;
    }

    return Math.min(...prices);
  }

  /**
   * Get product by slug with all related data
   */
  async getBySlug(slug: string): Promise<ApiResponse<Product>> {
    const { data, error } = await this.supabaseService.query<Product>('products', (q) =>
      q
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `)
        .eq('slug', slug)
        .single()
    );

    return { data: data as Product | null, error };
  }

  /**
   * Get products by category (including subcategories)
   */
  async getByCategory(categoryId: number, limit = 20): Promise<ApiListResponse<Product>> {
    // Get all descendant category IDs including the selected category
    const { data: categoryTree, error: treeError } = await this.categoryRepository.getCategoryTree(categoryId);

    return this.supabaseService.query<Product>('products', (query) => {
      let builder = query
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `, { count: 'exact' });

      if (!treeError && categoryTree && categoryTree.length > 0) {
        const categoryIds = categoryTree.map(cat => cat.id);
        builder = builder.in('category_id', categoryIds);
      } else {
        // Fallback to just the selected category if tree fetch fails
        builder = builder.eq('category_id', categoryId);
      }

      return builder
        .order('created_at', { ascending: false })
        .limit(limit);
    });
  }

  /**
   * Get newest products (can be used as featured)
   */
  async getNewestProducts(limit = 10): Promise<ApiListResponse<Product>> {
    return this.supabaseService.query<Product>('products', (query) => {
      return query
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `)
        .order('created_at', { ascending: false })
        .limit(limit);
    });
  }

  /**
   * Get featured products
   */
  async getFeaturedProducts(limit = 10): Promise<ApiListResponse<Product>> {
    return this.supabaseService.query<Product>('products', (query) => {
      return query
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `)
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(limit);
    });
  }

  /**
   * Search products by name
   */
  async searchProducts(searchTerm: string, limit = 20): Promise<ApiListResponse<Product>> {
    return this.supabaseService.query<Product>('products', (query) => {
      return query
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `, { count: 'exact' })
        .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
        .order('name')
        .limit(limit);
    });
  }

  /**
   * Get related products based on category (including subcategories)
   */
  async getRelatedProducts(productId: number, categoryId: number, limit = 6): Promise<ApiListResponse<Product>> {
    // Get all descendant category IDs including the selected category
    const { data: categoryTree, error: treeError } = await this.categoryRepository.getCategoryTree(categoryId);

    return this.supabaseService.query<Product>('products', (query) => {
      let builder = query
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `, { count: 'exact' })
        .neq('id', productId);

      if (!treeError && categoryTree && categoryTree.length > 0) {
        const categoryIds = categoryTree.map(cat => cat.id);
        builder = builder.in('category_id', categoryIds);
      } else {
        // Fallback to just the selected category if tree fetch fails
        builder = builder.eq('category_id', categoryId);
      }

      return builder
        .order('created_at', { ascending: false })
        .limit(limit);
    });
  }

  /**
   * Get products on sale (with sale_price)
   */
  async getProductsOnSale(limit = 10): Promise<ApiListResponse<Product>> {
    // First, get all products with variants
    const { data: products, error } = await this.supabaseService.query<Product>('products', (query) => {
      return query
        .select(`
          *,
          product_images(*),
          product_variants(*)
        `)
        .order('created_at', { ascending: false });
    });

    if (error || !products) {
      return { data: null, error };
    }

    // Filter products that have at least one variant with sale_price
    const saleProducts = products.filter(product =>
      product.product_variants &&
      product.product_variants.some(variant =>
        variant.sale_price !== null &&
        variant.sale_price !== undefined &&
        variant.sale_price > 0
      )
    );

    // Apply limit
    const limitedProducts = saleProducts.slice(0, limit);

    return {
      data: limitedProducts,
      error: null,
      count: saleProducts.length
    };
  }

  /**
   * Get best-selling products based on order items
   */
  async getBestSellingProducts(limit = 10): Promise<ApiListResponse<Product>> {
    try {
      // Call the database function to get best-selling products
  const { data, error } = await this.supabaseService.rpc('get_best_selling_products', { limit_count: limit });

      if (error) {
        console.error('Error fetching best-selling products:', error);
        return { data: null, error };
      }

      // The RPC function should return products with their variant and image data
      return {
        data: data as Product[],
        error: null,
        count: Array.isArray(data) ? data.length : 0
      };
    } catch (error) {
      console.error('Error in getBestSellingProducts:', error);
      return { data: null, error: error as any };
    }
  }
}
