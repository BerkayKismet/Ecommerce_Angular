import { Routes } from '@angular/router';

export const orderTrackingRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./order-tracking.component').then(m => m.OrderTrackingComponent)
  }
];
