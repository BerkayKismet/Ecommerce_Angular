import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Product, ProductVariant } from '../models/product.model';
import { CartItemWithDetails, AddToCartRequest, UpdateCartItemRequest } from '../models/cart.model';
import { BACKEND_SERVICE, IBackendService, BackendUser } from '../tokens/backend.token';
import { Inject } from '@angular/core';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';

// Backward compatibility for existing components
export interface CartItem {
  product: Product;
  variant: ProductVariant;
  variantId: number;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  isLoading: boolean;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storageKey = APP_CONSTANTS.CART_STORAGE_KEY;
  private user: BackendUser | null = null;

  // State management
  private readonly stateSubject = new BehaviorSubject<CartState>({
    items: [],
    totalItems: 0,
    totalPrice: 0,
    isLoading: false
  });

  public readonly state$: Observable<CartState> = this.stateSubject.asObservable();

  constructor(@Inject(BACKEND_SERVICE) private readonly supabaseService: IBackendService) {
    this.initializeCart();
  }

  private async initializeCart(): Promise<void> {
    this.supabaseService.user$.subscribe(async (user) => {
      this.user = user;
      if (user) {
        await this.migrateLocalCartToSupabase();
        await this.loadCartFromSupabase();
      } else {
        this.loadCartFromLocal();
      }
    });

    // Initial load if user is not logged in
    if (!this.user) {
      this.loadCartFromLocal();
    }
  }

  // State management methods
  private updateState(updates: Partial<CartState>): void {
    const currentState = this.stateSubject.value;
    const newState = { ...currentState, ...updates };

    // Calculate derived values
    newState.totalItems = newState.items.reduce((sum, item) => sum + item.quantity, 0);
    newState.totalPrice = newState.items.reduce((sum, item) => {
      const effectivePrice = this.getEffectivePrice(item.variant);
      return sum + (effectivePrice * item.quantity);
    }, 0);

    this.stateSubject.next(newState);
  }

  // LocalStorage operations
  private loadCartFromLocal(): void {
    try {
      const data = localStorage.getItem(this.storageKey);
      const items = data ? JSON.parse(data) : [];
      this.updateState({ items });
    } catch (error) {
      console.error('Error loading cart from local storage:', error);
      this.updateState({ items: [] });
    }
  }

  private saveCartToLocal(): void {
    try {
      const currentItems = this.stateSubject.value.items;
      localStorage.setItem(this.storageKey, JSON.stringify(currentItems));
    } catch (error) {
      console.error('Error saving cart to local storage:', error);
    }
  }

  // Supabase operations
  private async loadCartFromSupabase(): Promise<void> {
    if (!this.user) return;

    this.updateState({ isLoading: true });

    try {
      const { data, error } = await this.supabaseService.query<any>('cart_items', (q: any) =>
        q
          .select('*, productvariant:product_variant_id(*, product:product_id(*, product_images(*), product_variants(*)))')
          .eq('user_id', this.user!.id)
      );

      if (error) throw error;

      const items = data ? data.map((row: any) => ({
        product: row.productvariant.product,
        variant: row.productvariant,
        variantId: row.product_variant_id,
        quantity: row.quantity
      })) : [];

      this.updateState({ items, isLoading: false });
    } catch (error) {
      console.error('Error loading cart from Supabase:', error);
      this.updateState({ items: [], isLoading: false });
    }
  }

  private async migrateLocalCartToSupabase(): Promise<void> {
    if (!this.user) return;

    const localItems = this.getLocalItems();
    if (localItems.length === 0) return;

    try {
      for (const item of localItems) {
        await this.supabaseService.rpc('add_to_cart', {
          p_product_variant_id: item.variantId,
          p_quantity: item.quantity
        });
      }
      localStorage.removeItem(this.storageKey);
    } catch (error) {
      console.error('Error migrating cart to Supabase:', error);
    }
  }

