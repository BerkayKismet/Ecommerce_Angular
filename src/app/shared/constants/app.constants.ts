export const APP_CONSTANTS = {
  // Storage keys
  CART_STORAGE_KEY: 'berkayshop_cart',
  
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // Shipping
  FREE_SHIPPING_THRESHOLD: 200, // TL
  DEFAULT_SHIPPING_COST: 29.99, // TL
  
  // Cart
  MIN_QUANTITY: 1,
  MAX_QUANTITY_DEFAULT: 10,
  
  // Notification display time
  NOTIFICATION_TIMEOUT: 3000, // ms
  
  // Image
  PRODUCT_PLACEHOLDER: '/assets/product-placeholder.svg',
  
  // Error messages
  ERROR_MESSAGES: {
    GENERIC: 'Bir hata oluştu. Lütfen tekrar deneyin.',
    NETWORK: 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.',
    NOT_FOUND: 'Aradığınız sayfa bulunamadı.',
    UNAUTHORIZED: 'Bu işlem için giriş yapmanız gerekiyor.',
    VALIDATION: 'Lütfen gerekli alanları doldurun.',
    OUT_OF_STOCK: 'Bu ürün stokta mevcut değil',
    QUANTITY_EXCEEDED: 'Stoktaki ürün adedinden fazla ürün eklenemez!'
  },
  
  // Success messages
  SUCCESS_MESSAGES: {
    ADDED_TO_CART: 'Ürün sepete eklendi',
    REMOVED_FROM_CART: 'Ürün sepetten çıkarıldı',
    CART_CLEARED: 'Sepet temizlendi',
    PROFILE_UPDATED: 'Profil güncellendi',
    ADDRESS_ADDED: 'Adres eklendi',
    ADDRESS_UPDATED: 'Adres güncellendi',
    ADDRESS_DELETED: 'Adres silindi',
    ORDER_CREATED: 'Sipariş oluşturuldu'
  }
} as const;
