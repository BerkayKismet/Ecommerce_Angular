import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderDetailFilter } from '../../models/order-detail.model';

@Component({
  selector: 'app-orders-filter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders-filter.component.html',
  styleUrl: './orders-filter.component.scss'
})
export class OrdersFilterComponent {
  @Input() filters: OrderDetailFilter = {};
  @Input() viewMode: 'list' | 'grid' = 'list';
  @Output() filtersChange = new EventEmitter<OrderDetailFilter>();
  @Output() clearFilters = new EventEmitter<void>();
  @Output() viewModeChange = new EventEmitter<void>();

  statusOptions = [
    { value: '', label: 'Tüm Durumlar' },
    { value: 'pending', label: 'Bekliyor' },
    { value: 'processing', label: 'İşleniyor' },
    { value: 'partially_shipped', label: 'Kısmen Kargoya Verildi' },
    { value: 'shipped', label: 'Kargoya Verildi' },
    { value: 'delivered', label: 'Teslim Edildi' },
    { value: 'cancelled', label: 'İptal Edildi' }
  ];

  onStatusChange(status: string): void {
    const updatedFilters = {
      ...this.filters,
      status: status || undefined
    };
    this.filtersChange.emit(updatedFilters);
  }

  onDateRangeChange(startDate: string, endDate: string): void {
    // Eğer her iki tarih de boşsa, tarih filtresini kaldır
    if (!startDate && !endDate) {
      const updatedFilters = {
        ...this.filters,
        dateRange: undefined
      };
      this.filtersChange.emit(updatedFilters);
      return;
    }

    // En az bir tarih varsa, filtreyi uygula
    const updatedFilters = {
      ...this.filters,
      dateRange: { 
        startDate: startDate || '', 
        endDate: endDate || '' 
      }
    };
    this.filtersChange.emit(updatedFilters);
  }

  onClearFilters(): void {
    this.clearFilters.emit();
  }

  onToggleView(): void {
    this.viewModeChange.emit();
  }

  hasActiveFilters(): boolean {
    const hasStatusFilter = !!this.filters.status;
    const hasDateFilter = !!(this.filters.dateRange && 
      (this.filters.dateRange.startDate || this.filters.dateRange.endDate));
    
    return hasStatusFilter || hasDateFilter;
  }
}
