/**
 * Validation utility functions
 */

import { isValidEmail, isValidPhoneNumber } from './common.utils';

/**
 * Validates required field
 */
export function isRequired(value: any): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/**
 * Validates minimum length
 */
export function hasMinLength(value: string, minLength: number): boolean {
  return !!(value && value.trim().length >= minLength);
}

/**
 * Validates maximum length
 */
export function hasMaxLength(value: string, maxLength: number): boolean {
  return !value || value.trim().length <= maxLength;
}

/**
 * Validates password strength
 */
export function isStrongPassword(password: string): boolean {
  if (!password || password.length < 6) return false;
  
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  
  return hasUpperCase && hasLowerCase && hasNumbers;
}

/**
 * Validates Turkish phone number format (using common utils)
 */
export const isValidTurkishPhone = isValidPhoneNumber;

/**
 * Validates email format (using common utils)
 */
export const isValidEmailAddress = isValidEmail;

/**
 * Validates number range
 */
export function isInRange(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/**
 * Validates positive number
 */
export function isPositive(value: number): boolean {
  return value > 0;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Form validation class
 */
export class FormValidator {
  private errors: string[] = [];

  required(value: any, fieldName: string): this {
    if (!isRequired(value)) {
      this.errors.push(`${fieldName} alanı gereklidir`);
    }
    return this;
  }

  email(value: string, fieldName = 'E-posta'): this {
    if (value && !isValidEmailAddress(value)) {
      this.errors.push(`${fieldName} geçerli bir e-posta adresi olmalıdır`);
    }
    return this;
  }

  phone(value: string, fieldName = 'Telefon'): this {
    if (value && !isValidTurkishPhone(value)) {
      this.errors.push(`${fieldName} geçerli bir telefon numarası olmalıdır`);
    }
    return this;
  }

  minLength(value: string, minLength: number, fieldName: string): this {
    if (value && !hasMinLength(value, minLength)) {
      this.errors.push(`${fieldName} en az ${minLength} karakter olmalıdır`);
    }
    return this;
  }

  maxLength(value: string, maxLength: number, fieldName: string): this {
    if (value && !hasMaxLength(value, maxLength)) {
      this.errors.push(`${fieldName} en fazla ${maxLength} karakter olmalıdır`);
    }
    return this;
  }

  strongPassword(value: string, fieldName = 'Şifre'): this {
    if (value && !isStrongPassword(value)) {
      this.errors.push(`${fieldName} en az 6 karakter olmalı ve büyük harf, küçük harf, rakam içermelidir`);
    }
    return this;
  }

  range(value: number, min: number, max: number, fieldName: string): this {
    if (value !== undefined && value !== null && !isInRange(value, min, max)) {
      this.errors.push(`${fieldName} ${min} ile ${max} arasında olmalıdır`);
    }
    return this;
  }

  positive(value: number, fieldName: string): this {
    if (value !== undefined && value !== null && !isPositive(value)) {
      this.errors.push(`${fieldName} pozitif bir sayı olmalıdır`);
    }
    return this;
  }

  validate(): ValidationResult {
    const result = {
      isValid: this.errors.length === 0,
      errors: [...this.errors]
    };
    this.errors = []; // Reset errors for next validation
    return result;
  }
}
