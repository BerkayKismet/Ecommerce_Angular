import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { combineLatest } from 'rxjs';

// Models
import { Product } from '../../core/models/product.model';
import { Category } from '../../core/models/category.model';
import { CategoryFilterableAttribute } from '../../core/models/category-filterable-attribute.model';

// Services
import { CartService } from '../../core/services/cart.service';
import { ProductService, ProductListState } from './services/product.service';
import { CategoryService } from '../categories/services/category.service';
import { NotificationService } from '../../shared/services/notification.service';
import { CategoryRepository } from '../../core/repositories/category.repository';

// Types and Interfaces
import { ProductFilters, ProductSortOptions } from '../../core/repositories/product.repository';

// Utils and Constants
import { formatPrice, truncateText } from '../../shared/utils/common.utils';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';
import { ProductSortField, SortDirection } from '../../shared/enums/app.enums';

// Pipes
import { UniqueAttributePipe } from './unique-attribute.pipe';

// Base Component
import { BaseComponent } from '../../shared/components/base.component';

interface SortOption {
  value: string;
  label: string;
  field: ProductSortField;
  direction: SortDirection;
}

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, UniqueAttributePipe],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss']
})
export class ProductListComponent extends BaseComponent implements OnInit {

  // Injected services
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly cartService = inject(CartService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly categoryRepository = inject(CategoryRepository);

  // Component state
  state: ProductListState = {
    products: [],
    loading: true,
    error: null,
    totalCount: 0,
    currentPage: 1,
    hasMore: true
  };

  // UI state
  filterableAttributes: CategoryFilterableAttribute[] = [];
  selectedFilters: Record<string, any> = {};
  selectedCategoryId: number | null = null;
  selectedSort = 'date_desc';
  selectedType: 'newest' | 'sale' | 'featured' | null = null;
  searchTerm = '';
  categoryBreadcrumb: Category[] = [];
  categoryName = '';
  showFilters = true;
  collapsedFilters: Record<string, boolean> = {};

  // Sort options
  readonly sortOptions: SortOption[] = [
    { value: 'date_desc', label: 'En Yeniler', field: ProductSortField.CREATED_AT, direction: SortDirection.DESC },
    { value: 'date_asc', label: 'En Eskiler', field: ProductSortField.CREATED_AT, direction: SortDirection.ASC },
    { value: 'name_asc', label: 'İsim A-Z', field: ProductSortField.NAME, direction: SortDirection.ASC },
    { value: 'name_desc', label: 'İsim Z-A', field: ProductSortField.NAME, direction: SortDirection.DESC },
    { value: 'price_asc', label: 'Fiyat Artan', field: ProductSortField.PRICE, direction: SortDirection.ASC },
    { value: 'price_desc', label: 'Fiyat Azalan', field: ProductSortField.PRICE, direction: SortDirection.DESC }
  ];

  ngOnInit(): void {
    this.initializeComponent();
  }

  private initializeComponent(): void {
    this.subscribeToProductState();
    this.subscribeToRouteChanges();
  }

  private subscribeToProductState(): void {
    this.productService.state$
      .subscribe(state => {
        this.state = state;
      });
  }

  private subscribeToRouteChanges(): void {
    combineLatest([this.route.queryParams, this.route.params])
      .subscribe(([queryParams, params]) => {
        this.handleRouteChange(queryParams, params);
      });
  }

  private async handleRouteChange(queryParams: Record<string, any>, params: Record<string, any>): Promise<void> {
    this.extractParamsFromRoute(queryParams);
    await this.loadCategoryBreadcrumb();
    await this.loadCategoryFilterableAttributes();
    this.applyFiltersAndSort();
  }

  private extractParamsFromRoute(queryParams: any): void {
    this.selectedCategoryId = queryParams['category'] ? +queryParams['category'] : null;
    this.searchTerm = queryParams['search'] || '';
    this.selectedType = queryParams['type'] || null;

    // Set default sort based on type if no sort is specified
    if (queryParams['sort']) {
      this.selectedSort = queryParams['sort'];
    } else if (this.selectedType) {
      switch (this.selectedType) {
        case 'newest':
          this.selectedSort = 'date_desc';
          break;
        case 'sale':
          this.selectedSort = 'date_desc';
          break;
        case 'featured':
          this.selectedSort = 'date_desc';
          break;
        default:
          this.selectedSort = 'date_desc';
      }
    } else {
      this.selectedSort = 'date_desc';
    }

    // Extract filter parameters
    this.selectedFilters = {};
    Object.keys(queryParams).forEach(key => {
      if (key.startsWith('filter_')) {
        const filterKey = key.replace('filter_', '');
        const value = queryParams[key];
        if (value) {
          // Check if this is a comma-separated value (checkbox filters)
          if (typeof value === 'string' && value.includes(',')) {
            this.selectedFilters[filterKey] = value.split(',').filter(Boolean);
          } else {
            // For single values, keep as string for text/select filters
            this.selectedFilters[filterKey] = value;
          }
        }
      }
    });
  }

  private async loadCategoryBreadcrumb(): Promise<void> {
    if (this.selectedCategoryId) {
      try {
        const { data: breadcrumb, error } = await this.categoryRepository.getCategoryBreadcrumb(this.selectedCategoryId);
        if (breadcrumb && !error) {
          this.categoryBreadcrumb = breadcrumb;
          this.categoryName = breadcrumb[breadcrumb.length - 1]?.name || '';
        } else {
          this.categoryBreadcrumb = [];
          this.categoryName = '';
        }
      } catch {
        this.categoryBreadcrumb = [];
        this.categoryName = '';
      }
    } else {
      this.categoryBreadcrumb = [];
      this.categoryName = '';
    }
  }

  private async loadCategoryFilterableAttributes(): Promise<void> {
    if (this.selectedCategoryId) {
      try {
        const { data: attributes, error } = await this.categoryRepository.getCategoryFilterableAttributes(this.selectedCategoryId);
        if (attributes && !error) {
          // Additional deduplication at component level as safety measure
          const uniqueAttributes = attributes.reduce((acc: CategoryFilterableAttribute[], current: CategoryFilterableAttribute) => {
            const exists = acc.find((attr: CategoryFilterableAttribute) => attr.attribute_key === current.attribute_key);
            if (!exists) {
              acc.push(current);
            }
            return acc;
          }, [] as CategoryFilterableAttribute[]);

          this.filterableAttributes = uniqueAttributes;
          // Only reset selected filters if this is a new category (not from URL params)
          // Keep existing filters if they were loaded from URL
        } else {
          this.filterableAttributes = [];
          this.selectedFilters = {};
        }
      } catch {
        this.filterableAttributes = [];
        this.selectedFilters = {};
      }
    } else {
      this.filterableAttributes = [];
      this.selectedFilters = {};
    }
  }

  private applyFiltersAndSort(): void {
    const filters = this.buildFilters();
    const sortOptions = this.parseSortString(this.selectedSort);

    this.productService.setFilters(filters);
    this.productService.setSort(sortOptions);
    this.productService.setSearch(this.searchTerm);
  }

  private buildFilters(): ProductFilters {
    const filters: ProductFilters = {};

    if (this.selectedCategoryId) {
      filters.categoryId = this.selectedCategoryId;
    }

    if (this.searchTerm) {
      filters.search = this.searchTerm;
    }

    if (this.selectedType) {
      filters.type = this.selectedType;
    }

    // Add attribute filters
    if (Object.keys(this.selectedFilters).length > 0) {
      filters.attributes = {};
      Object.entries(this.selectedFilters).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          // For arrays, check if they have actual values
          if (Array.isArray(value)) {
            if (value.length > 0) {
              filters.attributes![key] = value as unknown as string | number | boolean;
            }
          } else {
            // For strings, check if not empty after trim
            if (typeof value === 'string' && value.trim() !== '') {
              filters.attributes![key] = value.trim();
            } else if (typeof value !== 'string') {
              filters.attributes![key] = value as string | number | boolean;
            }
          }
        }
      });

