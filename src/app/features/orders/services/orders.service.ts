import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, map } from 'rxjs';
import { OrderService as CoreOrderService } from '../../../core/services/order.service';
import { Order } from '../../../core/models/order.model';
import { OrderListItem, OrderDetailFilter, ORDER_STATUS_DISPLAY } from '../models/order-detail.model';

export interface OrdersState {
  orders: Order[];
  filteredOrders: Order[];
  isLoading: boolean;
  error: string | null;
  selectedOrder: Order | null;
  filters: OrderDetailFilter;
}

@Injectable({
  providedIn: 'root'
})
export class OrdersService {
  private readonly initialState: OrdersState = {
    orders: [],
    filteredOrders: [],
    isLoading: false,
    error: null,
    selectedOrder: null,
    filters: {}
  };

  private stateSubject = new BehaviorSubject<OrdersState>(this.initialState);
  public readonly state$ = this.stateSubject.asObservable();

  constructor(private coreOrderService: CoreOrderService) {}

  // State getters
  get currentState(): OrdersState {
    return this.stateSubject.value;
  }

  // Orders operations
  loadUserOrders(userId: string): Observable<Order[]> {
    this.updateState({ isLoading: true, error: null });
    
    return this.coreOrderService.getUserOrders(userId).pipe(
      map(orders => {
        this.updateState({
          orders,
          filteredOrders: this.applyFilters(orders, this.currentState.filters),
          isLoading: false,
          error: null
        });
        return orders;
      })
    );
  }

  // Filter operations
  setFilters(filters: OrderDetailFilter): void {
    const filteredOrders = this.applyFilters(this.currentState.orders, filters);
    this.updateState({ 
      filters, 
      filteredOrders 
    });
  }

  clearFilters(): void {
    this.updateState({ 
      filters: {},
      filteredOrders: []
    });
  }

  // Order selection
  selectOrder(orderId: number): Observable<Order | null> {
    const existingOrder = this.currentState.orders.find(o => o.id === orderId);
    
    if (existingOrder) {
      this.updateState({ selectedOrder: existingOrder });
      return new Observable(observer => {
        observer.next(existingOrder);
        observer.complete();
      });
    }
    
    return this.coreOrderService.getOrderById(orderId).pipe(
      map(order => {
        this.updateState({ selectedOrder: order });
        return order;
      })
    );
  }

  // Helper methods
  getStatusText(status: string): string {
    return ORDER_STATUS_DISPLAY[status]?.label || status;
  }

  getStatusClass(status: string): string {
    return ORDER_STATUS_DISPLAY[status]?.className || 'status-unknown';
  }

  getOrderListItem(order: Order): OrderListItem {
    return {
      id: order.id,
      order_number: order.order_number,
      created_at: order.created_at,
      status: order.status,
      total_price: order.total_price,
      item_count: order.order_items?.length || 0,
      preview_items: this.getPreviewItems(order)
    };
  }

  getCustomerDisplayName(order: Order, userEmail?: string): string {
    if (order.guest_name && order.guest_surname) {
      return `${order.guest_name} ${order.guest_surname}`;
    }
    return userEmail || 'Kullanıcı';
  }

  getFullAddress(order: Order): string {
    const parts: string[] = [];
    
    if (order.neighbourhood?.name) parts.push(order.neighbourhood.name);
    if (order.district?.name) parts.push(order.district.name);
    if (order.province?.name) parts.push(order.province.name);
    
    return parts.join(', ');
  }

  // Private methods
  private updateState(partialState: Partial<OrdersState>): void {
    const currentState = this.stateSubject.value;
    const newState = { ...currentState, ...partialState };
    this.stateSubject.next(newState);
  }

  private applyFilters(orders: Order[], filters: OrderDetailFilter): Order[] {
    let filtered = [...orders];

    if (filters.status) {
      filtered = filtered.filter(order => order.status === filters.status);
    }

    if (filters.dateRange) {
      filtered = filtered.filter(order => {
        const orderDate = new Date(order.created_at);
        orderDate.setHours(0, 0, 0, 0); // Saati sıfırla, sadece tarihi karşılaştır
        
        const hasStartDate = filters.dateRange!.startDate;
        const hasEndDate = filters.dateRange!.endDate;
        
        // Eğer sadece başlangıç tarihi varsa
        if (hasStartDate && !hasEndDate) {
          const startDate = new Date(filters.dateRange!.startDate);
          startDate.setHours(0, 0, 0, 0);
          return orderDate >= startDate;
        }
        
        // Eğer sadece bitiş tarihi varsa
        if (!hasStartDate && hasEndDate) {
          const endDate = new Date(filters.dateRange!.endDate);
          endDate.setHours(23, 59, 59, 999);
          return orderDate <= endDate;
        }
        
        // Eğer her iki tarih de varsa
        if (hasStartDate && hasEndDate) {
          const startDate = new Date(filters.dateRange!.startDate);
          const endDate = new Date(filters.dateRange!.endDate);
          startDate.setHours(0, 0, 0, 0);
          endDate.setHours(23, 59, 59, 999);
          return orderDate >= startDate && orderDate <= endDate;
        }
        
        return true;
      });
    }

    return filtered.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  private getPreviewItems(order: Order): string[] {
    if (!order.order_items || order.order_items.length === 0) {
      return [];
    }

    return order.order_items
      .slice(0, 3)
      .map(item => item.product_name);
  }
}
