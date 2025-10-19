export enum NotificationType {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info'
}

export enum UserRole {
  CUSTOMER = 'customer',
  ADMIN = 'admin'
}

export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc'
}

export enum ProductSortField {
  CREATED_AT = 'created_at',
  NAME = 'name',
  PRICE = 'price',
  STOCK = 'stock_quantity'
}

export enum LoadingState {
  IDLE = 'idle',
  LOADING = 'loading',
  SUCCESS = 'success',
  ERROR = 'error'
}
