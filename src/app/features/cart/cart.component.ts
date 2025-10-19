import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Services
import { CartService, CartItem, CartState } from '../../core/services/cart.service';
import { NotificationService } from '../../shared/services/notification.service';

// Components
import { CartItemComponent } from './components/cart-item/cart-item.component';
import { CartSummaryComponent } from './components/cart-summary/cart-summary.component';
import { EmptyCartComponent } from './components/empty-cart/empty-cart.component';

// Utils
import { APP_CONSTANTS } from '../../shared/constants/app.constants';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    CartItemComponent,
    CartSummaryComponent,
    EmptyCartComponent
  ],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.scss']
})
export class CartComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();

  cartState: CartState = {
    items: [],
    totalItems: 0,
    totalPrice: 0,
    isLoading: false
  };

  readonly discount = 0; // Future implementation

  constructor(
    private readonly cartService: CartService,
    private readonly notificationService: NotificationService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.subscribeToCartState();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private subscribeToCartState(): void {
    this.cartService.state$
      .pipe(takeUntil(this.destroy$))
      .subscribe(state => {
        this.cartState = state;
      });
  }

  // Event handlers
  async onQuantityChange(event: { item: CartItem; quantity: number }): Promise<void> {
    const { item, quantity } = event;

    if (!this.isValidQuantity(quantity, item)) {
      return;
    }

    try {
      await this.cartService.updateItemQuantity(item.product.id, item.variantId, quantity);
    } catch {
      this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.GENERIC);
    }
  }

  async removeItem(item: CartItem): Promise<void> {
    try {
      await this.cartService.removeItem(item.product.id, item.variantId);
      this.notificationService.success(APP_CONSTANTS.SUCCESS_MESSAGES.REMOVED_FROM_CART);
    } catch {
      this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.GENERIC);
    }
  }

  async clearCart(): Promise<void> {
    if (!this.hasItems) {
      return;
    }

    try {
      await this.cartService.clearCart();
      this.notificationService.success(APP_CONSTANTS.SUCCESS_MESSAGES.CART_CLEARED);
    } catch {
      this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.GENERIC);
    }
  }

  onCheckout(): void {
    if (!this.hasItems) {
      this.notificationService.error('Sepetiniz boş! Lütfen önce ürün ekleyin.');
      return;
    }

    this.router.navigate(['/checkout']);
  }

  // Utility methods
  private isValidQuantity(quantity: number, item: CartItem): boolean {
    if (quantity < 1) {
      this.removeItem(item);
      return false;
    }

    const stockQuantity = item.variant.stock_quantity || 0;
    if (quantity > stockQuantity) {
      this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.QUANTITY_EXCEEDED);
      return false;
    }

    return true;
  }

  trackByFn(index: number, item: CartItem): string {
    return `${item.product.id}-${item.variantId}`;
  }

  // Template getters
  get items(): CartItem[] {
    return this.cartState.items;
  }

  get hasItems(): boolean {
    return this.cartState.items.length > 0;
  }

  get totalPrice(): number {
    return this.cartState.totalPrice;
  }

  get isLoading(): boolean {
    return this.cartState.isLoading;
  }

  get itemCount(): number {
    return this.cartState.totalItems;
  }

  // Legacy methods for compatibility
  getTotal(): number {
    return this.totalPrice;
  }

  getVariantPrice(item: CartItem): number {
    return item.variant?.price || 0;
  }
}
