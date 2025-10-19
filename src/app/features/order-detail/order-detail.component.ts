import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { OrderService } from '../../core/services/order.service';
import { BACKEND_SERVICE, IBackendService } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';
import { Order } from '../../core/models/order.model';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-detail.component.html',
  styleUrls: ['./order-detail.component.scss']
})
export class OrderDetailComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  order: Order | null = null;
  isLoading = true;
  error: string | null = null;
  isGuest = false;
  
  // URL parametreleri
  orderNumber: string | null = null;
  email: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private orderService: OrderService,
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService
  ) {}

  ngOnInit() {
    // Route params'ları al
    this.route.queryParams.subscribe(params => {
      this.orderNumber = params['orderNumber'];
      this.email = params['email'];
      
      if (this.orderNumber) {
        // Kullanıcı durumunu kontrol et ve sipariş detaylarını yükle
        this.supabaseService.user$.subscribe(user => {
          this.isGuest = !user || this.supabaseService.isGuestUser();
          this.loadOrderDetails();
        });
      } else {
        this.router.navigate(['/']);
      }
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadOrderDetails() {
    if (!this.orderNumber) return;

    this.isLoading = true;
    this.error = null;

    console.log('🔍 Order Detail - Sipariş detayları yükleniyor:', {
      orderNumber: this.orderNumber,
      email: this.email,
      isGuest: this.isGuest
    });

    // Eğer email parametresi varsa (header'dan geliyorsa) email ile takip et
    // Yoksa sadece sipariş numarası ile getir
    const orderObservable = this.email 
      ? this.orderService.trackOrderByNumberAndEmail(this.orderNumber, this.email)
      : this.isGuest 
        ? this.orderService.getGuestOrderByNumber(this.orderNumber)
        : this.orderService.getOrderByNumber(this.orderNumber);

    orderObservable
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (order) => {
          console.log('📦 Order Detail - Sipariş verisi alındı:', {
            order: order,
            hasOrderItems: order?.order_items ? order.order_items.length : 0,
            orderItems: order?.order_items
          });
          
          this.order = order;
          this.isLoading = false;
          
          if (!order) {
            this.error = 'Sipariş bulunamadı. Lütfen sipariş numaranızı ve e-posta adresinizi kontrol edin.';
          }
        },
        error: (error) => {
          console.error('❌ Order Detail - Sipariş detayları yüklenirken hata:', error);
          this.isLoading = false;
          this.error = 'Sipariş detayları yüklenirken bir hata oluştu. Lütfen tekrar deneyin.';
        }
      });
  }

  // Sipariş durumu metni
  getStatusText(status: string): string {
    const statusMap: Record<string, string> = {
      'pending': 'Beklemede',
      'processing': 'İşleniyor',
      'shipped': 'Kargoya Verildi',
      'delivered': 'Teslim Edildi',
      'cancelled': 'İptal Edildi',
      'payment_successful': 'Ödeme Başarılı',
      'partially_shipped': 'Kısmi Kargo',
      'refunded': 'İade Edildi'
    };
    return statusMap[status] || status;
  }

  // Sipariş toplam ürün sayısını hesapla
  getOrderItemsCount(): number {
    if (!this.order?.order_items) {
      console.log('⚠️ Order items yok:', this.order?.order_items);
      return 0;
    }
    const count = this.order.order_items.reduce((total, item) => total + item.quantity, 0);
    console.log('📊 Order items count:', count, 'items:', this.order.order_items);
    return count;
  }

  // Tam adres bilgisini getir
  getFullAddress(): string {
    if (!this.order) return '';
    
    const parts = [];
    if (this.order.neighbourhood?.name) parts.push(this.order.neighbourhood.name);
    if (this.order.district?.name) parts.push(this.order.district.name);
    if (this.order.province?.name) parts.push(this.order.province.name);
    
    return parts.join(' / ');
  }

  // Müşteri adını getir
  getCustomerName(): string {
    if (!this.order) return '';
    
    if (this.order.guest_name) {
      return `${this.order.guest_name} ${this.order.guest_surname || ''}`.trim();
    }
    
    return 'Kayıtlı Kullanıcı';
  }

  // Ana sayfaya git
  goToHome() {
    this.router.navigate(['/']);
  }

  // Siparişler sayfasına git (sadece kayıtlı kullanıcılar için)
  goToOrders() {
    if (!this.isGuest) {
      this.router.navigate(['/orders']);
    }
  }

  // Alışverişe devam et
  goToShopping() {
    this.router.navigate(['/products']);
  }
}
