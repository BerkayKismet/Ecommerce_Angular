import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartItem } from '../../../../core/services/cart.service';

@Component({
  selector: 'app-cart-item',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cart-item.component.html',
  styleUrl: './cart-item.component.scss'
})
export class CartItemComponent implements OnInit {
  @Input() item!: CartItem;
  @Output() quantityChange = new EventEmitter<{ item: CartItem; quantity: number }>();
  @Output() remove = new EventEmitter<CartItem>();

  ngOnInit() {
    // Quantity değerinin mevcut olduğundan emin ol
    if (!this.item.quantity || this.item.quantity < 1) {
      this.item.quantity = 1;
    }
  }

  onQuantityChange(newQuantity: number | string) {
    // String değerini number'a çevir
    const numericQuantity = typeof newQuantity === 'string' ? parseInt(newQuantity, 10) : newQuantity;
    
    // NaN kontrolü ve minimum/maksimum değer kontrolü
    if (isNaN(numericQuantity) || numericQuantity < 1) {
      this.item.quantity = 1;
    } else {
      const maxQuantity = this.item.variant.stock_quantity || 99;
      const quantity = Math.max(1, Math.min(numericQuantity, maxQuantity));
      this.item.quantity = quantity;
    }
    
    this.quantityChange.emit({ item: this.item, quantity: this.item.quantity });
  }

  increaseQuantity() {
    const maxQuantity = this.item.variant.stock_quantity || 99;
    if (this.item.quantity < maxQuantity) {
      this.onQuantityChange(this.item.quantity + 1);
    }
  }

  decreaseQuantity() {
    if (this.item.quantity > 1) {
      this.onQuantityChange(this.item.quantity - 1);
    }
  }

  getVariantPrice(): number {
    // İndirimli fiyat varsa onu döndür, yoksa normal fiyatı döndür
    const variant = this.item.variant;
    if (variant?.sale_price && variant.price && variant.sale_price < variant.price) {
      return variant.sale_price;
    }
    return variant?.price || 0;
  }

  getOriginalPrice(): number {
    return this.item.variant?.price || 0;
  }

  hasDiscount(): boolean {
    const variant = this.item.variant;
    return !!(variant?.sale_price && variant.price && variant.sale_price < variant.price);
  }

  getDiscountRate(): number {
    return this.item.variant?.discount_rate || 0;
  }

  validateQuantity() {
    const maxQuantity = this.item.variant.stock_quantity || 99;
    if (this.item.quantity < 1 || isNaN(this.item.quantity)) {
      this.item.quantity = 1;
      this.quantityChange.emit({ item: this.item, quantity: this.item.quantity });
    } else if (this.item.quantity > maxQuantity) {
      this.item.quantity = maxQuantity;
      this.quantityChange.emit({ item: this.item, quantity: this.item.quantity });
    }
  }

  removeItem() {
    this.remove.emit(this.item);
  }
}
