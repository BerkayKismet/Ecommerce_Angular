import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CartItem } from '../../../../core/services/cart.service';

@Component({
  selector: 'app-cart-summary',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './cart-summary.component.html',
  styleUrl: './cart-summary.component.scss'
})
export class CartSummaryComponent {
  @Input() items: CartItem[] = [];
  @Input() subtotal = 0;
  @Input() discount = 0;
  @Input() shippingCost = 0;
  @Input() total = 0;
  @Output() checkout = new EventEmitter<void>();

  readonly freeShippingThreshold = 200; // 200 TL üzeri ücretsiz kargo

  get calculatedSubtotal(): number {
    return this.items.reduce((sum, item) => {
      const price = this.getVariantPrice(item);
      return sum + (price * item.quantity);
    }, 0);
  }

  get calculatedShippingCost(): number {
    return this.calculatedSubtotal >= this.freeShippingThreshold ? 0 : 15;
  }

  get calculatedTotal(): number {
    return this.calculatedSubtotal - this.discount + this.calculatedShippingCost;
  }

  get remainingForFreeShipping(): number {
    return Math.max(0, this.freeShippingThreshold - this.calculatedSubtotal);
  }

  get freeShippingProgress(): number {
    return Math.min(100, (this.calculatedSubtotal / this.freeShippingThreshold) * 100);
  }

  getVariantPrice(item: CartItem): number {
    return item.variant?.price || 0;
  }

  onCheckout() {
    this.checkout.emit();
  }
}
