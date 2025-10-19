import { Component, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Base component that provides common functionality for all components
 */
@Component({
  template: ''
})
export abstract class BaseComponent implements OnDestroy {
  protected readonly destroy$ = new Subject<void>();

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Track by function for ngFor to improve performance
   */
  trackByFn(index: number, _: any): number {
    return index;
  }
}
