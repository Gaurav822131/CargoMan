import { Component, Output, EventEmitter, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="topbar">
      <button class="menu-btn" (click)="toggleSidebar.emit()">☰</button>

      <div class="topbar-center">
        <div class="search-bar">
          <span class="search-icon">🔍</span>
          <input type="text" placeholder="Search shipments, customers..." class="search-input" />
          <kbd class="search-kbd">⌘K</kbd>
        </div>
      </div>

      <div class="topbar-right">
        <a routerLink="/track" class="track-btn btn btn-secondary btn-sm">
          📍 Track Shipment
        </a>
        <div class="topbar-user">
          <div class="user-avatar-sm">{{ initials }}</div>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      height: 64px; display: flex; align-items: center; gap: 16px;
      padding: 0 24px;
      background: rgba(13,13,26,0.8);
      border-bottom: 1px solid var(--border);
      backdrop-filter: blur(20px);
      position: sticky; top: 0; z-index: 50;
    }
    .menu-btn {
      background: none; border: none; color: var(--text-secondary);
      font-size: 20px; cursor: pointer; padding: 4px;
      transition: var(--transition-fast);
      &:hover { color: var(--text-primary); }
    }
    .topbar-center { flex: 1; max-width: 480px; }
    .search-bar {
      display: flex; align-items: center; gap: 10px;
      background: var(--bg-card); border: 1px solid var(--border);
      border-radius: var(--radius-md); padding: 8px 14px;
      transition: var(--transition);
      &:focus-within { border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    }
    .search-icon { font-size: 14px; color: var(--text-muted); }
    .search-input {
      flex: 1; background: none; border: none; outline: none;
      color: var(--text-primary); font-size: 14px;
      &::placeholder { color: var(--text-muted); }
    }
    .search-kbd {
      background: var(--bg-secondary); border: 1px solid var(--border);
      border-radius: 4px; padding: 2px 6px; font-size: 11px; color: var(--text-muted);
    }
    .topbar-right { display: flex; align-items: center; gap: 12px; margin-left: auto; }
    .user-avatar-sm {
      width: 36px; height: 36px; border-radius: 50%;
      background: linear-gradient(135deg, var(--accent-blue), var(--accent-violet));
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700; color: #fff; cursor: pointer;
    }
    @media (max-width: 640px) {
      .topbar-center { display: none; }
      .track-btn { display: none; }
    }
  `]
})
export class TopbarComponent {
  @Output() toggleSidebar = new EventEmitter<void>();
  auth = inject(AuthService);

  get initials(): string {
    const name = this.auth.currentUser()?.fullName ?? '';
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  }
}
