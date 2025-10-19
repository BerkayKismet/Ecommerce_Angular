import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/home/home.routes').then(m => m.homeRoutes)
  },
  {
    path: 'products',
    loadChildren: () => import('./features/product/product.routes').then(m => m.productRoutes)
  },
  // Backward-compatible redirect from legacy singular path
  { path: 'product/:id', redirectTo: 'products/:id', pathMatch: 'full' },
  {
    path: 'cart',
    loadChildren: () => import('./features/cart/cart.routes').then(m => m.cartRoutes)
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes)
  },
  {
    path: 'profile',
    loadChildren: () => import('./features/profile/profile.routes').then(m => m.profileRoutes)
  },
  {
    path: 'addresses',
    loadChildren: () => import('./features/addresses/addresses.routes').then(m => m.addressesRoutes)
  },
  {
    path: 'campaign',
    loadChildren: () => import('./features/campaign/campaign.routes').then(m => m.campaignRoutes)
  },
  {
    path: 'checkout',
    loadChildren: () => import('./features/checkout/checkout.routes').then(m => m.checkoutRoutes)
  },
  {
    path: 'order-success',
    loadChildren: () => import('./features/order-success/order-success.routes').then(m => m.orderSuccessRoutes)
  },
  {
    path: 'orders',
    loadChildren: () => import('./features/orders/orders.routes').then(m => m.ordersRoutes)
  },
  {
    path: 'order-detail',
    loadChildren: () => import('./features/order-detail/order-detail.routes').then(m => m.orderDetailRoutes)
  },
  {
    path: 'order-tracking',
    loadChildren: () => import('./features/order-tracking/order-tracking.routes').then(m => m.orderTrackingRoutes)
  },
  // 404 handler - should be last
  { path: '**', redirectTo: '/' }
];