  private getLocalItems(): CartItem[] {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting local cart items:', error);
      return [];
    }
  }

  // Public API methods
  getItems(): CartItem[] {
    return [...this.stateSubject.value.items];
  }

  getCurrentState(): CartState {
    return this.stateSubject.value;
  }

  async addItem(product: Product, variantId: number, quantity = 1): Promise<void> {
    try {
      if (!product.product_variants || product.product_variants.length === 0) {
        throw new Error('Product has no variants available');
      }

      const variant = product.product_variants.find(v => v.id === variantId);
      if (!variant) {
        throw new Error('Product variant not found');
      }

      if (this.user) {
        await this.addItemSupabase(variantId, quantity);
      } else {
        this.addItemLocal(product, variant, variantId, quantity);
      }
    } catch (error) {
      console.error('Error adding item to cart:', error);
      throw error;
    }
  }

  private async addItemSupabase(variantId: number, quantity: number): Promise<void> {
    try {
  const { error } = await this.supabaseService.rpc('add_to_cart', {
        p_product_variant_id: variantId,
        p_quantity: quantity
      });

      if (error) throw error;
      await this.loadCartFromSupabase();
    } catch (error) {
      console.error('Error adding item to Supabase cart:', error);
      throw error;
    }
  }

  private addItemLocal(product: Product, variant: ProductVariant, variantId: number, quantity: number): void {
    const currentItems = [...this.stateSubject.value.items];
    const existingItemIndex = currentItems.findIndex(
      item => item.product.id === product.id && item.variantId === variantId
    );

    if (existingItemIndex > -1) {
      currentItems[existingItemIndex].quantity += quantity;
    } else {
      currentItems.push({ product, variant, variantId, quantity });
    }

    this.updateState({ items: currentItems });
    this.saveCartToLocal();
  }

  async removeItem(productId: number, variantId: number): Promise<void> {
    if (this.user) {
      await this.removeItemSupabase(variantId);
    } else {
      this.removeItemLocal(productId, variantId);
    }
  }

  private async removeItemSupabase(variantId: number): Promise<void> {
    try {
      await this.supabaseService.deleteWhere('cart_items', {
        user_id: this.user!.id,
        product_variant_id: variantId
      });

      await this.loadCartFromSupabase();
    } catch (error) {
      console.error('Error removing item from Supabase cart:', error);
      throw error;
    }
  }

  private removeItemLocal(productId: number, variantId: number): void {
    const currentItems = this.stateSubject.value.items.filter(
      item => !(item.product.id === productId && item.variantId === variantId)
    );

    this.updateState({ items: currentItems });
    this.saveCartToLocal();
  }

  async updateItemQuantity(productId: number, variantId: number, quantity: number): Promise<void> {
    if (quantity < 1) {
      await this.removeItem(productId, variantId);
      return;
    }

    if (this.user) {
      await this.updateItemQuantitySupabase(variantId, quantity);
    } else {
      this.updateItemQuantityLocal(productId, variantId, quantity);
    }
  }

  private async updateItemQuantitySupabase(variantId: number, quantity: number): Promise<void> {
    try {
      await this.supabaseService.updateWhere('cart_items', {
        user_id: this.user!.id,
        product_variant_id: variantId
      }, { quantity });

      await this.loadCartFromSupabase();
    } catch (error) {
      console.error('Error updating item quantity in Supabase cart:', error);
      throw error;
    }
  }

  private updateItemQuantityLocal(productId: number, variantId: number, quantity: number): void {
    const currentItems = [...this.stateSubject.value.items];
    const itemIndex = currentItems.findIndex(
      item => item.product.id === productId && item.variantId === variantId
    );

    if (itemIndex > -1) {
      currentItems[itemIndex].quantity = quantity;
      this.updateState({ items: currentItems });
      this.saveCartToLocal();
    }
  }

  // Utility methods
  getTotalItems(): number {
    return this.stateSubject.value.totalItems;
  }

  getTotalPrice(): number {
    return this.stateSubject.value.totalPrice;
  }

  isItemInCart(productId: number, variantId: number): boolean {
    return this.stateSubject.value.items.some(
      item => item.product.id === productId && item.variantId === variantId
    );
  }

  getItemQuantity(productId: number, variantId: number): number {
    const item = this.stateSubject.value.items.find(
      item => item.product.id === productId && item.variantId === variantId
    );
    return item ? item.quantity : 0;
  }

  // Get effective price (sale_price if available, otherwise regular price)
  getEffectivePrice(variant: ProductVariant): number {
    return variant.sale_price ?? variant.price ?? 0;
  }

  // New API methods compatible with database schema
  async addToCart(request: AddToCartRequest): Promise<void> {
    if (!this.user) {
      throw new Error('User must be logged in to add items to cart');
    }

    try {
  const { error } = await this.supabaseService.rpc('add_to_cart', {
        p_product_variant_id: request.product_variant_id,
        p_quantity: request.quantity
      });

      if (error) throw error;
      await this.loadCartFromSupabase();
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  }

  async updateCartItem(request: UpdateCartItemRequest): Promise<void> {
    if (!this.user) {
      throw new Error('User must be logged in to update cart');
    }

    try {
      const { error } = await this.supabaseService.updateWhere('cart_items', {
        user_id: this.user.id,
        product_variant_id: request.product_variant_id
      }, { quantity: request.quantity });

      if (error) throw error;
      await this.loadCartFromSupabase();
    } catch (error) {
      console.error('Error updating cart item:', error);
      throw error;
    }
  }

  async removeFromCart(productVariantId: number): Promise<void> {
    if (!this.user) {
      throw new Error('User must be logged in to remove items from cart');
    }

    try {
      const { error } = await this.supabaseService.deleteWhere('cart_items', {
        user_id: this.user.id,
        product_variant_id: productVariantId
      });

      if (error) throw error;
      await this.loadCartFromSupabase();
    } catch (error) {
      console.error('Error removing from cart:', error);
      throw error;
    }
  }

  async getCartItemsWithDetails(): Promise<CartItemWithDetails[]> {
    if (!this.user) return [];

    try {
      const { data, error } = await this.supabaseService.query<any>('cart_items', (q: any) =>
        q
          .select(`
            *,
            product_variants!inner(
              id,
              price,
              sale_price,
              stock_quantity,
              sku,
              attributes,
              products!inner(
                id,
                name,
                description,
                slug,
                product_images(
                  id,
                  image_url,
                  alt_text,
                  display_order
                )
              )
            )
          `)
          .eq('user_id', this.user!.id)
      );

      if (error) throw error;

      return data?.map((item: any) => ({
        id: item.id,
        created_at: item.created_at,
        user_id: item.user_id,
        product_variant_id: item.product_variant_id,
        quantity: item.quantity,
        product: item.product_variants.products,
        variant: item.product_variants,
        product_images: item.product_variants.products.product_images
      })) || [];
    } catch (error) {
      console.error('Error getting cart items with details:', error);
      return [];
    }
  }

  async clearCart(): Promise<void> {
    if (!this.user) {
      this.updateState({ items: [] });
      this.saveCartToLocal();
      return;
    }

    try {
  const { error } = await this.supabaseService.deleteWhere('cart_items', { user_id: this.user.id });

      if (error) throw error;
      this.updateState({ items: [] });
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  }
}
