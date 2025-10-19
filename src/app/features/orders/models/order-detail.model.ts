export interface OrderDetailFilter {
  status?: string;
  dateRange?: {
    startDate: string;
    endDate: string;
  };
}

export interface OrderListItem {
  id: number;
  order_number: string;
  created_at: string;
  status: string;
  total_price: number;
  item_count: number;
  preview_items: string[];
}

export interface OrderStatusDisplay {
  key: string;
  label: string;
  className: string;
  color: string;
}

export const ORDER_STATUS_DISPLAY: Record<string, OrderStatusDisplay> = {
  pending: {
    key: 'pending',
    label: 'Bekliyor',
    className: 'status-pending',
    color: '#f39c12'
  },
  processing: {
    key: 'processing',
    label: 'İşleniyor',
    className: 'status-processing',
    color: '#3498db'
  },
  partially_shipped: {
    key: 'partially_shipped',
    label: 'Kısmen Kargoya Verildi',
    className: 'status-partially-shipped',
    color: '#9b59b6'
  },
  shipped: {
    key: 'shipped',
    label: 'Kargoya Verildi',
    className: 'status-shipped',
    color: '#2980b9'
  },
  delivered: {
    key: 'delivered',
    label: 'Teslim Edildi',
    className: 'status-delivered',
    color: '#27ae60'
  },
  cancelled: {
    key: 'cancelled',
    label: 'İptal Edildi',
    className: 'status-cancelled',
    color: '#e74c3c'
  }
};
