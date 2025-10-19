import { Injectable } from '@angular/core';
import { BACKEND_SERVICE, IBackendService } from '../tokens/backend.token';
import { Inject } from '@angular/core';
import { OrderItemStatus, ShippingCompany } from '../models/order.model';
import { Observable, from, map, catchError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class OrderManagementService {

  constructor(@Inject(BACKEND_SERVICE) private supabaseService: IBackendService) {}

  /**
   * Update order item status
   */
  updateOrderItemStatus(orderItemId: number, status: OrderItemStatus): Observable<boolean> {
    return from(
      this.supabaseService.update('order_items', orderItemId, { status })
    ).pipe(
    map((response: any) => {
        if (response.error) {
          throw response.error;
        }
        return true;
      }),
      catchError(error => {
        console.error('Error updating order item status:', error);
        throw error;
      })
    );
  }

  /**
   * Update multiple order items status
   */
  updateMultipleOrderItemsStatus(orderItemIds: number[], status: OrderItemStatus): Observable<boolean> {
    return from(
      this.supabaseService.query<any>('order_items', (q) => q.update({ status }).in('id', orderItemIds))
    ).pipe(
    map((response: any) => {
        if (response.error) {
          throw response.error;
        }
        return true;
      }),
      catchError(error => {
        console.error('Error updating multiple order items status:', error);
        throw error;
      })
    );
  }

  /**
   * Update order shipping information
   */
  updateOrderShipping(orderId: number, shippingCompany: ShippingCompany, trackingCode: string): Observable<boolean> {
    return from(
      this.supabaseService.update('orders', orderId, {
        shipping_company: shippingCompany,
        tracking_code: trackingCode
      })
    ).pipe(
    map((response: any) => {
        if (response.error) {
          throw response.error;
        }
        return true;
      }),
      catchError(error => {
        console.error('Error updating order shipping:', error);
        throw error;
      })
    );
  }

  /**
   * Cancel order
   */
  cancelOrder(orderId: number): Observable<boolean> {
    return from(
      this.supabaseService.update('orders', orderId, { status: 'cancelled' })
    ).pipe(
    map((response: any) => {
        if (response.error) {
          throw response.error;
        }
        return true;
      }),
      catchError(error => {
        console.error('Error cancelling order:', error);
        throw error;
      })
    );
  }

  /**
   * Get order items for an order
   */
  getOrderItems(orderId: number): Observable<any[]> {
    return from(
      this.supabaseService.query<any>('order_items', (q) =>
        q.select('*').eq('order_id', orderId).order('id')
      )
    ).pipe(
    map((response: any) => {
        if (response.error) {
          throw response.error;
        }
        return response.data || [];
      }),
      catchError(error => {
        console.error('Error getting order items:', error);
        throw error;
      })
    );
  }

  /**
   * Update product variant stock (manual adjustment)
   */
  updateProductVariantStock(variantId: number, newStock: number): Observable<boolean> {
    return from(
      this.supabaseService.update('product_variants', variantId, { stock_quantity: newStock })
    ).pipe(
    map((response: any) => {
        if (response.error) {
          throw response.error;
        }
        return true;
      }),
      catchError(error => {
        console.error('Error updating product variant stock:', error);
        throw error;
      })
    );
  }
}
