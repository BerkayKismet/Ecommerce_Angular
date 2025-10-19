// Kategori modeli - product.model.ts'den taşındı
export interface Category {
  id: number; // bigint in DB
  name: string;
  slug: string;
  parent_id?: number; // nullable in DB, bigint type
  hasSubcategories?: boolean; // computed field
  level?: number; // get_category_tree fonksiyonu için
  children?: Category[]; // nested structure için
}

// Category tree için tip
export interface CategoryTree extends Category {
  level: number; // get_category_tree fonksiyonu her zaman level döndürür
}

// Kategori oluşturma için input modeli
export interface CreateCategoryRequest {
  name: string;
  slug: string;
  parent_id?: number; // bigint, nullable
}

// Kategori güncelleme için input modeli  
export interface UpdateCategoryRequest {
  name?: string;
  slug?: string;
  parent_id?: number; // bigint, nullable
}
