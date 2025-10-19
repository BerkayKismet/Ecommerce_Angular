import { Routes } from '@angular/router';

export const orderSuccessRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./order-success.component').then(m => m.OrderSuccessComponent)
  }
];
