import { Component, ElementRef, HostListener, Input, OnInit, OnDestroy } from '@angular/core';
import { Observable, Subject, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { BACKEND_SERVICE, IBackendService } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';
import { CategoryService } from '../../features/categories/services/category.service';
import { Category } from '../../core/models/category.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit, OnDestroy {
  @Input() user$!: Observable<any>;

  private destroy$ = new Subject<void>();
  
  categories: (Category & { hasSubcategories?: boolean })[] = [];
  showCategories = false;
  showProfileMenu = false;
  selectedParentCategory: Category | null = null;

  // Çok seviyeli kategori yığını - optimized structure
  categoryStack: { category: Category | null, categories: (Category & { hasSubcategories?: boolean })[] }[] = [];

  constructor(
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService, 
    private categoryService: CategoryService,
    private router: Router, 
    private elementRef: ElementRef
  ) {}

  async ngOnInit() {
    // Category state değişikliklerini dinle
    this.categoryService.state$
      .pipe(takeUntil(this.destroy$))
      .subscribe(state => {
        if (state.rootCategories) {
          this.categories = state.rootCategories;
        }
      });

    // Kategorileri yükle
    try {
      await this.categoryService.loadCategories();
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  async signOut() {
    await this.supabaseService.signOut();
    this.router.navigate(['/auth']);
  }

  async toggleCategories() {
    if (this.showCategories) {
      this.showCategories = false;
      this.categoryStack = []; // Stack'i temizle
    } else {
      this.showCategories = true;
      this.categoryStack = [];
      
      // Root kategoriler zaten cache'de hazır olmalı
      const rootCategories = await this.categoryService.getRootCategories();
      this.categoryStack.push({ category: null, categories: rootCategories });
    }
    // Kategoriler menü açıkken profile menüsü kapalı olsun
    if (this.showCategories) {
      this.closeProfileMenu();
    }
  }

  // Kategorileri programatik olarak kapatmak için yardımcı fonksiyon
  closeCategories() {
    this.showCategories = false;
    this.categoryStack = [];
  }

  async toggleProfileMenu() {
    this.showProfileMenu = !this.showProfileMenu;
    // Profile menü açıkken kategoriler menüsü kapalı olsun
    if (this.showProfileMenu) {
      this.closeCategories();
    }
  }

  // Profile menüsünü programatik olarak kapatmak için yardımcı fonksiyon
  closeProfileMenu() {
    this.showProfileMenu = false;
  }

  async selectCategory(category: Category & { hasSubcategories?: boolean }, level: number) {
    // Seçilen seviyeden sonrasını sil
    this.categoryStack = this.categoryStack.slice(0, level + 1);
    
    // hasSubcategories flag'i varsa onu kullan, yoksa kontrol et
    let hasSubcategories: boolean;
    if (category.hasSubcategories !== undefined) {
      hasSubcategories = category.hasSubcategories;
    } else {
      hasSubcategories = await this.categoryService.hasSubcategories(category.id);
    }
    
    if (hasSubcategories) {
      const subcategories = await this.categoryService.getSubcategories(category.id);
      this.categoryStack.push({ category, categories: subcategories });
    } else {
      // Alt kategori yoksa ürünlere git ve kategorileri kapat
      this.router.navigate(['/products'], { queryParams: { category: category.id } });
      this.closeCategories();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    
    // Kategori menü kontrolü
    if (this.showCategories) {
      const categoryMenuWrapper = this.elementRef.nativeElement.querySelector('.category-menu-wrapper');
      if (categoryMenuWrapper && !categoryMenuWrapper.contains(target)) {
        this.closeCategories();
      }
    }
    
    // Profile menü kontrolü
    if (this.showProfileMenu) {
      const profileMenuWrapper = this.elementRef.nativeElement.querySelector('.profile-menu-wrapper');
      if (profileMenuWrapper && !profileMenuWrapper.contains(target)) {
        this.closeProfileMenu();
      }
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      if (this.showCategories) {
        this.closeCategories();
        event.preventDefault();
      }
      if (this.showProfileMenu) {
        this.closeProfileMenu();
        event.preventDefault();
      }
    }
  }
}