      // If no valid attributes, remove the attributes filter
      if (Object.keys(filters.attributes).length === 0) {
        delete filters.attributes;
      }
    }

    return filters;
  }

  private parseSortString(sortStr: string): ProductSortOptions {
    const sortOption = this.sortOptions.find(option => option.value === sortStr);

    if (sortOption) {
      return {
        field: this.mapSortField(sortOption.field),
        direction: this.mapSortDirection(sortOption.direction)
      };
    }

    return {
      field: 'created_at',
      direction: 'desc'
    };
  }

  private mapSortField(field: ProductSortField): 'name' | 'created_at' | 'price' {
    switch (field) {
      case ProductSortField.NAME:
        return 'name';
      case ProductSortField.PRICE:
        return 'price';
      case ProductSortField.CREATED_AT:
      default:
        return 'created_at';
    }
  }

  private mapSortDirection(direction: SortDirection): 'asc' | 'desc' {
    return direction === SortDirection.ASC ? 'asc' : 'desc';
  }

  // Event handlers
  onSortChange(): void {
    const sortOptions = this.parseSortString(this.selectedSort);
    this.productService.setSort(sortOptions);
    this.updateUrl();
  }

  onSearchChange(): void {
    this.productService.setSearch(this.searchTerm);
    this.updateUrl();
  }

  async onCategoryChange(categoryId: number | null): Promise<void> {
    this.selectedCategoryId = categoryId;

    // Reset filters and type when manually changing category
    this.selectedFilters = {};
    this.selectedType = null;

    // Load category-specific filterable attributes
    await this.loadCategoryFilterableAttributes();

    const filters = this.buildFilters();
    this.productService.setFilters(filters);
    this.updateUrl();
  }

  onLoadMore(): void {
    if (this.state.hasMore && !this.state.loading) {
      this.productService.loadMore();
    }
  }

  onRefresh(): void {
    this.productService.resetState();
    this.applyFiltersAndSort();
  }

  // Cart operations
  async addToCart(product: Product, variantId?: number): Promise<void> {
    try {
      const variant = this.getProductVariant(product, variantId);

      if (!variant) {
        this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.GENERIC);
        return;
      }

      if (!this.isVariantAvailable(variant)) {
        this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.OUT_OF_STOCK);
        return;
      }

      await this.cartService.addItem(product, variant.id, 1);
      this.notificationService.success(APP_CONSTANTS.SUCCESS_MESSAGES.ADDED_TO_CART);
    } catch {
      this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.GENERIC);
    }
  }

  private getProductVariant(product: Product, variantId?: number) {
    if (!product.product_variants || product.product_variants.length === 0) {
      return null;
    }

    return variantId
      ? product.product_variants.find(v => v.id === variantId)
      : product.product_variants[0];
  }

  private isVariantAvailable(variant: any): boolean {
    return variant && variant.stock_quantity > 0;
  }

  // Template helper methods
  getProductImage(product: Product): string {
    return this.productService.getProductMainImage(product) || APP_CONSTANTS.PRODUCT_PLACEHOLDER;
  }

  getProductPriceText(product: Product): { current: string; original?: string; hasDiscount: boolean } {
    const priceRange = this.productService.getProductPriceRange(product);
    const originalPriceRange = this.productService.getProductOriginalPriceRange(product);

    if (!priceRange) {
      return { current: 'Fiyat bilgisi yok', hasDiscount: false };
    }

    let currentPriceText: string;
    let originalPriceText: string | undefined;

    if (priceRange.min === priceRange.max) {
      currentPriceText = formatPrice(priceRange.min);
    } else {
      currentPriceText = `${formatPrice(priceRange.min)} - ${formatPrice(priceRange.max)}`;
    }

    // Eğer indirim varsa, orijinal fiyatı da göster
    if (priceRange.hasDiscount && originalPriceRange) {
      if (originalPriceRange.min === originalPriceRange.max) {
        originalPriceText = formatPrice(originalPriceRange.min);
      } else {
        originalPriceText = `${formatPrice(originalPriceRange.min)} - ${formatPrice(originalPriceRange.max)}`;
      }
    }

    return {
      current: currentPriceText,
      original: originalPriceText,
      hasDiscount: priceRange.hasDiscount
    };
  }

  getShortDescription(description: string | null | undefined): string {
    return truncateText(description, 100);
  }

  getMaxDiscountRate(product: Product): number {
    if (!product.product_variants || product.product_variants.length === 0) {
      return 0;
    }

    const discountRates = product.product_variants
      .map(variant => variant.discount_rate || 0)
      .filter(rate => rate > 0);

    return discountRates.length > 0 ? Math.max(...discountRates) : 0;
  }

  goToDetail(product: Product): void {
  this.router.navigate(['/products', product.id]);
  }

  onAddToCart(event: Event, product: Product): void {
    event.stopPropagation();
    this.addToCart(product);
  }

  // Filter methods
  onFilterChange(): void {
    this.applyFiltersAndSort();
    this.updateUrl();
  }

  onCheckboxFilterChange(attributeKey: string, value: string, event: any): void {
    this.updateCheckboxFilter(attributeKey, value, event.target.checked);
    this.onFilterChange();
  }

  private updateCheckboxFilter(attributeKey: string, value: string, checked: boolean): void {
    if (!this.selectedFilters[attributeKey] || !Array.isArray(this.selectedFilters[attributeKey])) {
      this.selectedFilters[attributeKey] = [];
    }

    if (checked) {
      if (!this.selectedFilters[attributeKey].includes(value)) {
        this.selectedFilters[attributeKey].push(value);
      }
    } else {
      const index = this.selectedFilters[attributeKey].indexOf(value);
      if (index > -1) {
        this.selectedFilters[attributeKey].splice(index, 1);
      }
    }
  }

  private updateUrl(): void {
    const queryParams: any = {};

    if (this.selectedCategoryId) {
      queryParams.category = this.selectedCategoryId;
    }

    if (this.searchTerm) {
      queryParams.search = this.searchTerm;
    }

    if (this.selectedType) {
      queryParams.type = this.selectedType;
    }

    if (this.selectedSort !== 'date_desc') {
      queryParams.sort = this.selectedSort;
    }

    // Add filter parameters
    Object.entries(this.selectedFilters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        if (Array.isArray(value) && value.length > 0) {
          queryParams[`filter_${key}`] = value.join(',');
        } else if (!Array.isArray(value)) {
          queryParams[`filter_${key}`] = value;
        }
      }
    });

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'replace' // replace instead of merge to clear old filters
    });
  }

  // Template getters for easy access
  get products(): Product[] {
    return this.state.products;
  }

  get loading(): boolean {
    return this.state.loading;
  }

  get error(): string | null {
    return this.state.error;
  }

  get hasMore(): boolean {
    return this.state.hasMore;
  }

  get totalCount(): number {
    return this.state.totalCount;
  }

  get sortOptionLabel(): string {
    const option = this.sortOptions.find(opt => opt.value === this.selectedSort);
    return option ? option.label : 'En Yeniler';
  }

  getPageTitle(): string {
    if (this.selectedType) {
      switch (this.selectedType) {
        case 'newest':
          return 'En Yeni Ürünler';
        case 'sale':
          return 'İndirimdeki Ürünler';
        case 'featured':
          return 'Öne Çıkan Ürünler';
        default:
          return this.categoryName || 'Ürünlerimiz';
      }
    }
    return this.categoryName || 'Ürünlerimiz';
  }

  // Breadcrumb navigation methods
  navigateToHome(): void {
    this.router.navigate(['/']);
  }

  navigateToCategory(categoryId: number): void {
    this.router.navigate(['/products'], { queryParams: { category: categoryId } });
  }

  // Helper methods for template
  getFilterValue(attributeKey: string): string {
    const value = this.selectedFilters[attributeKey];
    return Array.isArray(value) ? '' : (value || '');
  }

  setFilterValue(attributeKey: string, value: string): void {
    this.selectedFilters[attributeKey] = value;
    this.onFilterChange();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  toggleFilterCollapse(attributeKey: string): void {
    this.collapsedFilters[attributeKey] = !this.collapsedFilters[attributeKey];
  }

  isFilterCollapsed(attributeKey: string): boolean {
    return this.collapsedFilters[attributeKey] || false;
  }

  // TrackBy function for better performance and avoiding duplicates
  trackByAttributeKey(index: number, item: any): string {
    return item.attribute_key;
  }
}
