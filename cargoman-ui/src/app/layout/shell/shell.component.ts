import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <div class="shell" [class.sidebar-collapsed]="collapsed()">
      <app-sidebar [collapsed]="collapsed()" (toggleCollapse)="collapsed.set(!collapsed())" />
      <div class="shell-main">
        <app-topbar (toggleSidebar)="collapsed.set(!collapsed())" />
        <main class="shell-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .shell {
      display: flex; min-height: 100vh;
      background: var(--bg-primary);
    }
    .shell-main {
      flex: 1; display: flex; flex-direction: column;
      min-width: 0; margin-left: 260px;
      transition: margin-left 0.3s cubic-bezier(0.4,0,0.2,1);
    }
    .shell.sidebar-collapsed .shell-main { margin-left: 72px; }
    .shell-content { flex: 1; overflow-y: auto; }

    @media (max-width: 768px) {
      .shell-main { margin-left: 0 !important; }
    }
  `]
})
export class ShellComponent {
  auth = inject(AuthService);
  collapsed = signal(false);
}
