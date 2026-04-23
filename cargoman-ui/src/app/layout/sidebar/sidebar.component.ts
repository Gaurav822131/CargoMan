import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles?: string[];
  badge?: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed">
      <!-- Logo -->
      <div class="sidebar-logo">
        <div class="logo-icon">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M4 8L14 3L24 8V20L14 25L4 20V8Z" stroke="url(#grad)" stroke-width="1.5" fill="none"/>
            <path d="M14 3V25M4 8L24 8M4 20L24 20" stroke="url(#grad)" stroke-width="1" opacity="0.4"/>
            <defs>
              <linearGradient id="grad" x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
                <stop stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
        @if (!collapsed) {
          <div class="logo-text">
            <span class="logo-name">CargoMan</span>
            <span class="logo-sub">Intelligence</span>
          </div>
        }
      </div>

      <!-- User pill -->
      @if (!collapsed) {
        <div class="user-pill">
          <div class="user-avatar">{{ initials }}</div>
          <div class="user-info">
            <span class="user-name">{{ auth.currentUser()?.fullName }}</span>
            <span class="user-role badge badge-blue">{{ auth.userRole }}</span>
          </div>
        </div>
      }

      <!-- Nav -->
      <nav class="sidebar-nav">
        @for (item of visibleItems; track item.route) {
          <a [routerLink]="item.route" routerLinkActive="active"
             class="nav-item" [title]="collapsed ? item.label : ''">
            <span class="nav-icon">{{ item.icon }}</span>
            @if (!collapsed) {
              <span class="nav-label">{{ item.label }}</span>
              @if (item.badge) { <span class="nav-badge">{{ item.badge }}</span> }
            }
          </a>
        }
      </nav>

      <!-- Bottom -->
      <div class="sidebar-bottom">
        <a routerLink="/profile" routerLinkActive="active" class="nav-item" [title]="collapsed ? 'Profile' : ''">
          <span class="nav-icon">👤</span>
          @if (!collapsed) { <span class="nav-label">Profile</span> }
        </a>
        <button class="nav-item logout-btn" (click)="auth.logout()" [title]="collapsed ? 'Logout' : ''">
          <span class="nav-icon">⏻</span>
          @if (!collapsed) { <span class="nav-label">Logout</span> }
        </button>
      </div>

      <!-- Collapse toggle -->
      <button class="collapse-btn" (click)="toggleCollapse.emit()">
        {{ collapsed ? '›' : '‹' }}
      </button>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: 260px; height: 100vh; position: fixed; left: 0; top: 0;
      background: var(--bg-secondary);
      border-right: 1px solid var(--border);
      display: flex; flex-direction: column;
      transition: width 0.3s cubic-bezier(0.4,0,0.2,1);
      z-index: 100; overflow: hidden;
    }
    .sidebar.collapsed { width: 72px; }

    .sidebar-logo {
      display: flex; align-items: center; gap: 12px;
      padding: 20px 16px; border-bottom: 1px solid var(--border);
      min-height: 72px;
    }
    .logo-icon {
      width: 40px; height: 40px; border-radius: 10px;
      background: linear-gradient(135deg, rgba(99,102,241,0.2), rgba(6,182,212,0.2));
      border: 1px solid rgba(99,102,241,0.3);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .logo-name { display: block; font-family: 'Poppins',sans-serif; font-weight: 800; font-size: 16px; color: var(--text-primary); }
    .logo-sub  { display: block; font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.1em; }

    .user-pill {
      display: flex; align-items: center; gap: 10px;
      margin: 12px; padding: 12px;
      background: var(--bg-card); border-radius: var(--radius-md);
      border: 1px solid var(--border);
    }
    .user-avatar {
      width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
      background: linear-gradient(135deg, var(--accent-blue), var(--accent-violet));
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700; color: #fff;
    }
    .user-name { display: block; font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .user-role { margin-top: 2px; }

    .sidebar-nav {
      flex: 1; padding: 8px; overflow-y: auto; overflow-x: hidden;
    }

    .nav-item {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 12px; border-radius: var(--radius-md);
      color: var(--text-secondary); font-size: 14px; font-weight: 500;
      cursor: pointer; transition: var(--transition); text-decoration: none;
      border: none; background: none; width: 100%; text-align: left;
      white-space: nowrap; margin-bottom: 2px;

      &:hover { background: var(--bg-card); color: var(--text-primary); }
      &.active {
        background: linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.08));
        color: var(--accent-blue);
        border: 1px solid rgba(99,102,241,0.2);
      }
    }
    .nav-icon { font-size: 18px; flex-shrink: 0; width: 24px; text-align: center; }
    .nav-label { flex: 1; }
    .nav-badge {
      background: var(--accent-blue); color: #fff;
      font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 10px;
    }

    .sidebar-bottom {
      padding: 8px; border-top: 1px solid var(--border);
    }
    .logout-btn { color: var(--accent-red) !important; }

    .collapse-btn {
      position: absolute; right: -12px; top: 50%;
      transform: translateY(-50%);
      width: 24px; height: 24px; border-radius: 50%;
      background: var(--bg-secondary); border: 1px solid var(--border);
      color: var(--text-secondary); cursor: pointer; font-size: 14px;
      display: flex; align-items: center; justify-content: center;
      transition: var(--transition); z-index: 10;
      &:hover { background: var(--accent-blue); color: #fff; border-color: var(--accent-blue); }
    }

    @media (max-width: 768px) {
      .sidebar { transform: translateX(-100%); }
      .sidebar.mobile-open { transform: translateX(0); }
    }
  `]
})
export class SidebarComponent {
  @Input() collapsed = false;
  @Output() toggleCollapse = new EventEmitter<void>();
  auth = inject(AuthService);

  get initials(): string {
    const name = this.auth.currentUser()?.fullName ?? '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  navItems: NavItem[] = [
    { label: 'Dashboard',  icon: '⬡', route: '/dashboard' },
    { label: 'Shipments',  icon: '📦', route: '/shipments' },
    { label: 'Customers',  icon: '🏢', route: '/customers', roles: ['SuperAdmin','OperationsManager','Dispatcher','WarehouseManager','FinanceOfficer','SupportAgent'] },
    { label: 'Fleet',      icon: '🚛', route: '/fleet',     roles: ['SuperAdmin','OperationsManager','Dispatcher','WarehouseManager'] },
    { label: 'Warehouse',  icon: '🏭', route: '/warehouse', roles: ['SuperAdmin','OperationsManager','WarehouseManager','Dispatcher'] },
    { label: 'Billing',    icon: '💳', route: '/billing',   roles: ['SuperAdmin','FinanceOfficer','OperationsManager','Customer'] },
    { label: 'Analytics',  icon: '📊', route: '/analytics', roles: ['SuperAdmin','OperationsManager','FinanceOfficer'] },
    { label: 'Users',      icon: '👥', route: '/users',     roles: ['SuperAdmin','OperationsManager'] },
  ];

  get visibleItems(): NavItem[] {
    const role = this.auth.userRole;
    return this.navItems.filter(item => !item.roles || item.roles.includes(role));
  }
}
