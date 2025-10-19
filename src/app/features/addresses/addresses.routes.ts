import { Routes } from '@angular/router';

export const addressesRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./addresses.component').then(m => m.AddressesComponent)
  }
];
