import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { takeUntil } from 'rxjs';

// Models
import { Product } from '../../core/models/product.model';
import { Campaign, ActiveCampaign } from '../../core/models/campaign.model';

// Services
import { ProductRepository } from '../../core/repositories/product.repository';
import { CampaignRepository } from '../../core/repositories/campaign.repository';
import { CartService } from '../../core/services/cart.service';
import { NotificationService } from '../../shared/services/notification.service';

// Utils and Constants
import { formatPrice, truncateText } from '../../shared/utils/common.utils';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';

// Base Component
import { BaseComponent } from '../../shared/components/base.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent extends BaseComponent implements OnInit {

  // Injected services
  private readonly productRepository = inject(ProductRepository);
  private readonly campaignRepository = inject(CampaignRepository);
  private readonly cartService = inject(CartService);
  private readonly notificationService = inject(NotificationService);

  // Component state
  campaigns: ActiveCampaign[] = [];
  newestProducts: Product[] = [];
  saleProducts: Product[] = [];
  featuredProducts: Product[] = [];

  // Loading states
  campaignsLoading = true;
  newestLoading = true;
  saleLoading = true;
  featuredLoading = true;

  // Error states
  campaignsError: string | null = null;
  newestError: string | null = null;
  saleError: string | null = null;
  featuredError: string | null = null;

  // Swiper configuration for campaigns
  campaignCurrentIndex = 0;
  campaignAutoplayInterval: any;

  ngOnInit(): void {
    this.loadHomeData();
    this.startCampaignAutoplay();
  }

  override ngOnDestroy(): void {
    super.ngOnDestroy();
    this.stopCampaignAutoplay();
  }

  private async loadHomeData(): Promise<void> {
    // Load all sections in parallel
    const loadPromises = [
      this.loadActiveCampaigns(),
      this.loadNewestProducts(),
      this.loadSaleProducts(),
      this.loadFeaturedProducts()
    ];

    try {
      await Promise.allSettled(loadPromises);
    } catch (error) {
      console.error('Error loading home data:', error);
    }
  }

  async loadActiveCampaigns(): Promise<void> {
    this.campaignsLoading = true;
    this.campaignsError = null;

    try {
      this.campaigns = await this.campaignRepository.getActiveCampaigns();
    } catch (error) {
      this.campaignsError = 'Kampanyalar yüklenirken hata oluştu';
      console.error('Error loading campaigns:', error);
    } finally {
      this.campaignsLoading = false;
    }
  }

  async loadNewestProducts(): Promise<void> {
    this.newestLoading = true;
    this.newestError = null;

    try {
      const { data, error } = await this.productRepository.getNewestProducts(8);
      if (error) {
        throw error;
      }
      this.newestProducts = data || [];
    } catch (error) {
      this.newestError = 'En yeni ürünler yüklenirken hata oluştu';
      console.error('Error loading newest products:', error);
    } finally {
      this.newestLoading = false;
    }
  }

  async loadSaleProducts(): Promise<void> {
    this.saleLoading = true;
    this.saleError = null;

    try {
      const { data, error } = await this.productRepository.getProductsOnSale(8);
      if (error) {
        throw error;
      }
      this.saleProducts = data || [];
    } catch (error) {
      this.saleError = 'İndirimdeki ürünler yüklenirken hata oluştu';
      console.error('Error loading sale products:', error);
    } finally {
      this.saleLoading = false;
    }
  }

  async loadFeaturedProducts(): Promise<void> {
    this.featuredLoading = true;
    this.featuredError = null;

    try {
      const { data, error } = await this.productRepository.getFeaturedProducts(8);
      if (error) {
        throw error;
      }
      this.featuredProducts = data || [];
    } catch (error) {
      this.featuredError = 'Öne çıkan ürünler yüklenirken hata oluştu';
      console.error('Error loading featured products:', error);
    } finally {
      this.featuredLoading = false;
    }
  }

  // Campaign carousel methods
  private startCampaignAutoplay(): void {
    if (this.campaigns.length > 1) {
      this.campaignAutoplayInterval = setInterval(() => {
        this.nextCampaign();
      }, 5000); // 5 seconds
    }
  }

  private stopCampaignAutoplay(): void {
    if (this.campaignAutoplayInterval) {
      clearInterval(this.campaignAutoplayInterval);
    }
  }

  nextCampaign(): void {
    if (this.campaigns.length > 0) {
      this.campaignCurrentIndex = (this.campaignCurrentIndex + 1) % this.campaigns.length;
    }
  }

  prevCampaign(): void {
    if (this.campaigns.length > 0) {
      this.campaignCurrentIndex = this.campaignCurrentIndex === 0
        ? this.campaigns.length - 1
        : this.campaignCurrentIndex - 1;
    }
  }

  goToCampaign(index: number): void {
    this.campaignCurrentIndex = index;
  }

  onCampaignClick(campaign: ActiveCampaign): void {
    // Navigate to campaign products page
    window.location.href = `/campaign/${campaign.slug}`;
  }

  // Product helper methods
  getProductImage(product: Product): string {
    if (product.product_images && product.product_images.length > 0) {
      return product.product_images[0].image_url;
    }
    return APP_CONSTANTS.PRODUCT_PLACEHOLDER;
  }

  getProductPriceText(product: Product): { current: string; original?: string; hasDiscount: boolean } {
    if (!product.product_variants || product.product_variants.length === 0) {
      return { current: 'Fiyat bilgisi yok', hasDiscount: false };
    }

    // Get all current prices (sale_price if exists, otherwise regular price)
    const currentPrices = product.product_variants.map(variant => variant.sale_price || variant.price);
    const originalPrices = product.product_variants.map(variant => variant.price);

    // Check if there's any discount
    const hasDiscount = product.product_variants.some(variant =>
      variant.sale_price && variant.sale_price > 0 && variant.sale_price < variant.price
    );

    const minCurrentPrice = Math.min(...currentPrices);
    const maxCurrentPrice = Math.max(...currentPrices);

    let currentPriceText: string;
    let originalPriceText: string | undefined;

    // Format current price
    if (minCurrentPrice === maxCurrentPrice) {
      currentPriceText = formatPrice(minCurrentPrice);
    } else {
      currentPriceText = `${formatPrice(minCurrentPrice)} - ${formatPrice(maxCurrentPrice)}`;
    }

    // Format original price if there's a discount
    if (hasDiscount) {
      const minOriginalPrice = Math.min(...originalPrices);
      const maxOriginalPrice = Math.max(...originalPrices);

      if (minOriginalPrice === maxOriginalPrice) {
        originalPriceText = formatPrice(minOriginalPrice);
      } else {
        originalPriceText = `${formatPrice(minOriginalPrice)} - ${formatPrice(maxOriginalPrice)}`;
      }
    }

    return {
      current: currentPriceText,
      original: originalPriceText,
      hasDiscount
    };
  }

  getMaxDiscountRate(product: Product): number {
    if (!product.product_variants || product.product_variants.length === 0) {
      return 0;
    }

    const discountRates = product.product_variants
      .map(variant => variant.discount_rate || 0)
      .filter(rate => rate > 0);

    return discountRates.length > 0 ? Math.max(...discountRates) : 0;
  }

  getShortDescription(description: string | null | undefined): string {
    return truncateText(description, 100);
  }

  // Cart operations
  async addToCart(product: Product, variantId?: number): Promise<void> {
    try {
      const variant = this.getProductVariant(product, variantId);

      if (!variant) {
        this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.GENERIC);
        return;
      }

      if (!this.isVariantAvailable(variant)) {
        this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.OUT_OF_STOCK);
        return;
      }

      await this.cartService.addItem(product, variant.id, 1);
      this.notificationService.success(APP_CONSTANTS.SUCCESS_MESSAGES.ADDED_TO_CART);
    } catch {
      this.notificationService.error(APP_CONSTANTS.ERROR_MESSAGES.GENERIC);
    }
  }

  private getProductVariant(product: Product, variantId?: number) {
    if (!product.product_variants || product.product_variants.length === 0) {
      return null;
    }

    return variantId
      ? product.product_variants.find(v => v.id === variantId)
      : product.product_variants[0];
  }

  private isVariantAvailable(variant: any): boolean {
    return variant && variant.stock_quantity > 0;
  }

  onProductClick(product: Product): void {
    window.location.href = `/product/${product.id}`;
  }

  onAddToCart(event: Event, product: Product): void {
    event.stopPropagation();
    this.addToCart(product);
  }

  // Product carousel methods
  scrollCarousel(carousel: HTMLElement, direction: number): void {
  // İlk çocuk kartın gerçek genişliğini ve aralı��ı bul
  const firstCard = carousel.firstElementChild as HTMLElement | null;
  if (!firstCard) return;

  const styles = getComputedStyle(carousel);
  // gap, var(--gap) ile tanımlı; px cinsinden al
  const gap = parseFloat(styles.columnGap || styles.gap || '0');
  const cardWidth = firstCard.getBoundingClientRect().width;
  const step = cardWidth + gap; // Bir kart kaydır

    // Görünür kart sayısını CSS değişkeninden oku (varsayılan 4)
    let cardsPerView = parseFloat(styles.getPropertyValue('--cards'));
    if (!Number.isFinite(cardsPerView) || cardsPerView <= 0) {
      cardsPerView = 4;
    }

    const totalCards = carousel.children.length;
    const maxScrollLeft = carousel.scrollWidth - carousel.clientWidth;
    const current = carousel.scrollLeft;
    // Mevcut hizalı index
    const currentIndex = Math.round(current / step);
    const lastStartIndex = Math.max(0, totalCards - Math.round(cardsPerView));

    let nextIndex = currentIndex;
    if (direction > 0) {
      nextIndex = currentIndex >= lastStartIndex ? 0 : currentIndex + 1;
    } else {
      nextIndex = currentIndex <= 0 ? lastStartIndex : currentIndex - 1;
    }

    let target = nextIndex * step;
    if (target < 0) target = 0;
    if (target > maxScrollLeft) target = maxScrollLeft;

    carousel.scrollTo({ left: target, behavior: 'smooth' });
  }

  // Template helper methods
  trackByCampaignId(index: number, campaign: ActiveCampaign): number {
    return campaign.id;
  }

  trackByProductId(index: number, product: Product): number {
    return product.id;
  }
}
