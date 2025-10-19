import { Injectable, ErrorHandler } from '@angular/core';
import { NotificationService } from './notification.service';
import { APP_CONSTANTS } from '../constants/app.constants';
import { environment } from '../../../environments/environment';
import { LoggerService } from './logger.service';

export interface ErrorLog {
  timestamp: Date;
  message: string;
  stack?: string;
  url: string;
  userAgent: string;
  userId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private notificationService: NotificationService, private logger: LoggerService) {}

  handleError(error: any): void {
  this.logger.error('Global error:', error);
    
    // Create error log
    const errorLog = this.createErrorLog(error);
    
    // Log to external service in production
    if (this.isProduction()) {
      this.logToExternalService(errorLog);
    }

    // Show user-friendly message
    const userMessage = this.getUserFriendlyMessage(error);
    this.notificationService.error(userMessage);
  }

  private createErrorLog(error: any): ErrorLog {
    return {
      timestamp: new Date(),
      message: error?.message || 'Unknown error',
      stack: error?.stack,
      url: window.location.href,
      userAgent: navigator.userAgent,
      userId: this.getCurrentUserId()
    };
  }

  private getCurrentUserId(): string | undefined {
    // Implementation to get current user ID
    // Could be from localStorage, sessionStorage, or a service
    return localStorage.getItem('userId') || undefined;
  }

  private getUserFriendlyMessage(error: any): string {
    // Network errors
    if (error?.message?.includes('Network') || error?.message?.includes('fetch')) {
      return APP_CONSTANTS.ERROR_MESSAGES.NETWORK;
    }
    
    // HTTP status codes
    if (error?.status === 401 || error?.message?.includes('Unauthorized')) {
      return APP_CONSTANTS.ERROR_MESSAGES.UNAUTHORIZED;
    }
    
    if (error?.status === 404 || error?.message?.includes('Not Found')) {
      return APP_CONSTANTS.ERROR_MESSAGES.NOT_FOUND;
    }

    if (error?.status === 403 || error?.message?.includes('Forbidden')) {
      return 'Bu işlemi gerçekleştirmeye yetkiniz bulunmamaktadır.';
    }

    if (error?.status >= 500) {
      return 'Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.';
    }

    // Validation errors
    if (error?.message?.includes('validation') || error?.message?.includes('required')) {
      return APP_CONSTANTS.ERROR_MESSAGES.VALIDATION;
    }
    
    // Default message
    return APP_CONSTANTS.ERROR_MESSAGES.GENERIC;
  }

  private isProduction(): boolean {
  return environment.production;
  }

  private logToExternalService(errorLog: ErrorLog): void {
    // Implementation for external logging service
    // e.g., Sentry, LogRocket, etc.
    try {
      // Example: Send to logging endpoint
      fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(errorLog)
      }).catch(err => {
        console.error('Failed to log error to external service:', err);
      });
    } catch (logError) {
      console.error('Error in logging service:', logError);
    }
  }

  /**
   * Manual error reporting for specific use cases
   */
  reportError(error: any, context?: string): void {
    const enhancedError = {
      ...error,
      context,
      timestamp: new Date().toISOString()
    };
    
    this.handleError(enhancedError);
  }

  /**
   * Handle async errors that might not be caught by global error handler
   */
  handleAsyncError(error: any, operation?: string): void {
    const asyncError = {
      ...error,
      operation,
      type: 'async'
    };
    
    this.handleError(asyncError);
  }
}
