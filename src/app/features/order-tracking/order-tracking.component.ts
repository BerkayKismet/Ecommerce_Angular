import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { OrderService } from '../../core/services/order.service';
import { Order, OrderStatus, OrderItemStatus } from '../../core/models/order.model';

@Component({
  selector: 'app-order-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './order-tracking.component.html',
  styleUrls: ['./order-tracking.component.scss']
})
export class OrderTrackingComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  isTracking = false;
  trackingError: string | null = null;
  trackedOrder: Order | null = null;
  trackingData = {
    orderNumber: '',
    email: ''
  };

  constructor(
    private orderService: OrderService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    // Check if order tracking parameters are provided via URL
    const orderNumber = this.route.snapshot.queryParams['orderNumber'];
    const email = this.route.snapshot.queryParams['email'];

    if (orderNumber && email) {
      this.trackingData.orderNumber = orderNumber;
      this.trackingData.email = email;
      // Automatically track the order if both parameters are present
      this.trackOrder();
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackOrder() {
    if (!this.trackingData.orderNumber || !this.trackingData.email) {
      this.trackingError = 'Lütfen sipariş numaranızı ve e-posta adresinizi giriniz.';
      return;
    }

    this.isTracking = true;
    this.trackingError = null;
    this.trackedOrder = null;

    this.orderService.trackOrderByNumberAndEmail(
      this.trackingData.orderNumber.trim(),
      this.trackingData.email.trim()
    ).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (order) => {
        this.isTracking = false;
        if (order) {
          this.trackedOrder = order;
        } else {
          this.trackingError = 'Girilen bilgilere ait sipari�� bulunamadı. Lütfen sipariş numaranızı ve e-posta adresinizi kontrol ediniz. Not: Kayıtlı kullanıcılar hesap e-posta adreslerini, misafir kullanıcılar sipariş sırasında kullandıkları e-posta adresini kullanmalıdır.';
        }
      },
      error: (error) => {
        this.isTracking = false;
        console.error('Order tracking error:', error);
        this.trackingError = 'Sipariş takibi sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz.';
      }
    });
  }

  getStatusText(status: OrderStatus): string {
    const statusTexts: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'Bekliyor',
      [OrderStatus.PROCESSING]: 'İşleniyor',
      [OrderStatus.SHIPPED]: 'Kargoya Verildi',
      [OrderStatus.DELIVERED]: 'Teslim Edildi',
      [OrderStatus.CANCELLED]: 'İptal Edildi',
      [OrderStatus.PAYMENT_SUCCESSFUL]: 'Ödeme Başarılı',
      [OrderStatus.PARTIALLY_SHIPPED]: 'Kısmi Kargolama',
      [OrderStatus.REFUNDED]: 'İade Edildi'
    };
    return statusTexts[status] || status;
  }

  getItemStatusText(status: OrderItemStatus): string {
    const statusTexts: Record<OrderItemStatus, string> = {
      [OrderItemStatus.PENDING]: 'Bekliyor',
      [OrderItemStatus.PREPARING]: 'Hazırlanıyor',
      [OrderItemStatus.SHIPPED]: 'Kargoya Verildi',
      [OrderItemStatus.DELIVERED]: 'Teslim Edildi',
      [OrderItemStatus.CANCELLED]: 'İptal Edildi',
      [OrderItemStatus.RETURNED]: 'İade Edildi'
    };
    return statusTexts[status] || status;
  }

  goToOrderDetail() {
    if (this.trackedOrder) {
      this.router.navigate(['/order-detail', this.trackedOrder.id]);
    }
  }

  resetSearch() {
    this.trackingData = { orderNumber: '', email: '' };
    this.trackingError = null;
    this.trackedOrder = null;
  }
}
