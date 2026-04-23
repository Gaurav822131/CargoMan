import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/landing', pathMatch: 'full' },

  {
    path: 'landing',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent)
  },

  {
    path: 'auth',
    canActivate: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes)
  },

  {
    path: 'track',
    loadComponent: () => import('./features/tracking/public-track/public-track.component').then(m => m.PublicTrackComponent)
  },

  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell.component').then(m => m.ShellComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'shipments', loadComponent: () => import('./features/shipments/shipment-list/shipment-list.component').then(m => m.ShipmentListComponent) },
      { path: 'shipments/new', loadComponent: () => import('./features/shipments/shipment-form/shipment-form.component').then(m => m.ShipmentFormComponent) },
      { path: 'shipments/:id', loadComponent: () => import('./features/shipments/shipment-detail/shipment-detail.component').then(m => m.ShipmentDetailComponent) },
      { path: 'customers', loadComponent: () => import('./features/customers/customer-list/customer-list.component').then(m => m.CustomerListComponent) },
      { path: 'fleet', loadComponent: () => import('./features/fleet/fleet-list/fleet-list.component').then(m => m.FleetListComponent) },
      { path: 'warehouse', loadComponent: () => import('./features/warehouse/warehouse.component').then(m => m.WarehouseComponent) },
      { path: 'billing', loadComponent: () => import('./features/billing/billing-list/billing-list.component').then(m => m.BillingListComponent) },
      { path: 'analytics', loadComponent: () => import('./features/analytics/analytics.component').then(m => m.AnalyticsComponent) },
      { path: 'users', loadComponent: () => import('./features/users/user-list/user-list.component').then(m => m.UserListComponent) },
      { path: 'profile', loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent) },
    ]
  },

  { path: '**', redirectTo: '/landing' }
];
