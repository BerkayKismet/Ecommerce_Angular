import { Product, ProductVariant } from '../models/product.model';

/**
 * Type guards for product-related models
 */
export function hasStock(variant: ProductVariant): boolean {
  return variant.stock_quantity !== undefined && 
         variant.stock_quantity !== null && 
         variant.stock_quantity > 0;
}

export function isFeaturedProduct(product: Product): boolean {
  return product.is_featured === true;
}

export function getStockQuantity(variant: ProductVariant): number {
  return variant.stock_quantity ?? 0;
}

export function getPrice(variant: ProductVariant): number {
  return variant.price ?? 0;
}

export function getSalePrice(variant: ProductVariant): number | undefined {
  return variant.sale_price;
}

export function getEffectivePrice(variant: ProductVariant): number {
  const salePrice = getSalePrice(variant);
  const price = getPrice(variant);
  
  if (salePrice && salePrice > 0 && salePrice < price) {
    return salePrice;
  }
  
  return price;
}

export function hasValidPrice(variant: ProductVariant): boolean {
  return variant.price !== undefined && variant.price !== null && variant.price > 0;
}

export function getSku(variant: ProductVariant): string {
  return variant.sku ?? '';
}

/**
 * İndirim ile ilgili yardımcı fonksiyonlar
 */
export function hasDiscount(variant: ProductVariant): boolean {
  const salePrice = getSalePrice(variant);
  const price = getPrice(variant);
  return salePrice !== undefined && 
         salePrice !== null && 
         salePrice > 0 && 
         price > 0 && 
         salePrice < price;
}

export function getDiscountRate(variant: ProductVariant): number {
  return variant.discount_rate ?? 0;
}

export function getDiscountAmount(variant: ProductVariant): number {
  if (!hasDiscount(variant)) {
    return 0;
  }
  
  const price = getPrice(variant);
  const salePrice = getSalePrice(variant)!;
  return price - salePrice;
}

export function formatDiscountRate(discountRate: number): string {
  return `${discountRate}%`;
}

export function isOnSale(variant: ProductVariant): boolean {
  return hasDiscount(variant);
}
