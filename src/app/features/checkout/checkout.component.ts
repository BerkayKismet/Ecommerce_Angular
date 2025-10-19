import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, takeUntil, of } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';

import { CartService, CartItem } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { BACKEND_SERVICE, IBackendService, BackendUser } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';
import { NotificationService } from '../../shared/services/notification.service';
import { Province, District, Neighbourhood } from '../../core/models/address.model';
import {
  CreateOrderRequest,
  CartItemInput
} from '../../core/models/order.model';
import { UserAddress } from '../../core/models/profile.model';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  checkoutForm!: FormGroup;
  cartItems: CartItem[] = [];
  currentUser: BackendUser | null = null;

  // Adres verileri
  provinces: Province[] = [];
  districts: District[] = [];
  neighbourhoods: Neighbourhood[] = [];
  userAddresses: UserAddress[] = [];

  // UI durumları
  isSubmitting = false;
  isLoadingAddresses = false;
  showNewAddressForm = false;

  // Fiyat hesaplamaları
  subtotal = 0;
  shippingFee = 29.99;
  total = 0;
  discount = 0;

  // Ödeme seçenekleri
  selectedInstallment = 1;
  selectedPaymentMethod = 'cash_on_delivery'; // Default: kapıda ödeme

  constructor(
    private fb: FormBuilder,
    private cartService: CartService,
    private orderService: OrderService,
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService,
    private notificationService: NotificationService,
    private router: Router
  ) {
    this.initializeForm();
  }

  formatCardExpiry(event: any) {
    let value = event.target.value.replace(/[^\d]/g, '');
    if (value.length > 2) {
      value = value.substring(0, 2) + '/' + value.substring(2, 4);
    }
    event.target.value = value.substring(0, 5);
    this.checkoutForm.get('cardExpiry')?.setValue(event.target.value);
  }

  formatCardNumber(event: any) {
    let value = event.target.value.replace(/\D/g, '');
    value = value.substring(0, 16);
    const formatted = value.replace(/(.{4})/g, '$1 ').trim();
    event.target.value = formatted;
    this.checkoutForm.get('cardNumber')?.setValue(formatted);
  }

  formatDisplayCardNumber(cardNumber: string | null): string {
    if (!cardNumber) return '•••• •••• •••• ••••';

    // Remove all non-digits
    const cleaned = cardNumber.replace(/\D/g, '');

    // If less than 4 digits, show as dots
    if (cleaned.length < 4) return '•••• •••• •••• ••••';

    // Format with dots for security
    let formatted = '';
    for (let i = 0; i < 16; i += 4) {
      if (i < cleaned.length) {
        const chunk = cleaned.slice(i, i + 4);
        if (i === 0) {
          // Show first 4 digits
          formatted += chunk.padEnd(4, '•');
        } else if (i === 12 && cleaned.length >= 13) {
          // Show last 4 digits
          formatted += chunk.padEnd(4, '•');
        } else {
          // Hide middle digits
          formatted += '••••';
        }
      } else {
        formatted += '••••';
      }
      if (i < 12) formatted += ' ';
    }

    return formatted;
  }

  getCardType(): string {
    const cardNumber = this.checkoutForm.get('cardNumber')?.value?.replace(/\D/g, '') || '';

    if (cardNumber.startsWith('4')) {
      return 'visa';
    } else if (cardNumber.startsWith('5') || cardNumber.startsWith('2')) {
      return 'mastercard';
    }

    return 'unknown';
  }

  ngOnInit() {
    // Sepet boşsa anasayfaya yönlendir
    this.cartItems = this.cartService.getItems();
    if (this.cartItems.length === 0) {
      this.router.navigate(['/']);
      return;
    }

    this.calculateTotals();
    this.loadInitialData();
    this.setupFormSubscriptions();

    // Form başlangıç değeri ile senkronize et
    this.selectedPaymentMethod = this.checkoutForm.get('paymentMethod')?.value || 'cash_on_delivery';
    this.updatePaymentValidators();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm() {
    this.checkoutForm = this.fb.group({
      // Ödeme yöntemi seçimi
      paymentMethod: ['cash_on_delivery', Validators.required],
      // Kişisel bilgiler (misafir için)
      guestInfo: this.fb.group({
        name: [''],
        surname: [''],
        email: ['', [Validators.email]],
        phone: ['']
      }),
      // Kartla ödeme simülasyonu alanları
      cardHolder: [''],
      cardNumber: [''],
      cardExpiry: [''],
      cardCvv: [''],
      // Adres seçimi
      selectedAddressId: [null],
      useNewAddress: [false],
      // Yeni adres formu
      newAddress: this.fb.group({
        address_name: [''],
        province_id: [null, Validators.required],
        district_id: [null, Validators.required],
        neighbourhood_id: [null, Validators.required],
        address_line: ['', Validators.required]
      }),
      // Kullanım koşulları ve pazarlama onayları
      acceptTerms: [false, Validators.requiredTrue],
      acceptMarketing: [false]
    });
  }

  private loadInitialData() {
    // Kullanıcı bilgilerini al
    this.supabaseService.user$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.currentUser = user;
        this.updateFormValidators();

        if (user) {
          this.loadUserAddresses();
        }
      });

    // İlleri yükle
    this.orderService.getProvinces()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (provinces) => {
          this.provinces = provinces;
        },
        error: (error) => {
          console.error('İller yüklenirken hata:', error);
        }
      });
  }

  private loadUserAddresses() {
    if (!this.currentUser) return;

    this.isLoadingAddresses = true;
    this.orderService.getUserAddresses(this.currentUser.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (addresses) => {
          this.userAddresses = addresses;
          this.isLoadingAddresses = false;

          if (addresses.length === 0) {
            // Kullanıcının hiç adresi yok - yeni adres formunu aç
            this.checkoutForm.get('useNewAddress')?.setValue(true);
            this.checkoutForm.get('selectedAddressId')?.setValue(null);
            this.onAddressSelectionChange();
          } else {
            // Varsayılan adresi seç
            const defaultAddress = addresses.find(addr => addr.is_default);
            if (defaultAddress) {
              this.checkoutForm.get('selectedAddressId')?.setValue(defaultAddress.id);
              this.checkoutForm.get('useNewAddress')?.setValue(false);
            } else {
              // Varsayılan adres yok - ilk adresi seç
              this.checkoutForm.get('selectedAddressId')?.setValue(addresses[0].id);
              this.checkoutForm.get('useNewAddress')?.setValue(false);
            }
            this.onAddressSelectionChange();
          }

          // Form validasyonunu güncelle
          this.updateFormValidators();
        },
        error: (error) => {
          console.error('Adresler yüklenirken hata:', error);
          this.isLoadingAddresses = false;
          // Hata durumunda yeni adres formunu aç
          this.checkoutForm.get('useNewAddress')?.setValue(true);
          this.checkoutForm.get('selectedAddressId')?.setValue(null);
          this.onAddressSelectionChange();
        }
      });
  }

  private setupFormSubscriptions() {
    // İl değişikliğinde ilçeleri yükle
    this.checkoutForm.get('newAddress.province_id')?.valueChanges
      .pipe(
        startWith(null),
        switchMap(provinceId =>
          provinceId ? this.orderService.getDistricts(provinceId) : of([])
        ),
        takeUntil(this.destroy$)
      )
      .subscribe(districts => {
        this.districts = districts;
        this.checkoutForm.get('newAddress.district_id')?.setValue(null);
        this.neighbourhoods = [];
      });

    // İlçe değişikliğinde mahalleleri yükle
    this.checkoutForm.get('newAddress.district_id')?.valueChanges
      .pipe(
        startWith(null),
        switchMap(districtId =>
          districtId ? this.orderService.getNeighbourhoods(districtId) : of([])
        ),
        takeUntil(this.destroy$)
      )
      .subscribe(neighbourhoods => {
        this.neighbourhoods = neighbourhoods;
        this.checkoutForm.get('newAddress.neighbourhood_id')?.setValue(null);
      });

    // Ödeme yöntemi değişikliklerini dinle
    this.checkoutForm.get('paymentMethod')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(paymentMethod => {
        this.selectedPaymentMethod = paymentMethod;
        this.updatePaymentValidators();
      });
  }

  onPaymentMethodChange() {
    this.selectedPaymentMethod = this.checkoutForm.get('paymentMethod')?.value;
    console.log('Ödeme yöntemi değişti:', this.selectedPaymentMethod);
    this.updatePaymentValidators();

    // Form validasyonunu güncelle
    this.checkoutForm.updateValueAndValidity();
  }

  onInstallmentChange(installment: number) {
    this.selectedInstallment = installment;
  }

  private updatePaymentValidators() {
    const cardHolder = this.checkoutForm.get('cardHolder');
    const cardNumber = this.checkoutForm.get('cardNumber');
    const cardExpiry = this.checkoutForm.get('cardExpiry');
    const cardCvv = this.checkoutForm.get('cardCvv');

    if (this.selectedPaymentMethod === 'credit_card') {
      // Kartla ödeme seçiliyse kart bilgileri zorunlu
      cardHolder?.setValidators([Validators.required, Validators.minLength(3)]);
      cardNumber?.setValidators([Validators.required, Validators.pattern(/^\d{4}\s\d{4}\s\d{4}\s\d{4}$/)]);
      cardExpiry?.setValidators([Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])\/(\d{2})$/)]);
      cardCvv?.setValidators([Validators.required, Validators.pattern(/^\d{3}$/)]);
    } else {
      // Kapıda ödeme seçiliyorsa kart bilgileri zorunlu değil
      cardHolder?.clearValidators();
      cardNumber?.clearValidators();
      cardExpiry?.clearValidators();
      cardCvv?.clearValidators();

      // Kapıda ödeme için kart alanlarını temizle
      cardHolder?.setValue('');
      cardNumber?.setValue('');
      cardExpiry?.setValue('');
      cardCvv?.setValue('');
    }

    // Validasyonları güncelle
    cardHolder?.updateValueAndValidity();
    cardNumber?.updateValueAndValidity();
    cardExpiry?.updateValueAndValidity();
    cardCvv?.updateValueAndValidity();
  }

  private updateFormValidators() {
    const guestInfoGroup = this.checkoutForm.get('guestInfo') as FormGroup;

    if (this.currentUser && !this.supabaseService.isGuestUser()) {
      // Kayıtlı kullanıcı - misafir bilgileri zorunlu değil
      guestInfoGroup.get('name')?.clearValidators();
      guestInfoGroup.get('surname')?.clearValidators();
      guestInfoGroup.get('email')?.clearValidators();
      guestInfoGroup.get('phone')?.clearValidators();

      // Kayıtlı kullanıcı için adres seçimi kontrolü ekle (sadece adres yüklendikten sonra)
      if (!this.isLoadingAddresses) {
        this.checkoutForm.get('selectedAddressId')?.setValidators([this.addressSelectionValidator.bind(this)]);
      }
    } else {
      // Misafir veya anonim kullanıcı - bilgiler zorunlu
      guestInfoGroup.get('name')?.setValidators([Validators.required]);
      guestInfoGroup.get('surname')?.setValidators([Validators.required]);
      guestInfoGroup.get('email')?.setValidators([Validators.required, Validators.email]);
      guestInfoGroup.get('phone')?.setValidators([Validators.required]);

      // Misafir veya anonim kullanıcı için adres seçimi kontrolü kaldır
      this.checkoutForm.get('selectedAddressId')?.clearValidators();
    }

    // Tüm kontrolleri güncelle
    guestInfoGroup.updateValueAndValidity();
    this.checkoutForm.get('selectedAddressId')?.updateValueAndValidity();

    // Form durumunu güncelle
    this.checkoutForm.updateValueAndValidity();
  }

  // Adres seçimi için custom validator
  private addressSelectionValidator(control: any) {
    if (!this.currentUser || this.supabaseService.isGuestUser()) {
      return null; // Misafir kullanıcı için geçerli değil
    }

    // Form tam olarak başlatılmadıysa validasyon yapma
    if (!this.checkoutForm) {
      return null;
    }

    // Adresler henüz yüklenmemişse validasyon yapma
    if (this.isLoadingAddresses) {
      return null;
    }

    const useNewAddress = this.checkoutForm.get('useNewAddress')?.value;
    const selectedAddressId = control.value;

    // Yeni adres kullanılıyorsa adres seçimi zorunlu değil
    if (useNewAddress === true) {
      return null;
    }

    // Kullanıcının hiç adresi yoksa ve yeni adres kullanmıyorsa hata
    if (this.userAddresses.length === 0 && !useNewAddress) {
      return { addressRequired: true };
    }

    // Mevcut adres kullanılıyorsa adres seçimi zorunlu
    if (useNewAddress === false && !selectedAddressId) {
      return { addressRequired: true };
    }

    // Seçilen adresin mevcut adresler listesinde olup olmadığını kontrol et
    if (selectedAddressId && this.userAddresses && this.userAddresses.length > 0) {
      const addressExists = this.userAddresses.some(addr => addr.id === selectedAddressId);
      if (!addressExists) {
        return { invalidAddress: true };
      }
    }

    return null;
  }

  private calculateTotals() {
    this.subtotal = this.cartItems.reduce((sum, item) =>
      sum + (this.getEffectivePrice(item.variant) * item.quantity), 0
    );

    this.shippingFee = this.orderService.calculateShippingFee();
    this.total = this.subtotal + this.shippingFee;
  }

  // İndirim yardımcı metodları
  hasDiscount(variant: any): boolean {
    return !!(variant?.sale_price && variant.price && variant.sale_price < variant.price);
  }

  getEffectivePrice(variant: any): number {
    if (this.hasDiscount(variant)) {
      return variant.sale_price;
    }
    return variant?.price || 0;
  }

  getDiscountRate(variant: any): number {
    return variant?.discount_rate || 0;
  }

  onAddressRadioChange(event: any) {
    this.checkoutForm.get('useNewAddress')?.setValue(false);
    this.onAddressSelectionChange(event);
  }

  onAddressSelectionChange(event?: any) {
    const useNewAddress = this.checkoutForm.get('useNewAddress')?.value;
    const newAddressGroup = this.checkoutForm.get('newAddress') as FormGroup;

    console.log('Adres seçimi değişti:', { useNewAddress, currentUser: !!this.currentUser });

    if (useNewAddress) {
      // Yeni adres kullanılacak - validasyonları aktif et
      newAddressGroup.get('province_id')?.setValidators([Validators.required]);
      newAddressGroup.get('district_id')?.setValidators([Validators.required]);
      newAddressGroup.get('neighbourhood_id')?.setValidators([Validators.required]);
      newAddressGroup.get('address_line')?.setValidators([Validators.required]);

      if (this.currentUser) {
        newAddressGroup.get('name')?.setValidators([Validators.required]);
        newAddressGroup.get('surname')?.setValidators([Validators.required]);
        newAddressGroup.get('phone')?.setValidators([Validators.required]);
        newAddressGroup.get('title')?.setValidators([Validators.required]);
      }

      // Kayıtlı adres seçimini temizle
      if (this.currentUser) {
        this.checkoutForm.get('selectedAddressId')?.setValue(null);
      }
    } else {
      // Mevcut adres kullanılacak - yeni adres validasyonlarını temizle
      Object.keys(newAddressGroup.controls).forEach(key => {
        newAddressGroup.get(key)?.clearValidators();
        newAddressGroup.get(key)?.setValue('');
      });
    }

    // Validasyonları güncelle
    newAddressGroup.updateValueAndValidity();

    // Adres seçimi validasyonunu tetikle
    if (this.currentUser) {
      this.checkoutForm.get('selectedAddressId')?.updateValueAndValidity();
    }

    // Tüm form validasyonunu güncelle
    this.checkoutForm.updateValueAndValidity();
  }

  async onSubmit() {
    console.log('Submit metodu çağrıldı', {
      selectedPaymentMethod: this.selectedPaymentMethod,
      formValid: this.checkoutForm.valid,
      isSubmitting: this.isSubmitting,
      acceptTerms: this.checkoutForm.get('acceptTerms')?.value
    });

    // Kullanım koşulları kontrolü
    if (!this.checkoutForm.get('acceptTerms')?.value) {
      this.notificationService.error('Kullanım koşullarını kabul etmeniz gerekmektedir.');
      this.checkoutForm.get('acceptTerms')?.markAsTouched();
      return;
    }

    // Ödeme yöntemi kontrolü
    if (this.selectedPaymentMethod === 'credit_card') {
      // Kart simülasyon kontrolü
      const cardHolder = this.checkoutForm.get('cardHolder')?.value;
      const cardNumber = this.checkoutForm.get('cardNumber')?.value?.replace(/\s/g, '');
      const cardExpiry = this.checkoutForm.get('cardExpiry')?.value;
      const cardCvv = this.checkoutForm.get('cardCvv')?.value;

      if (!cardHolder || cardHolder.length < 3 ||
          !cardNumber || !cardExpiry || !cardCvv ||
          !/^\d{16}$/.test(cardNumber) ||
          !/^(0[1-9]|1[0-2])\/(\d{2})$/.test(cardExpiry) ||
          !/^\d{3}$/.test(cardCvv)) {
        this.notificationService.error('Kart bilgileri eksik veya hatalı!');
        return;
      }
      // Simülasyon: Ödeme başarılı
      this.notificationService.success('Ödeme başarıyla simüle edildi! Siparişiniz oluşturuluyor...');
    } else {
      // Kapıda ödeme seçili
      console.log('Kapıda ödeme seçili - ödeme kontrolü atlanıyor');
    }
    // Debug: Form durumunu logla
    console.log('Form durumu:', {
      formValid: this.checkoutForm.valid,
      formErrors: this.getFormErrors(),
      formValue: this.checkoutForm.value,
      userAddresses: this.userAddresses.length,
      currentUser: !!this.currentUser,
      useNewAddress: this.checkoutForm.get('useNewAddress')?.value,
      selectedAddressId: this.checkoutForm.get('selectedAddressId')?.value
    });

    // Form gönderiliyorsa bekle
    if (this.isSubmitting) {
      return;
    }

    // Kayıtlı kullanıcı için özel kontroller (anonim olmayan)
    if (this.currentUser && !this.supabaseService.isGuestUser()) {
      const useNewAddress = this.checkoutForm.get('useNewAddress')?.value;
      const selectedAddressId = this.checkoutForm.get('selectedAddressId')?.value;

      // Adres durumu kontrolü
      if (!useNewAddress && !selectedAddressId && this.userAddresses.length > 0) {
        console.error('Adres seçimi hatası: Kayıtlı adres seçilmeli');
        this.notificationService.error('Lütfen bir teslimat adresi seçin veya yeni adres ekleyin.');
        this.checkoutForm.get('selectedAddressId')?.markAsTouched();
        return;
      }

      if (!useNewAddress && this.userAddresses.length === 0) {
        console.error('Adres hatası: Kullanıcının kayıtlı adresi yok');
        this.notificationService.error('Teslimat için bir adres eklemeniz gerekmektedir.');
        this.checkoutForm.get('useNewAddress')?.setValue(true);
        this.onAddressSelectionChange();
        return;
      }
    }

    // Form tüm alanları ile kontrol et
    this.markFormGroupTouched(this.checkoutForm);

    if (this.checkoutForm.invalid) {
      console.log('Form geçersiz:', {
        errors: this.getFormErrors()
      });
      return;
    }

    this.isSubmitting = true;

    const formData = this.checkoutForm.value;
    const cartItemsInput: CartItemInput[] = this.cartItems.map(item => ({
      variant_id: item.variantId,
      quantity: item.quantity
    }));

    // Adres bilgilerini güvenli şekilde al
    let userAddressId = null;
    let provinceId = null;
    let districtId = null;
    let neighbourhoodId = null;
    let addressLine = null;

    if (this.currentUser && !this.supabaseService.isGuestUser()) {
      if (formData.useNewAddress) {
        // Yeni adres kullanılıyor
        provinceId = formData.newAddress.province_id;
        districtId = formData.newAddress.district_id;
        neighbourhoodId = formData.newAddress.neighbourhood_id;
        addressLine = formData.newAddress.address_line;
      } else {
        // Mevcut adres kullanılıyor
        userAddressId = formData.selectedAddressId;
        if (!userAddressId) {
          this.notificationService.error('Lütfen bir teslimat adresi seçin.');
          this.isSubmitting = false;
          return;
        }
      }
    } else {
      // Misafir veya anonim kullanıcı - yeni adres formu zorunlu
      provinceId = formData.newAddress.province_id;
      districtId = formData.newAddress.district_id;
      neighbourhoodId = formData.newAddress.neighbourhood_id;
      addressLine = formData.newAddress.address_line;
    }

    const orderRequest: CreateOrderRequest = {
      cart_items: cartItemsInput,
      shipping_fee: this.shippingFee,
      user_id: (this.currentUser && !this.supabaseService.isGuestUser()) ? this.currentUser.id : undefined,
      user_address_id: userAddressId,
      guest_name: (!this.currentUser || this.supabaseService.isGuestUser()) ? formData.guestInfo.name : null,
      guest_surname: (!this.currentUser || this.supabaseService.isGuestUser()) ? formData.guestInfo.surname : null,
      guest_email: (!this.currentUser || this.supabaseService.isGuestUser()) ? formData.guestInfo.email : null,
      guest_phone: (!this.currentUser || this.supabaseService.isGuestUser()) ? formData.guestInfo.phone : null,
      province_id: provinceId,
      district_id: districtId,
      neighbourhood_id: neighbourhoodId,
      address_line: addressLine
    };

    console.log('Sipariş isteği:', orderRequest);

    this.orderService.createOrder(orderRequest)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          // Sepeti temizle
          this.cartService.clearCart();

          // Başarı sayfasına yönlendir
          const queryParams: any = {
            orderNumber: response.order_number
          };

          // Misafir siparişi için guest email'i ekle
          if ((!this.currentUser || this.supabaseService.isGuestUser()) && formData.guestInfo.email) {
            queryParams.guestEmail = formData.guestInfo.email;
          }

          this.router.navigate(['/order-success'], {
            queryParams
          });
        },
        error: (error) => {
          console.error('Sipariş oluşturma hatası:', error);
          this.isSubmitting = false;

          // Hata mesajını göster (gerçek uygulamada toast/modal kullanılabilir)
          this.notificationService.error(error.message || 'Sipariş oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
        }
      });
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      } else {
        control?.markAsTouched();
      }
    });
  }

  // Debug için form hatalarını getir
  private getFormErrors(): any {
    const errors: any = {};

    Object.keys(this.checkoutForm.controls).forEach(key => {
      const control = this.checkoutForm.get(key);
      if (control?.errors) {
        errors[key] = control.errors;
      }

      if (control instanceof FormGroup) {
        const nestedErrors: any = {};
        Object.keys(control.controls).forEach(nestedKey => {
          const nestedControl = control.get(nestedKey);
          if (nestedControl?.errors) {
            nestedErrors[nestedKey] = nestedControl.errors;
          }
        });
        if (Object.keys(nestedErrors).length > 0) {
          errors[key] = nestedErrors;
        }
      }
    });

    return errors;
  }

  // Getter metodları - template'de kullanmak için
  get isGuest() {
    return !this.currentUser || this.supabaseService.isGuestUser();
  }

  get guestInfoGroup() {
    return this.checkoutForm.get('guestInfo') as FormGroup;
  }

  get newAddressGroup() {
    return this.checkoutForm.get('newAddress') as FormGroup;
  }

  get useNewAddress() {
    return this.checkoutForm.get('useNewAddress')?.value;
  }

  get selectedAddress() {
    const selectedId = this.checkoutForm.get('selectedAddressId')?.value;
    return this.userAddresses.find(addr => addr.id === selectedId);
  }

  get isSubmitDisabled(): boolean {
    const disabled = this.isSubmitting || this.isLoadingAddresses ||
      (!this.isGuest && this.userAddresses.length === 0 && !this.useNewAddress) ||
      this.checkoutForm.invalid;

    // Debug için log
    console.log('Submit butonu durumu:', {
      isSubmitting: this.isSubmitting,
      isLoadingAddresses: this.isLoadingAddresses,
      addressCondition: (!this.isGuest && this.userAddresses.length === 0 && !this.useNewAddress),
      formInvalid: this.checkoutForm.invalid,
      isGuest: this.isGuest,
      userAddressesLength: this.userAddresses.length,
      useNewAddress: this.useNewAddress,
      acceptTerms: this.checkoutForm.get('acceptTerms')?.value,
      acceptTermsValid: this.checkoutForm.get('acceptTerms')?.valid,
      paymentMethod: this.selectedPaymentMethod,
      formErrors: this.getFormErrors(),
      disabled: disabled
    });

    return disabled;
  }
}
