import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Services
import { OrdersService } from './services/orders.service';
import { BACKEND_SERVICE, IBackendService, BackendUser } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';

// Models
import { Order } from '../../core/models/order.model';
import { OrderDetailFilter } from './models/order-detail.model';

// Components
import { OrderCardComponent, OrdersFilterComponent } from './components';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [
    CommonModule,
    OrderCardComponent,
    OrdersFilterComponent
  ],
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.scss']
})
export class OrdersComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  currentUser: BackendUser | null = null;
  orders: Order[] = [];
  filteredOrders: Order[] = [];
  isLoading = true;
  error: string | null = null;
  filters: OrderDetailFilter = {};
  viewMode: 'list' | 'grid' = 'list';

  constructor(
    private ordersService: OrdersService,
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.subscribeToUser();
    this.subscribeToOrdersState();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private subscribeToUser(): void {
    this.supabaseService.user$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.currentUser = user;

        if (user) {
          this.loadUserOrders();
        } else {
          this.router.navigate(['/auth']);
        }
      });
  }

  private subscribeToOrdersState(): void {
    this.ordersService.state$
      .pipe(takeUntil(this.destroy$))
      .subscribe(state => {
        this.orders = state.orders;
        this.filteredOrders = state.filteredOrders;
        this.isLoading = state.isLoading;
        this.error = state.error;
        this.filters = state.filters;
      });
  }

  private loadUserOrders(): void {
    if (!this.currentUser) return;

    this.ordersService.loadUserOrders(this.currentUser.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        error: (error) => {
          console.error('Siparişler yüklenirken hata:', error);
        }
      });
  }

  // Event handlers
  onFiltersChange(filters: OrderDetailFilter): void {
    this.ordersService.setFilters(filters);
  }

  onClearFilters(): void {
    this.ordersService.clearFilters();
  }

  onViewOrderDetail(orderId: number): void {
    // Sipariş detayları için order_number'ı bul
    const order = this.orders.find(o => o.id === orderId);
    if (order) {
      this.router.navigate(['/order-detail'], {
        queryParams: {
          orderNumber: order.order_number
        }
      });
    }
  }

  onRetryLoad(): void {
    this.loadUserOrders();
  }

  onNavigateToShop(): void {
    this.router.navigate(['/']);
  }

  onToggleView(): void {
    this.viewMode = this.viewMode === 'list' ? 'grid' : 'list';
  }

  // Template getters
  get displayedOrders(): Order[] {
    // Eğer filtre aktifse, filtrelenmiş siparişleri göster (boş olsa bile)
    // Filtre aktif değilse, tüm siparişleri göster
    return this.hasActiveFilters ? this.filteredOrders : this.orders;
  }

  get hasOrders(): boolean {
    return this.orders.length > 0;
  }

  get hasActiveFilters(): boolean {
    const hasStatusFilter = !!this.filters.status;
    const hasDateFilter = !!(this.filters.dateRange &&
      (this.filters.dateRange.startDate || this.filters.dateRange.endDate));

    return hasStatusFilter || hasDateFilter;
  }

  get currentUserEmail(): string | undefined {
    return this.currentUser?.email;
  }

  // Track by function for performance
  trackByOrderId(index: number, order: Order): number {
    return order.id;
  }
}
