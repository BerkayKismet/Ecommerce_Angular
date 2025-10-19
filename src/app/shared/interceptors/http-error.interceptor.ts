import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { LoadingService } from '../services/loading.service';
import { GlobalErrorHandler } from '../services/error-handler.service';
import { LoggerService } from '../services/logger.service';

@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  constructor(
    private loadingService: LoadingService,
    private errorHandler: GlobalErrorHandler,
    private logger: LoggerService
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Start loading for HTTP requests
    const loadingKey = `http_${req.method}_${req.url}`;
    this.loadingService.setLoading(loadingKey, true, { 
      message: 'İşlem gerçekleştiriliyor...',
      timeout: 30000 // 30 seconds timeout
    });

  return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        // Handle HTTP errors
    this.logger.error('HTTP error:', req.method, req.url, error);
        this.errorHandler.handleAsyncError(error, `HTTP ${req.method} ${req.url}`);
        return throwError(() => error);
      }),
      finalize(() => {
        // Always stop loading
        this.loadingService.setLoading(loadingKey, false);
      })
    );
  }
}
