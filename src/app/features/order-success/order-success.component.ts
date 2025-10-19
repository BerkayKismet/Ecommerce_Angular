import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { OrderService } from '../../core/services/order.service';
import { BACKEND_SERVICE, IBackendService } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';
import { Order } from '../../core/models/order.model';

@Component({
  selector: 'app-order-success',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-success.component.html',
  styleUrls: ['./order-success.component.scss']
})
export class OrderSuccessComponent implements OnInit {
  orderNumber: string | null = null;
  guestEmail: string | null = null;
  order: Order | null = null;
  isLoading = true;
  error: string | null = null;
  isGuest = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private orderService: OrderService,
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService
  ) {}

  ngOnInit() {
    // Route params'ı al
    this.route.queryParams.subscribe(params => {
      this.orderNumber = params['orderNumber'];
      this.guestEmail = params['guestEmail'];
      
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

  private loadOrderDetails() {
    if (!this.orderNumber) return;

    const orderObservable = this.isGuest 
      ? this.orderService.getGuestOrderByNumber(this.orderNumber, this.guestEmail || undefined)
      : this.orderService.getOrderByNumber(this.orderNumber);

    orderObservable.subscribe({
      next: (order) => {
        this.order = order;
        this.isLoading = false;
        
        // Eğer sipariş detayları alınamadıysa ama sipariş numarası varsa, basit görünümü göster
        if (!order && this.orderNumber) {
          console.warn('Sipariş detayları alınamadı, basit görünüm gösteriliyor');
        }
      },
      error: (error) => {
        console.error('Sipariş detayları yüklenirken hata:', error);
        this.isLoading = false;
        
        // Hata durumunda da en azından sipariş numarasını göster
        if (this.orderNumber) {
          console.warn('Hata nedeniyle basit görünüm gösteriliyor');
          this.order = null;
        } else {
          this.error = 'Sipariş detayları yüklenirken bir hata oluştu.';
        }
      }
    });
  }

  goToHome() {
    this.router.navigate(['/']);
  }

  goToOrders() {
    this.router.navigate(['/orders']);
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'pending':
        return 'Bekliyor';
      case 'processing':
        return 'İşleniyor';
      case 'partially_shipped':
        return 'Kısmen Kargoya Verildi';
      case 'shipped':
        return 'Kargoya Verildi';
      case 'delivered':
        return 'Teslim Edildi';
      case 'cancelled':
        return 'İptal Edildi';
      default:
        return status;
    }
  }
}
