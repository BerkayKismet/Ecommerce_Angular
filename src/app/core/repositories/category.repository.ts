import { Injectable } from '@angular/core';
import { BaseRepositoryImpl } from './base.repository';
import { Category } from '../models/category.model';
import { CategoryFilterableAttribute } from '../models/category-filterable-attribute.model';
import { ApiListResponse, ApiResponse } from '../types/backend.types';
import { BACKEND_SERVICE, IBackendService } from '../tokens/backend.token';
import { Inject } from '@angular/core';

// Category with product count interface
interface CategoryWithProductCount extends Category {
  product_count?: number;
}

// Category with subcategory info interface
interface CategoryWithSubcategories extends Category {
  children?: CategoryWithSubcategories[];
  hasSubcategories?: boolean;
  tree?: Category[];
}

// Query response interfaces
interface ProductCountResponse {
  count: number;
}

interface SubcategoryCountResponse {
  parent_id: number;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryRepository extends BaseRepositoryImpl<Category> {
  protected tableName = 'categories';

  constructor(@Inject(BACKEND_SERVICE) supabaseService: IBackendService) {
    super(supabaseService);
  }

  /**
   * Get all root categories (no parent)
   */
  async getRootCategories(): Promise<ApiListResponse<Category>> {
    return this.supabaseService.query<Category>('categories', (query) => {
      return query
        .select('*')
        .is('parent_id', null)
        .order('name');
    });
  }

  /**
   * Get subcategories by parent ID
   */
  async getSubcategories(parentId: number): Promise<ApiListResponse<Category>> {
    return this.supabaseService.query<Category>('categories', (query) => {
      return query
        .select('*')
        .eq('parent_id', parentId)
        .order('name');
    });
  }

  /**
   * Get category by slug
   */
  async getBySlug(slug: string): Promise<ApiResponse<Category>> {
    const { data, error } = await this.supabaseService.query<Category>('categories', (q) =>
      q.select('*').eq('slug', slug).single()
    );

    return { data: data as Category | null, error };
  }

  /**
   * Get category hierarchy (parent and children)
   */
  async getCategoryHierarchy(): Promise<ApiListResponse<CategoryWithSubcategories>> {
    const { data: categories, error } = await this.supabaseService.query<Category>('categories', (q) =>
      q.select('*').order('parent_id', { ascending: true }).order('name')
    );

    if (error) {
      return { data: null, error };
    }

    // Build hierarchy
    const categoryMap = new Map<number, CategoryWithSubcategories>();
    const rootCategories: CategoryWithSubcategories[] = [];

    // First pass: create map
    categories?.forEach((category: Category) => {
      categoryMap.set(category.id, { ...category, children: [] });
    });

    // Second pass: build hierarchy
    categories?.forEach((category: Category) => {
      const categoryWithChildren = categoryMap.get(category.id)!;

      if (category.parent_id) {
        const parent = categoryMap.get(category.parent_id);
        if (parent) {
          parent.children!.push(categoryWithChildren);
        }
      } else {
        rootCategories.push(categoryWithChildren);
      }
    });

    return { data: rootCategories, error: null };
  }

  /**
   * Get categories with product count
   */
  async getCategoriesWithProductCount(): Promise<ApiListResponse<CategoryWithProductCount>> {
    const { data, error } = await this.supabaseService.query<Category & { products: ProductCountResponse[] }>('categories', (q) =>
      q.select(`
        *,
        products(count)
      `).order('name')
    );

    if (error) {
      return { data: null, error };
    }

    const categoriesWithCount = data?.map((category) => ({
      ...category,
      product_count: category.products?.[0]?.count || 0,
      products: undefined // Remove the products array from final result
    })) as CategoryWithProductCount[];

    return { data: categoriesWithCount, error: null };
  }

  /**
   * Check if category has subcategories
   */
  async hasSubcategories(categoryId: number): Promise<boolean> {
    const { data, error } = await this.supabaseService.query<{ id: number }>('categories', (q) =>
      q.select('id').eq('parent_id', categoryId).limit(1)
    );

    return Boolean(!error && data && data.length > 0);
  }

  /**
   * Get categories with subcategory flags (optimized for performance)
   */
  async getCategoriesWithSubcategoryFlags(parentId?: number): Promise<ApiListResponse<CategoryWithSubcategories>> {
    // Ana kategorileri getir
    const { data: categories, error: categoriesError } = parentId
      ? await this.supabaseService.query<Category>('categories', (q) =>
          q.select('*').eq('parent_id', parentId).order('name')
        )
      : await this.supabaseService.query<Category>('categories', (q) =>
          q.select('*').is('parent_id', null).order('name')
        );

    if (categoriesError) {
      return { data: null, error: categoriesError };
    }

    if (!categories || categories.length === 0) {
      return { data: [], error: null };
    }

    // Tüm kategorilerin alt kategori sayılarını tek sorguda getir
    const categoryIds = (categories as Category[]).map((c: Category) => c.id);
    const { data: subcategoryCounts, error: countsError } = await this.supabaseService.query<SubcategoryCountResponse>('categories', (q) =>
      q.select('parent_id').in('parent_id', categoryIds)
    );

    if (countsError) {
      return { data: null, error: countsError };
    }

    // Alt kategori sayılarını map'e çevir
    const subcategoryCountMap = new Map<number, number>();
    subcategoryCounts?.forEach((item: SubcategoryCountResponse) => {
      const count = subcategoryCountMap.get(item.parent_id) || 0;
      subcategoryCountMap.set(item.parent_id, count + 1);
    });

    // Kategorilere hasSubcategories flag'ini ekle
    const categoriesWithFlags = (categories as Category[]).map((category: Category) => ({
      ...category,
      hasSubcategories: subcategoryCountMap.has(category.id) && subcategoryCountMap.get(category.id)! > 0
    }));

    return { data: categoriesWithFlags, error: null };
  }

  // Alias for backwards compatibility
  async getSubcategoriesWithFlags(parentId: number): Promise<ApiListResponse<CategoryWithSubcategories>> {
    return this.getCategoriesWithSubcategoryFlags(parentId);
  }

  /**
   * Get category tree using the Supabase function (optimized)
   */
  async getCategoryTree(rootId: number): Promise<ApiListResponse<Category>> {
    const { data, error } = await this.supabaseService.rpc<Category[]>('get_category_tree', { root_id: rootId });

    return { data: data as Category[] | null, error };
  }

  /**
   * Get category breadcrumb (parent hierarchy)
   */
  async getCategoryBreadcrumb(categoryId: number): Promise<ApiListResponse<Category>> {
    const breadcrumb: Category[] = [];
    let currentId: number | null = categoryId;

    try {
      while (currentId) {
        const { data: category, error } = await this.getById(currentId);
        if (error || !category) break;

        breadcrumb.unshift(category);
        currentId = category.parent_id ?? null;
      }

      return { data: breadcrumb, error: null };
    } catch (error: any) {
      return { data: null, error };
    }
  }

  /**
   * Get category filterable attributes
   */
  async getCategoryFilterableAttributes(categoryId: number): Promise<ApiListResponse<CategoryFilterableAttribute>> {
    return this.supabaseService.query<CategoryFilterableAttribute>('category_filterable_attributes', (query) => {
      return query
        .select('*')
        .eq('category_id', categoryId)
        .order('display_order');
    });
  }

  /**
   * Get root categories with tree structure (using get_category_tree for performance)
   */
  async getRootCategoriesWithTree(): Promise<ApiListResponse<CategoryWithSubcategories>> {
    // Önce root kategorileri getir
    const { data: rootCategories, error: rootError } = await this.getRootCategories();

    if (rootError || !rootCategories) {
      return { data: null, error: rootError };
    }

    // Her root kategori için tree'yi getir ve hasSubcategories flag'ini ekle
    const enrichedCategories = await Promise.all(
      rootCategories.map(async (category) => {
        const { data: tree, error: treeError } = await this.getCategoryTree(category.id);

        return {
          ...category,
          hasSubcategories: Boolean(tree && tree.length > 1), // tree contains the category itself, so > 1 means it has children
          tree: treeError ? undefined : tree || undefined
        };
      })
    );

    return { data: enrichedCategories, error: null };
  }
}
