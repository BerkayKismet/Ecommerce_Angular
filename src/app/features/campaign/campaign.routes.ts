import { Routes } from '@angular/router';

export const campaignRoutes: Routes = [
  {
    path: ':slug',
    loadComponent: () => import('./campaign-products.component').then(m => m.CampaignProductsComponent)
  }
];
