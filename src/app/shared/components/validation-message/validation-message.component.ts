import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-validation-message',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (shouldShowError) {
      <div class="validation-message" role="alert">
        <svg class="validation-message__icon" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
        </svg>
        <span>{{ errorMessage }}</span>
      </div>
    }
  `,
  styleUrls: ['./validation-message.component.scss']
})
export class ValidationMessageComponent {
  @Input() control!: AbstractControl;
  @Input() fieldName = '';

  get shouldShowError(): boolean {
    return !!(this.control && this.control.invalid && (this.control.dirty || this.control.touched));
  }

  get errorMessage(): string {
    if (!this.control || !this.control.errors) {
      return '';
    }

    const errors = this.control.errors;
    const fieldDisplayName = this.fieldName || 'Bu alan';

    // Custom error messages
    if (errors['required']) {
      return `${fieldDisplayName} zorunludur.`;
    }

    if (errors['email']) {
      return 'Geçerli bir e-posta adresi giriniz.';
    }

    if (errors['minlength']) {
      const requiredLength = errors['minlength'].requiredLength;
      return `${fieldDisplayName} en az ${requiredLength} karakter olmalıdır.`;
    }

    if (errors['maxlength']) {
      const requiredLength = errors['maxlength'].requiredLength;
      return `${fieldDisplayName} en fazla ${requiredLength} karakter olmalıdır.`;
    }

    if (errors['min']) {
      const min = errors['min'].min;
      return `${fieldDisplayName} en az ${min} olmalıdır.`;
    }

    if (errors['max']) {
      const max = errors['max'].max;
      return `${fieldDisplayName} en fazla ${max} olmalıdır.`;
    }

    if (errors['pattern']) {
      return `${fieldDisplayName} geçerli formatta olmalıdır.`;
    }

    if (errors['passwordMismatch']) {
      return 'Şifreler eşleşmiyor.';
    }

    if (errors['phoneNumber']) {
      return 'Geçerli bir telefon numarası giriniz.';
    }

    if (errors['strongPassword']) {
      return 'Şifre en az 8 karakter, bir büyük harf, bir küçük harf ve bir rakam içermelidir.';
    }

    // Generic error message for unknown errors
    return 'Bu alanda bir hata var.';
  }
}
