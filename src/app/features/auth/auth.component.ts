import { Component, OnInit, OnDestroy } from '@angular/core';
import { BACKEND_SERVICE, IBackendService } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, timer } from 'rxjs';

interface PasswordStrength {
  score: number;
  text: string;
  class: string;
}

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.scss']
})
export class AuthComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  
  email = '';
  password = '';
  name = '';
  surname = '';
  phone_number = '';
  isLogin = true;
  loading = false;
  loadingReset = false;
  error: string | null = null;
  successMessage: string | null = null;
  showPassword = false;
  rememberMe = false;
  showForgotPassword = false;
  resetEmail = '';
  showAllFieldsWarning = false;

  // Reset password related
  isResetMode = false;
  newPassword = '';
  confirmPassword = '';
  newPasswordErrors: string[] = [];
  confirmPasswordErrors: string[] = [];

  // Validation errors
  emailErrors: string[] = [];
  passwordErrors: string[] = [];
  nameErrors: string[] = [];
  surnameErrors: string[] = [];
  phoneErrors: string[] = [];

  constructor(
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    // URL parametrelerini kontrol et
    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const mode = params['mode'];
        if (mode === 'reset') {
          this.isResetMode = true;
          this.isLogin = false;
        }
      });

    // Hash değişikliklerini dinle (Supabase redirect'i için)
    this.route.fragment
      .pipe(takeUntil(this.destroy$))
      .subscribe(fragment => {
        if (fragment) {
          const params = new URLSearchParams(fragment);
          const accessToken = params.get('access_token');
          const type = params.get('type');
          
          if (type === 'recovery' && accessToken) {
            this.isResetMode = true;
            this.isLogin = false;
            // Supabase session'ı set et
          this.supabaseService.setSession(accessToken, params.get('refresh_token') || '');
        }
      }
    });
  }

  async onSubmit() {
    this.loading = true;
    this.error = null;
    this.successMessage = null;
    this.showAllFieldsWarning = false;

    // Validate all fields
    this.validateEmail();
    this.validatePassword();
    if (!this.isLogin) {
      this.validateName();
      this.validateSurname();
      this.validatePhone();
    }

    // Check if form is valid
    if (!this.isFormValid()) {
      this.loading = false;
      this.showAllFieldsWarning = true;
      return;
    }

    try {
      if (this.isLogin) {
        await this.supabaseService.signIn(this.email, this.password);
        if (this.rememberMe) {
          localStorage.setItem('rememberMe', 'true');
        }
        this.successMessage = 'Giriş başarılı! Yönlendiriliyorsunuz...';
        timer(1500)
          .pipe(takeUntil(this.destroy$))
          .subscribe(() => {
            this.router.navigate(['/products']);
          });
      } else {
        await this.supabaseService.signUp(this.email, this.password, this.name, this.surname, this.phone_number);
        this.successMessage = 'Hesabınız oluşturuldu! E-postanızı kontrol edin.';
        timer(2000)
          .pipe(takeUntil(this.destroy$))
          .subscribe(() => {
            this.isLogin = true;
            this.clearForm();
          });
      }
    } catch (err: any) {
      this.handleAuthError(err);
    }
    this.loading = false;
  }

  private handleAuthError(err: any) {
    let msg = err.message || 'Bir hata oluştu';
    
    // Supabase error translations
    const errorTranslations: Record<string, string> = {
      'Invalid login credentials': 'E-posta veya şifre hatalı.',
      'Email not confirmed': 'E-posta adresiniz onaylanmamış. Lütfen e-postanızı kontrol edin.',
      'User already registered': 'Bu e-posta ile zaten bir hesap var.',
      'Password should be at least 6 characters': 'Şifre en az 6 karakter olmalı.',
      'Invalid email': 'Geçersiz e-posta adresi.',
      'Signup disabled': 'Kayıt işlemi şu anda devre dışı.',
      'Email rate limit exceeded': 'Çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin.',
      'Password too weak': 'Şifre çok zayıf. Daha güçlü bir şifre seçin.'
    };

    for (const [key, value] of Object.entries(errorTranslations)) {
      if (msg.includes(key)) {
        msg = value;
        break;
      }
    }

    this.error = msg;
  }

  toggleMode() {
    this.isLogin = !this.isLogin;
    this.clearErrors();
    this.clearForm();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  // Validation methods
  validateEmail() {
    this.emailErrors = [];
    if (!this.email) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.email)) {
      this.emailErrors.push('Geçerli bir e-posta adresi girin');
    }
  }

  validatePassword() {
    this.passwordErrors = [];
    if (!this.password) return;

    if (this.password.length < 6) {
      this.passwordErrors.push('Şifre en az 6 karakter olmalı');
    }
    if (this.password.length > 72) {
      this.passwordErrors.push('Şifre en fazla 72 karakter olabilir');
    }
    if (!this.isLogin && this.password.length >= 6) {
      const strength = this.calculatePasswordStrength(this.password);
      if (strength.score < 2) {
        this.passwordErrors.push('Şifre çok zayıf. Büyük harf, küçük harf ve sayı kullanın');
      }
    }
  }

  validateName() {
    this.nameErrors = [];
    if (!this.name) return;

    if (this.name.length < 2) {
      this.nameErrors.push('Ad en az 2 karakter olmalı');
    }
    if (this.name.length > 50) {
      this.nameErrors.push('Ad en fazla 50 karakter olabilir');
    }
    if (!/^[a-zA-ZğüşıöçĞÜŞİÖÇ\s]+$/.test(this.name)) {
      this.nameErrors.push('Ad sadece harflerden oluşmalı');
    }
  }

  validateSurname() {
    this.surnameErrors = [];
    if (!this.surname) return;

    if (this.surname.length < 2) {
      this.surnameErrors.push('Soyad en az 2 karakter olmalı');
    }
    if (this.surname.length > 50) {
      this.surnameErrors.push('Soyad en fazla 50 karakter olabilir');
    }
    if (!/^[a-zA-ZğüşıöçĞÜŞİÖÇ\s]+$/.test(this.surname)) {
      this.surnameErrors.push('Soyad sadece harflerden oluşmalı');
    }
  }

  validatePhone() {
    this.phoneErrors = [];
    if (!this.phone_number) return;

    // Remove all non-digit characters
    const cleanPhone = this.phone_number.replace(/\D/g, '');
    
    if (cleanPhone.length !== 10) {
      this.phoneErrors.push('Telefon numarası 10 rakamdan oluşmalı');
    } else if (!cleanPhone.startsWith('5')) {
      this.phoneErrors.push('Telefon numarası 5 ile başlamalı');
    }
    
    // Format phone number as user types
    if (cleanPhone.length > 0) {
      let formatted = cleanPhone.substring(0, 3);
      if (cleanPhone.length > 3) {
        formatted += ' ' + cleanPhone.substring(3, 6);
      }
      if (cleanPhone.length > 6) {
        formatted += ' ' + cleanPhone.substring(6, 8);
      }
      if (cleanPhone.length > 8) {
        formatted += ' ' + cleanPhone.substring(8, 10);
      }
      this.phone_number = formatted;
    }
  }

  // Password strength calculation
  calculatePasswordStrength(password: string): PasswordStrength {
    let score = 0;
    
    // Length check
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    
    // Character variety
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    
    // Common patterns (reduce score)
    if (/123|abc|qwerty/i.test(password)) score--;
    if (/(.)\1{2,}/.test(password)) score--; // Repeated characters
    
    const strengthLevels = [
      { score: 0, text: 'Çok Zayıf', class: 'very-weak' },
      { score: 1, text: 'Zayıf', class: 'weak' },
      { score: 2, text: 'Orta', class: 'medium' },
      { score: 3, text: 'Güçlü', class: 'strong' },
      { score: 4, text: 'Çok Güçlü', class: 'very-strong' }
    ];
    
    const level = Math.min(Math.max(score, 0), 4);
    return strengthLevels[level];
  }

  getPasswordStrengthClass(): string {
    if (!this.password) return '';
    return this.calculatePasswordStrength(this.password).class;
  }

  getPasswordStrengthText(): string {
    if (!this.password) return '';
    return this.calculatePasswordStrength(this.password).text;
  }

  // Form validation
  isFormValid(): boolean {
    if (this.isLogin) {
      return !!(this.email && this.password && 
             this.emailErrors.length === 0 && 
             this.passwordErrors.length === 0);
    } else {
      return !!(this.email && this.password && this.name && this.surname && this.phone_number &&
             this.emailErrors.length === 0 && 
             this.passwordErrors.length === 0 &&
             this.nameErrors.length === 0 &&
             this.surnameErrors.length === 0 &&
             this.phoneErrors.length === 0);
    }
  }

  // Social login
  async signInWithGoogle() {
    try {
      this.loading = true;
      await this.supabaseService.signInWithGoogle();
      this.successMessage = 'Google ile giriş başarılı!';
      setTimeout(() => {
        this.router.navigate(['/products']);
      }, 1500);
    } catch (err: any) {
      this.handleAuthError(err);
    } finally {
      this.loading = false;
    }
  }

  async signInWithFacebook() {
    try {
      this.loading = true;
      await this.supabaseService.signInWithFacebook();
      this.successMessage = 'Facebook ile giriş başarılı!';
      setTimeout(() => {
        this.router.navigate(['/products']);
      }, 1500);
    } catch (err: any) {
      this.handleAuthError(err);
    } finally {
      this.loading = false;
    }
  }

  async signInWithApple() {
    try {
      this.loading = true;
      await this.supabaseService.signInWithApple();
      this.successMessage = 'Apple ile giriş başarılı!';
      setTimeout(() => {
        this.router.navigate(['/products']);
      }, 1500);
    } catch (err: any) {
      this.handleAuthError(err);
    } finally {
      this.loading = false;
    }
  }

  // Password reset
  resetError: string | null = null;
  resetSuccess: string | null = null;

  async sendPasswordReset() {
    this.resetError = null;
    this.resetSuccess = null;

    // Validate email
    if (!this.resetEmail) {
      this.resetError = 'Lütfen e-posta adresinizi girin';
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.resetEmail)) {
      this.resetError = 'Geçerli bir e-posta adresi girin';
      return;
    }

    this.loadingReset = true;
    this.resetError = null;

    try {
      await this.supabaseService.resetPassword(this.resetEmail);
      this.resetSuccess = 'Şifre sıfırlama bağlantısı e-postanıza gönderildi!';
      
      // Close modal after 2 seconds
      setTimeout(() => {
        this.showForgotPassword = false;
        this.resetEmail = '';
        this.resetSuccess = null;
      }, 2000);
      
    } catch (err: any) {
      console.error('Password reset error:', err);
      
      // Handle specific error messages
      if (err.message.includes('User not found')) {
        this.resetError = 'Bu e-posta adresi ile kayıtlı kullanıcı bulunamadı';
      } else if (err.message.includes('Too many requests')) {
        this.resetError = 'Çok fazla istek gönderildi. Lütfen daha sonra tekrar deneyin';
      } else {
        this.resetError = 'Şifre sıfırlama e-postası gönderilemedi. Lütfen tekrar deneyin';
      }
    } finally {
      this.loadingReset = false;
    }
  }

  // Password reset form submission
  async onResetPasswordSubmit() {
    this.loading = true;
    this.error = null;
    this.successMessage = null;

    // Validate passwords
    this.validateNewPassword();
    this.validateConfirmPassword();

    if (this.newPasswordErrors.length > 0 || this.confirmPasswordErrors.length > 0) {
      this.loading = false;
      return;
    }

    try {
      await this.supabaseService.updatePassword(this.newPassword);
      this.successMessage = 'Şifreniz başarıyla güncellendi! Giriş yapabilirsiniz.';
      
      // 2 saniye sonra giriş sayfasına yönlendir
      setTimeout(() => {
        this.isResetMode = false;
        this.isLogin = true;
        this.clearResetForm();
        this.router.navigate(['/auth']);
      }, 2000);
      
    } catch (err: any) {
      console.error('Password update error:', err);
      this.error = 'Şifre güncellenirken bir hata oluştu. Lütfen tekrar deneyin.';
    } finally {
      this.loading = false;
    }
  }

  // New password input validation
  onNewPasswordInput(event: any) {
    this.newPassword = event.target.value;
    this.validateNewPassword();
  }

  // Confirm password input validation
  onConfirmPasswordInput(event: any) {
    this.confirmPassword = event.target.value;
    this.validateConfirmPassword();
  }

  // Validate new password
  validateNewPassword() {
    this.newPasswordErrors = [];
    if (this.newPassword) {
      if (this.newPassword.length < 6) {
        this.newPasswordErrors.push('Şifre en az 6 karakter olmalı');
      }
      if (!/(?=.*[a-z])/.test(this.newPassword)) {
        this.newPasswordErrors.push('En az bir küçük harf içermeli');
      }
      if (!/(?=.*[A-Z])/.test(this.newPassword)) {
        this.newPasswordErrors.push('En az bir büyük harf içermeli');
      }
      if (!/(?=.*\d)/.test(this.newPassword)) {
        this.newPasswordErrors.push('En az bir rakam içermeli');
      }
    }
  }

  // Validate confirm password
  validateConfirmPassword() {
    this.confirmPasswordErrors = [];
    if (this.confirmPassword) {
      if (this.confirmPassword !== this.newPassword) {
        this.confirmPasswordErrors.push('Şifreler eşleşmiyor');
      }
    }
  }

  // Get new password strength
  getNewPasswordStrengthClass(): string {
    const strength = this.calculatePasswordStrength(this.newPassword);
    return strength.class;
  }

  getNewPasswordStrengthText(): string {
    const strength = this.calculatePasswordStrength(this.newPassword);
    return strength.text;
  }

  // Utility methods
  private clearForm() {
    this.email = '';
    this.password = '';
    this.name = '';
    this.surname = '';
    this.phone_number = '';
    this.rememberMe = false;
  }

  private clearErrors() {
    this.error = null;
    this.successMessage = null;
    this.emailErrors = [];
    this.passwordErrors = [];
    this.nameErrors = [];
    this.surnameErrors = [];
    this.phoneErrors = [];
  }

  // Clear reset form
  clearResetForm() {
    this.newPassword = '';
    this.confirmPassword = '';
    this.newPasswordErrors = [];
    this.confirmPasswordErrors = [];
    this.resetEmail = '';
    this.resetError = null;
    this.resetSuccess = null;
    this.loadingReset = false;
  }

  // Close forgot password modal
  closeForgotPasswordModal() {
    this.showForgotPassword = false;
    this.clearResetForm();
  }

  // Open forgot password modal
  openForgotPassword() {
    this.clearResetForm();
    this.showForgotPassword = true;
  }

  // Auto-format phone number as user types
  formatPhoneNumber(event: any) {
    let value = event.target.value.replace(/\D/g, '');
    
    if (value.length > 0) {
      if (value.length <= 3) {
        value = value;
      } else if (value.length <= 6) {
        value = value.substring(0, 3) + ' ' + value.substring(3);
      } else if (value.length <= 8) {
        value = value.substring(0, 3) + ' ' + value.substring(3, 6) + ' ' + value.substring(6);
      } else {
        value = value.substring(0, 3) + ' ' + value.substring(3, 6) + ' ' + value.substring(6, 8) + ' ' + value.substring(8, 10);
      }
    }
    
    this.phone_number = value;
    this.validatePhone();
  }

  // Real-time email validation
  onEmailInput(event: any) {
    this.email = event.target.value;
    if (this.email) {
      this.validateEmail();
    } else {
      this.emailErrors = [];
    }
  }

  // Real-time password validation
  onPasswordInput(event: any) {
    this.password = event.target.value;
    if (this.password) {
      this.validatePassword();
    } else {
      this.passwordErrors = [];
    }
  }

  // Check if email exists (for better UX)
  async checkEmailExists(email: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabaseService.query<any>('profiles', (q) =>
        q.select('email').eq('email', email).single()
      );
      if (error) return false;
      return !!data;
    } catch {
      return false;
    }
  }

  navigateToHome() {
    this.router.navigate(['/']);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
