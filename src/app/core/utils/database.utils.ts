import { OrderStatus, OrderItemStatus, ShippingCompany } from '../models/order.model';

/**
 * Type guards for order-related enums
 */
export function isValidOrderStatus(status: string): status is OrderStatus {
  return Object.values(OrderStatus).includes(status as OrderStatus);
}

export function isValidOrderItemStatus(status: string): status is OrderItemStatus {
  return Object.values(OrderItemStatus).includes(status as OrderItemStatus);
}

export function isValidShippingCompany(company: string): company is ShippingCompany {
  return Object.values(ShippingCompany).includes(company as ShippingCompany);
}

/**
 * Database type converters
 */
export function convertToDbTimestamp(date: Date): string {
  return date.toISOString();
}

export function convertFromDbTimestamp(timestamp: string): Date {
  return new Date(timestamp);
}

/**
 * Price formatting utilities
 */
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'TRY'
  }).format(price);
}

export function parsePrice(priceString: string): number {
  return parseFloat(priceString.replace(/[^\d.,]/g, '').replace(',', '.'));
}

/**
 * Stock validation
 */
export function isInStock(stockQuantity?: number): boolean {
  return stockQuantity !== undefined && stockQuantity !== null && stockQuantity > 0;
}

/**
 * Effective price calculation
 */
export function getEffectivePrice(price?: number, salePrice?: number): number {
  if (salePrice && salePrice > 0 && salePrice < (price || 0)) {
    return salePrice;
  }
  return price || 0;
}

/**
 * Order number validation
 */
export function isValidOrderNumber(orderNumber: string): boolean {
  // TR + YYMMDD + - + sequence number pattern
  const pattern = /^TR\d{6}-\d+$/;
  return pattern.test(orderNumber);
}

/**
 * UUID validation
 */
export function isValidUUID(uuid: string): boolean {
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidPattern.test(uuid);
}
