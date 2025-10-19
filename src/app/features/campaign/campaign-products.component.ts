import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { takeUntil } from 'rxjs';

// Models
import { Product } from '../../core/models/product.model';
import { CampaignWithProducts } from '../../core/models/campaign.model';

// Services
import { CampaignRepository } from '../../core/repositories/campaign.repository';
import { CartService } from '../../core/services/cart.service';
import { NotificationService } from '../../shared/services/notification.service';

// Utils and Constants
import { formatPrice, truncateText } from '../../shared/utils/common.utils';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';

// Base Component
import { BaseComponent } from '../../shared/components/base.component';

@Component({
  selector: 'app-campaign-products',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './campaign-products.component.html',
  styleUrls: ['./campaign-products.component.scss']
})
export class CampaignProductsComponent extends BaseComponent implements OnInit {

  // Injected services
  private readonly campaignRepository = inject(CampaignRepository);
  private readonly cartService = inject(CartService);
  private readonly notificationService = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // Component state
  campaign: CampaignWithProducts | null = null;
  products: Product[] = [];
  loading = true;
  error: string | null = null;
  campaignSlug = '';

  ngOnInit(): void {
    this.subscribeToRoute();
  }

  private subscribeToRoute(): void {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.campaignSlug = params['slug'];
        if (this.campaignSlug) {
          this.loadCampaignData();
        }
      });
  }

  async loadCampaignData(): Promise<void> {
    this.loading = true;
    this.error = null;

    try {
      // Get campaign with products
      const campaignData = await this.campaignRepository.getCampaignWithProducts(this.campaignSlug);

      if (!campaignData) {
        this.error = 'Kampanya bulunamadı';
        this.loading = false;
        return;
      }

      this.campaign = campaignData;

      // Get full product data
      const products = await this.campaignRepository.getProductsByCampaignSlug(this.campaignSlug);
      this.products = products || [];

    } catch (error) {
      this.error = 'Kampanya yüklenirken hata oluştu';
      console.error('Error loading campaign:', error);
    } finally {
      this.loading = false;
    }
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

  // Navigation
  onProductClick(product: Product): void {
  this.router.navigate(['/products', product.id]);
  }

  onAddToCart(event: Event, product: Product): void {
    event.stopPropagation();
    this.addToCart(product);
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  // Template helpers
  trackByProductId(index: number, product: Product): number {
    return product.id;
  }
}
