import { Routes } from '@angular/router';

export const orderDetailRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./order-detail.component').then(m => m.OrderDetailComponent)
  }
];
