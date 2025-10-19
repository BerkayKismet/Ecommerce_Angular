import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export type LoadingState = Record<string, boolean>;

export interface LoadingConfig {
  message?: string;
  timeout?: number;
}

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private readonly loadingSubject = new BehaviorSubject<LoadingState>({});
  private readonly messagesSubject = new BehaviorSubject<Record<string, string>>({});
  private readonly timeouts = new Map<string, NodeJS.Timeout>();

  public readonly loading$: Observable<LoadingState> = this.loadingSubject.asObservable();
  public readonly messages$ = this.messagesSubject.asObservable();

  setLoading(key: string, loading: boolean, config?: LoadingConfig): void {
    // Clear any existing timeout
    this.clearTimeout(key);

    const currentState = this.loadingSubject.value;
    const newState = { ...currentState, [key]: loading };
    
    // Remove false values to keep state clean
    if (!loading) {
      delete newState[key];
      // Also remove message
      const currentMessages = this.messagesSubject.value;
      const newMessages = { ...currentMessages };
      delete newMessages[key];
      this.messagesSubject.next(newMessages);
    } else {
      // Set message if provided
      if (config?.message) {
        const currentMessages = this.messagesSubject.value;
        this.messagesSubject.next({ ...currentMessages, [key]: config.message });
      }

      // Set timeout if provided
      if (config?.timeout && config.timeout > 0) {
        const timeoutId = setTimeout(() => {
          this.setLoading(key, false);
          console.warn(`Loading timeout for key: ${key}`);
        }, config.timeout);
        this.timeouts.set(key, timeoutId);
      }
    }
    
    this.loadingSubject.next(newState);
  }

  isLoading(key?: string): boolean {
    const currentState = this.loadingSubject.value;
    
    if (key) {
      return currentState[key] || false;
    }
    
    // Return true if any loading is active
    return Object.values(currentState).some(loading => loading);
  }

  /**
   * Get loading state as Observable
   */
  isLoading$(key?: string): Observable<boolean> {
    if (key) {
      return this.loading$.pipe(map(state => !!state[key]));
    }
    return this.loading$.pipe(map(state => Object.values(state).some(loading => loading)));
  }

  /**
   * Get loading message for a specific key
   */
  getMessage(key: string): Observable<string | undefined> {
    return this.messages$.pipe(map(messages => messages[key]));
  }

  clearAll(): void {
    // Clear all timeouts
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts.clear();
    
    this.loadingSubject.next({});
    this.messagesSubject.next({});
  }

  /**
   * Utility method to wrap async operations with loading
   */
  async withLoading<T>(
    key: string,
    operation: () => Promise<T>,
    config?: LoadingConfig
  ): Promise<T> {
    try {
      this.setLoading(key, true, config);
      const result = await operation();
      return result;
    } finally {
      this.setLoading(key, false);
    }
  }

  private clearTimeout(key: string): void {
    const timeoutId = this.timeouts.get(key);
    if (timeoutId) {
      clearTimeout(timeoutId);
      this.timeouts.delete(key);
    }
  }

  // Convenient methods for common loading states
  setGlobalLoading(loading: boolean, config?: LoadingConfig): void {
    this.setLoading('global', loading, config);
  }

  setPageLoading(loading: boolean, config?: LoadingConfig): void {
    this.setLoading('page', loading, config);
  }

  setFormLoading(loading: boolean, config?: LoadingConfig): void {
    this.setLoading('form', loading, config);
  }

  isGlobalLoading(): boolean {
    return this.isLoading('global');
  }

  isPageLoading(): boolean {
    return this.isLoading('page');
  }

  isFormLoading(): boolean {
    return this.isLoading('form');
  }
}
