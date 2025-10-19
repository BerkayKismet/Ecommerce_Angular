import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { CategoryRepository } from '../../../core/repositories/category.repository';
import { Category } from '../../../core/models/category.model';
import { PerformanceService } from '../../../core/services/performance.service';

export interface CategoryState {
  categories: (Category & { children?: Category[] })[];
  rootCategories: (Category & { hasSubcategories?: boolean; tree?: Category[] })[];
  loading: boolean;
  error: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  // State management
  private stateSubject = new BehaviorSubject<CategoryState>({
    categories: [],
    rootCategories: [],
    loading: false,
    error: null
  });

  public state$ = this.stateSubject.asObservable();

  // Cache for individual categories
  private categoryCache = new Map<number, Category>();
  private slugCache = new Map<string, Category>();
  private subcategoryCache = new Map<number, Category[]>();
  private categoryTreeCache = new Map<number, Category[]>();
  private rootCategoriesCache: (Category & { hasSubcategories?: boolean; tree?: Category[] })[] | null = null;

  constructor(
    private categoryRepository: CategoryRepository,
    private performanceService: PerformanceService
  ) {
    this.loadCategories();
  }

  /**
   * Load all categories with hierarchy
   */
  async loadCategories(): Promise<void> {
    this.updateState({ loading: true, error: null });

    try {
      // Cache'leri temizle
      this.categoryCache.clear();
      this.slugCache.clear();
      this.subcategoryCache.clear();
      this.categoryTreeCache.clear();
      this.rootCategoriesCache = null;

      // Performance monitoring ile yükle
      const [hierarchyResponse, rootCategoriesResponse] = await this.performanceService.measureAsync(
        'loadCategories',
        () => Promise.all([
          this.categoryRepository.getCategoryHierarchy(),
          this.categoryRepository.getRootCategoriesWithTree()
        ]),
        'Loading categories with optimized tree structure'
      );

      if (hierarchyResponse.error) {
        const errorMessage = typeof hierarchyResponse.error === 'object' && hierarchyResponse.error && 'message' in hierarchyResponse.error
          ? (hierarchyResponse.error as any).message
          : 'Kategori hiyerarşisi yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      if (rootCategoriesResponse.error) {
        const errorMessage = typeof rootCategoriesResponse.error === 'object' && rootCategoriesResponse.error && 'message' in rootCategoriesResponse.error
          ? (rootCategoriesResponse.error as any).message
          : 'Ana kategoriler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      const categories = hierarchyResponse.data || [];
      const rootCategories = rootCategoriesResponse.data || [];

      // Update cache
      this.updateCache(categories);

      // Cache root categories with tree data
      this.rootCategoriesCache = rootCategories;

      // Cache individual trees
      rootCategories.forEach(rootCategory => {
        if (rootCategory.tree) {
          this.categoryTreeCache.set(rootCategory.id, rootCategory.tree);
        }
      });

      this.updateState({
        categories,
        rootCategories,
        loading: false
      });

      // Successfully loaded categories without caching for better performance
    } catch (error) {
      this.updateState({
        loading: false,
        error: error instanceof Error ? error.message : 'Kategoriler yüklenirken hata oluştu'
      });
    }
  }

  /**
   * Get category by ID (with caching)
   */
  async getCategory(id: number): Promise<Category | null> {
    // Check cache first
    if (this.categoryCache.has(id)) {
      return this.categoryCache.get(id)!;
    }

    try {
      const response = await this.categoryRepository.getById(id);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Kategori yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      if (response.data) {
        this.categoryCache.set(id, response.data);
        this.slugCache.set(response.data.slug, response.data);
      }

      return response.data;
    } catch (error) {
      console.error('Error fetching category:', error);
      return null;
    }
  }

  /**
   * Get category by slug (with caching)
   */
  async getCategoryBySlug(slug: string): Promise<Category | null> {
    // Check cache first
    if (this.slugCache.has(slug)) {
      return this.slugCache.get(slug)!;
    }

    try {
      const response = await this.categoryRepository.getBySlug(slug);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Kategori slug ile yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      if (response.data) {
        this.categoryCache.set(response.data.id, response.data);
        this.slugCache.set(response.data.slug, response.data);
      }

      return response.data;
    } catch (error) {
      console.error('Error fetching category by slug:', error);
      return null;
    }
  }

  /**
   * Get root categories with tree structure (optimized)
   */
  async getRootCategories(): Promise<(Category & { hasSubcategories?: boolean })[]> {
    // Cache'den kontrol et
    if (this.rootCategoriesCache) {
      return this.rootCategoriesCache;
    }

    try {
      const response = await this.categoryRepository.getRootCategoriesWithTree();

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Ana kategoriler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      const categories = response.data || [];

      // Cache'e kaydet
      this.rootCategoriesCache = categories;

      // Individual cache'i de güncelle
      categories.forEach(category => {
        this.categoryCache.set(category.id, category);
        this.slugCache.set(category.slug, category);

        // Tree cache'i de güncelle
        if (category.tree) {
          this.categoryTreeCache.set(category.id, category.tree);
        }
      });

      return categories;
    } catch (error) {
      console.error('Error fetching root categories:', error);
      return [];
    }
  }

  /**
   * Get subcategories (optimized)
   */
  async getSubcategories(parentId: number): Promise<Category[]> {
    // Cache'den kontrol et
    if (this.subcategoryCache.has(parentId)) {
      return this.subcategoryCache.get(parentId)!;
    }

    try {
      const response = await this.categoryRepository.getSubcategoriesWithFlags(parentId);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Alt kategoriler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      const categories = response.data || [];

      // Cache'e kaydet
      this.subcategoryCache.set(parentId, categories);

      // Individual cache'i de güncelle
      categories.forEach((category: Category) => {
        this.categoryCache.set(category.id, category);
        this.slugCache.set(category.slug, category);
      });

      return categories;
    } catch (error) {
      console.error('Error fetching subcategories:', error);
      return [];
    }
  }

  /**
   * Get categories with product count
   */
  async getCategoriesWithProductCount(): Promise<(Category & { product_count?: number })[]> {
    try {
      const response = await this.categoryRepository.getCategoriesWithProductCount();

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Ürün sayısı ile kategoriler yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      return response.data || [];
    } catch (error) {
      console.error('Error fetching categories with product count:', error);
      return [];
    }
  }

  /**
   * Get category tree (using optimized Supabase function)
   */
  async getCategoryTree(rootId: number): Promise<Category[]> {
    // Cache'den kontrol et
    if (this.categoryTreeCache.has(rootId)) {
      console.log(`Category tree for ${rootId} loaded from cache`);
      return this.categoryTreeCache.get(rootId)!;
    }

    const cachedTree = this.categoryTreeCache.get(rootId);
    if (cachedTree) {
      return cachedTree;
    }

    try {
      const response = await this.categoryRepository.getCategoryTree(rootId);

      if (response.error) {
        const errorMessage = typeof response.error === 'object' && response.error && 'message' in response.error
          ? (response.error as any).message
          : 'Kategori ağacı yüklenirken hata oluştu';
        throw new Error(errorMessage);
      }

      const tree = response.data || [];

      // Cache'e kaydet
      this.categoryTreeCache.set(rootId, tree);

      // Individual cache'i de güncelle
      tree.forEach(category => {
        this.categoryCache.set(category.id, category);
        this.slugCache.set(category.slug, category);
      });

      return tree;
    } catch (error) {
      console.error('Error fetching category tree:', error);
      return [];
    }
  }

  /**
   * Check if category has subcategories (using cache first)
   */
  async hasSubcategories(categoryId: number): Promise<boolean> {
    // Önce root categories cache'den kontrol et
    if (this.rootCategoriesCache) {
      const rootCategory = this.rootCategoriesCache.find(c => c.id === categoryId);
      if (rootCategory && rootCategory.hasSubcategories !== undefined) {
        return rootCategory.hasSubcategories;
      }
    }

    // Subcategory cache'den kontrol et
    if (this.subcategoryCache.has(categoryId)) {
      const subcategories = this.subcategoryCache.get(categoryId)!;
      return subcategories.length > 0;
    }

    // Tree cache'den kontrol et
    if (this.categoryTreeCache.has(categoryId)) {
      const tree = this.categoryTreeCache.get(categoryId)!;
      // Tree'de level 1+ olan kategoriler varsa alt kategori var demektir
      return tree.some(cat => (cat.level || 0) > 0);
    }

    try {
      return await this.categoryRepository.hasSubcategories(categoryId);
    } catch (error) {
      console.error('Error checking subcategories:', error);
      return false;
    }
  }

  /**
   * Get category breadcrumb
   */
  async getCategoryBreadcrumb(categoryId: number): Promise<Category[]> {
    const breadcrumb: Category[] = [];
    let currentCategoryId: number | null = categoryId;

    while (currentCategoryId) {
      const category = await this.getCategory(currentCategoryId);

      if (!category) {
        break;
      }

      breadcrumb.unshift(category);
      currentCategoryId = category.parent_id || null;
    }

    return breadcrumb;
  }

  /**
   * Search categories by name
   */
  searchCategories(searchTerm: string): Category[] {
    const currentState = this.stateSubject.value;
    const allCategories = this.flattenCategories(currentState.categories);

    return allCategories.filter(category =>
      category.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }

  /**
   * Get popular categories (those with most products)
   */
  async getPopularCategories(limit = 6): Promise<(Category & { product_count?: number })[]> {
    try {
      const categoriesWithCount = await this.getCategoriesWithProductCount();

      return categoriesWithCount
        .filter(cat => (cat.product_count || 0) > 0)
        .sort((a, b) => (b.product_count || 0) - (a.product_count || 0))
        .slice(0, limit);
    } catch (error) {
      console.error('Error fetching popular categories:', error);
      return [];
    }
  }

  /**
   * Refresh categories
   */
  async refreshCategories(): Promise<void> {
    // Tüm cache'leri temizle
    this.categoryCache.clear();
    this.slugCache.clear();
    this.subcategoryCache.clear();
    this.categoryTreeCache.clear();
    this.rootCategoriesCache = null;

    await this.loadCategories();
  }

  // Helper methods

  /**
   * Flatten nested categories
   */
  private flattenCategories(categories: (Category & { children?: Category[] })[]): Category[] {
    const result: Category[] = [];

    const flatten = (cats: (Category & { children?: Category[] })[]) => {
      cats.forEach(category => {
        result.push(category);
        if (category.children) {
          flatten(category.children);
        }
      });
    };

    flatten(categories);
    return result;
  }

  /**
   * Update cache with categories
   */
  private updateCache(categories: (Category & { children?: Category[] })[]): void {
    const flatCategories = this.flattenCategories(categories);

    flatCategories.forEach(category => {
      this.categoryCache.set(category.id, category);
      this.slugCache.set(category.slug, category);
    });
  }

  /**
   * Update state
   */
  private updateState(partialState: Partial<CategoryState>): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      ...partialState
    });
  }
}
