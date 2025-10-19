import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection, ErrorHandler } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { GlobalErrorHandler } from './shared/services/error-handler.service';
import { BACKEND_SERVICE } from './core/tokens/backend.token';
import { SupabaseService } from './core/services/supabase.service';
import { HttpBackendService } from './core/services/http-backend.service';
import { environment } from '../environments/environment';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpErrorInterceptor } from './shared/interceptors/http-error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes), 
    provideClientHydration(withEventReplay()),
  provideHttpClient(withInterceptorsFromDi()),
  { provide: ErrorHandler, useClass: GlobalErrorHandler },
  { provide: HTTP_INTERCEPTORS, useClass: HttpErrorInterceptor, multi: true },
  // Backend abstraction mapping with environment-based switch
  { 
    provide: BACKEND_SERVICE, 
    useFactory: (supabase: SupabaseService, http: HttpBackendService) => {
      return environment.backend === 'http' ? http : supabase;
    },
    deps: [SupabaseService, HttpBackendService]
  }
  ]
};
