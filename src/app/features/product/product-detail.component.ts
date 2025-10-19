import { Component, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Observable, switchMap, from, of, map } from 'rxjs';
import { Product, ProductVariant } from '../../core/models/product.model';
import { Category } from '../../core/models/category.model';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../core/services/cart.service';
import { CategoryRepository } from '../../core/repositories/category.repository';
import { ProductRepository } from '../../core/repositories/product.repository';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.scss']
})
export class ProductDetailComponent {
  product$: Observable<Product | null>;
  variants: ProductVariant[] = [];
  selectedVariant: ProductVariant | null = null;
  attributeKeys: string[] = [];
  selectedAttributes: Record<string, string> = {};

  // Ürün adedi için değişken
  quantity = 1;

  notification: { type: 'success' | 'error', message: string } | null = null;

  @ViewChild('sliderTrack') sliderTrack!: ElementRef<HTMLDivElement>;

  productImages: any[] = [];
  currentImageIndex = 0;
  categoryName = '';
  categoryBreadcrumb: Category[] = [];

  // Memoization için cache
  private attributeOptionsCache = new Map<string, { value: string, exists: boolean, outOfStock: boolean }[]>();
  private lastSelectedAttributes = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productRepository: ProductRepository,
    private cartService: CartService,
    private categoryRepository: CategoryRepository
  ) {
    this.product$ = this.route.paramMap.pipe(
      switchMap(params => {
        const id = params.get('id');
        const numericId = id ? Number(id) : NaN;
        if (!numericId || Number.isNaN(numericId)) {
          return of(null);
        }
        return from(this.productRepository.getByIdWithRelations(numericId)).pipe(
          map(res => (res?.data as Product | null) || null)
        );
      })
    );
    this.product$.subscribe(async product => {
      if (product && product.product_variants) {
        this.variants = product.product_variants;
        // Tüm attribute anahtarlarını bul
        const allKeys = new Set<string>();
        this.variants.forEach(v => {
          if (v.attributes) {
            Object.keys(v.attributes).forEach(k => allKeys.add(k));
          }
        });
        this.attributeKeys = Array.from(allKeys);
        // Başlangıçta hiçbir attribute seçili olmasın
        this.selectedAttributes = {};
        this.selectedVariant = null;
        // Cache'i temizle çünkü ürün değişti
        this.attributeOptionsCache.clear();
      }
      // Ürün görsellerini ayrı diziye ata
      this.productImages = product?.product_images || [];
      this.currentImageIndex = 0;
      // Kategori breadcrumb çek
      if (product && product.category_id) {
        const { data: breadcrumb, error } = await this.categoryRepository.getCategoryBreadcrumb(product.category_id);
        if (breadcrumb && !error) {
          this.categoryBreadcrumb = breadcrumb;
          this.categoryName = breadcrumb[breadcrumb.length - 1]?.name || '';
        } else {
          this.categoryBreadcrumb = [];
          this.categoryName = '';
        }
      } else {
        this.categoryBreadcrumb = [];
        this.categoryName = '';
      }
    });
  }

  getAttributeOptions(attrKey: string): { value: string, exists: boolean, outOfStock: boolean }[] {
    // Memoization için cache key oluştur
    const cacheKey = `${attrKey}-${JSON.stringify(this.selectedAttributes)}-${this.variants.length}`;

    // Eğer cache'de varsa, cached değeri döndür
    if (this.attributeOptionsCache.has(cacheKey)) {
      return this.attributeOptionsCache.get(cacheKey)!;
    }

    // Diğer attribute seçimlerini dikkate alarak seçenekleri oluştur
    const optionsMap = new Map<string, { exists: boolean, outOfStock: boolean }>();
    this.variants.forEach(v => {
      if (v.attributes && v.attributes[attrKey] !== undefined) {
        const attrValue = String(v.attributes[attrKey]); // Convert to string for Map key
        // Bu varyant, diğer seçili attribute'larla uyumlu mu?
        let matches = true;
        for (const key of this.attributeKeys) {
          if (key !== attrKey && this.selectedAttributes[key] && v.attributes[key] !== this.selectedAttributes[key]) {
            matches = false;
            break;
          }
        }
        if (!optionsMap.has(attrValue)) {
          optionsMap.set(attrValue, { exists: false, outOfStock: false });
        }
        if (matches) {
          // Kombinasyon varsa exists true
          const prev = optionsMap.get(attrValue)!;
          optionsMap.set(attrValue, {
            exists: true,
            outOfStock: (!prev.outOfStock && (v.stock_quantity || 0) === 0) || prev.outOfStock
          });
          // Eğer stok varsa outOfStock false, stok yoksa true
          if ((v.stock_quantity || 0) > 0) {
            optionsMap.set(attrValue, { exists: true, outOfStock: false });
          }
        }
      }
    });

    const result = Array.from(optionsMap.entries()).map(([value, obj]) => ({ value, ...obj }));

    // Cache'e kaydet
    this.attributeOptionsCache.set(cacheKey, result);

    return result;
  }

  onAttributeChange() {
    // Cache'i temizle çünkü attribute değerleri değişti
    this.attributeOptionsCache.clear();
    this.updateSelectedVariant();
  }

  updateSelectedVariant() {
    // Seçili attribute değerlerine tam uyan varyantı bul
    this.selectedVariant = this.variants.find(v => {
      if (!v.attributes) return false;
      return this.attributeKeys.every(key => v.attributes && v.attributes[key] === this.selectedAttributes[key]);
    }) || null;
  }

  selectedAllAttributes(): boolean {
    return this.attributeKeys.every(key => !!this.selectedAttributes[key]);
  }

  // Miktar arttırma ve azaltma fonksiyonları
  increaseQuantity(max: number) {
    this.quantity = Math.min(max, this.quantity + 1);
  }
  decreaseQuantity() {
    this.quantity = Math.max(1, this.quantity - 1);
  }

  addToCart(product: Product) {
    if (this.variants.length === 1) {
      const variant = this.variants[0];
      const stockQuantity = variant.stock_quantity || 0;
      if (stockQuantity > 0) {
        if (this.quantity < 1) {
          this.showNotification('error', 'Lütfen geçerli bir miktar girin.');
          return;
        }
        if (this.quantity > stockQuantity) {
          this.showNotification('error', 'Stoktaki ürün adedinden fazla ürün eklenemez!');
          return;
        }
        this.cartService.addItem(product, variant.id, this.quantity);
        this.showNotification('success', 'Ürün sepete eklendi!');
      } else {
        this.showNotification('error', 'Stokta yok!');
      }
    } else if (this.selectedVariant && (this.selectedVariant.stock_quantity || 0) > 0) {
      if (this.quantity < 1) {
        this.showNotification('error', 'Lütfen geçerli bir miktar girin.');
        return;
      }
      const selectedStockQuantity = this.selectedVariant.stock_quantity || 0;
      if (this.quantity > selectedStockQuantity) {
        this.showNotification('error', 'Stoktaki ürün adedinden fazla ürün eklenemez!');
        return;
      }
      this.cartService.addItem(product, this.selectedVariant.id, this.quantity);
      this.showNotification('success', 'Ürün sepete eklendi!');
    } else {
      this.showNotification('error', 'Lütfen geçerli bir varyant seçin ve stokta olduğundan emin olun.');
    }
  }

  scrollImages(direction: number) {
    if (this.sliderTrack && this.sliderTrack.nativeElement) {
      const track = this.sliderTrack.nativeElement;
      const scrollAmount = 120; // Her tıklamada kayacak piksel miktarı
      track.scrollLeft += direction * scrollAmount;
    }
  }

  showNotification(type: 'success' | 'error', message: string) {
    this.notification = { type, message };
    setTimeout(() => {
      this.notification = null;
    }, 2000);
  }

  prevImage() {
    if (!this.productImages.length) return;
    this.currentImageIndex = (this.currentImageIndex - 1 + this.productImages.length) % this.productImages.length;
  }

  nextImage() {
    if (!this.productImages.length) return;
    this.currentImageIndex = (this.currentImageIndex + 1) % this.productImages.length;
  }

  // Breadcrumb navigation methods
  navigateToHome() {
    this.router.navigate(['/']);
  }

  navigateToCategory(categoryId: number) {
    this.router.navigate(['/products'], { queryParams: { category: categoryId } });
  }
}
