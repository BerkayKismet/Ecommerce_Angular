import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order } from '../../../../core/models/order.model';
import { OrdersService } from '../../services/orders.service';

@Component({
  selector: 'app-order-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-card.component.html',
  styleUrl: './order-card.component.scss'
})
export class OrderCardComponent {
  @Input() order!: Order;
  @Input() currentUserEmail?: string;
  @Input() viewMode: 'list' | 'grid' = 'list';
  @Output() viewDetail = new EventEmitter<number>();

  constructor(private ordersService: OrdersService) {}

  onViewDetail(): void {
    this.viewDetail.emit(this.order.id);
  }

  getStatusText(): string {
    return this.ordersService.getStatusText(this.order.status);
  }

  getStatusClass(): string {
    return this.ordersService.getStatusClass(this.order.status);
  }

  getCustomerName(): string {
    return this.ordersService.getCustomerDisplayName(this.order, this.currentUserEmail);
  }

  getFullAddress(): string {
    return this.ordersService.getFullAddress(this.order);
  }

  getOrderItemsCount(): number {
    return this.order.order_items?.length || 0;
  }
}
