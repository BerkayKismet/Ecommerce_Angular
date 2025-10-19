import { Component, Input, Output, EventEmitter, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-quantity-selector',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => QuantitySelectorComponent),
      multi: true
    }
  ],
  templateUrl: './quantity-selector.component.html',
  styleUrl: './quantity-selector.component.scss'
})
export class QuantitySelectorComponent implements ControlValueAccessor {
  @Input() min = 1;
  @Input() max = 99;
  @Input() disabled = false;
  @Output() quantityChange = new EventEmitter<number>();

  quantity = 1;

  private onChange = (_: number) => {
    // ControlValueAccessor implementation
  };
  private onTouched = () => {
    // ControlValueAccessor implementation
  };

  writeValue(value: number): void {
    if (value) {
      this.quantity = value;
    }
  }

  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  increase(): void {
    if (this.quantity < this.max) {
      this.quantity++;
      this.emitChange();
    }
  }

  decrease(): void {
    if (this.quantity > this.min) {
      this.quantity--;
      this.emitChange();
    }
  }

  onQuantityChange(value: number): void {
    const newValue = Math.max(this.min, Math.min(this.max, value));
    this.quantity = newValue;
    this.emitChange();
  }

  onBlur(): void {
    this.onTouched();
    this.validateQuantity();
  }

  onEnterKey(event: any): void {
    event.preventDefault();
    (event.target as HTMLInputElement).blur();
  }

  private validateQuantity(): void {
    if (this.quantity < this.min) {
      this.quantity = this.min;
      this.emitChange();
    } else if (this.quantity > this.max) {
      this.quantity = this.max;
      this.emitChange();
    }
  }

  private emitChange(): void {
    this.onChange(this.quantity);
    this.quantityChange.emit(this.quantity);
  }

  updateQuantity(newQuantity: number): void {
    if (newQuantity >= this.min && newQuantity <= this.max && !this.disabled) {
      this.quantity = newQuantity;
      this.quantityChange.emit(this.quantity);
      this.onChange(this.quantity);
      this.onTouched();
    }
  }
}
