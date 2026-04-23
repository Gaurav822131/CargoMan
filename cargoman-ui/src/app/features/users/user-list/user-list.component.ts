import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, UserDto } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ApiResponse } from '../../../core/models/api.models';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(16px)' }),
        animate('350ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="page" [@fadeUp]>
      <div class="page-header">
        <div>
          <h1 class="page-title">User Management</h1>
          <p class="page-sub">{{ users().length }} registered users</p>
        </div>
        <div class="header-actions">
          <span class="role-badge">{{ auth.currentUser()?.role }}</span>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters glass-card">
        <div class="search-wrap">
          <span>🔍</span>
          <input [(ngModel)]="searchTerm" (ngModelChange)="applyFilters()" type="text"
                 placeholder="Search by name, email, role..." class="filter-input" />
        </div>
        <select [(ngModel)]="roleFilter" (ngModelChange)="applyFilters()" class="filter-select">
          <option value="">All Roles</option>
          <option value="SuperAdmin">Super Admin</option>
          <option value="OperationsManager">Operations Manager</option>
          <option value="WarehouseManager">Warehouse Manager</option>
          <option value="Driver">Driver</option>
          <option value="Customer">Customer</option>
          <option value="FinanceOfficer">Finance Officer</option>
          <option value="Dispatcher">Dispatcher</option>
          <option value="SupportAgent">Support Agent</option>
        </select>
        <select [(ngModel)]="statusFilter" (ngModelChange)="applyFilters()" class="filter-select">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <!-- Stats Cards -->
      <div class="stats-row">
        <div class="stat-card">
          <span class="stat-icon">👥</span>
          <div class="stat-body">
            <span class="stat-label">Total Users</span>
            <span class="stat-value">{{ users().length }}</span>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon">✅</span>
          <div class="stat-body">
            <span class="stat-label">Active</span>
            <span class="stat-value">{{ activeCount() }}</span>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon">📧</span>
          <div class="stat-body">
            <span class="stat-label">Verified</span>
            <span class="stat-value">{{ verifiedCount() }}</span>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon">🔒</span>
          <div class="stat-body">
            <span class="stat-label">Inactive</span>
            <span class="stat-value">{{ inactiveCount() }}</span>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="table-wrap glass-card">
        @if (loading()) {
          <div class="table-skeleton">
            @for (i of [1,2,3,4,5]; track i) {
              <div class="sk-row">
                <div class="sk-cell sk-wide"></div>
                <div class="sk-cell"></div>
                <div class="sk-cell"></div>
                <div class="sk-cell sk-narrow"></div>
              </div>
            }
          </div>
        } @else if (filteredUsers().length === 0) {
          <div class="empty-state">
            <span class="empty-icon">👥</span>
            <h3>No Users Found</h3>
            <p>{{ searchTerm || roleFilter || statusFilter ? 'No users match your filters.' : 'No users registered yet.' }}</p>
            @if (searchTerm || roleFilter || statusFilter) {
              <button class="btn btn-secondary" (click)="clearFilters()">Clear Filters</button>
            }
          </div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th>Verified</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (user of filteredUsers(); track user.id) {
                <tr class="table-row">
                  <td><span class="id-text" [title]="user.id">{{ user.id.slice(0, 8) }}...</span></td>
                  <td>
                    <div class="user-cell">
                      <div class="user-avatar">{{ user.fullName[0] }}</div>
                      <span class="user-name">{{ user.fullName }}</span>
                    </div>
                  </td>
                  <td><span class="user-email">{{ user.email }}</span></td>
                  <td>
                    <span class="badge" [class]="getRoleBadgeClass(user.role)">
                      {{ user.role }}
                    </span>
                  </td>
                  <td><span class="dept-text">{{ user.department || 'N/A' }}</span></td>
                  <td>
                    <span class="badge" [class]="user.isActive ? 'badge-green' : 'badge-red'">
                      {{ user.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <span class="verify-badge" [class.verified]="user.isEmailVerified">
                      {{ user.isEmailVerified ? '✓ Verified' : '✗ Unverified' }}
                    </span>
                  </td>
                  <td><span class="date-text">{{ user.createdAt | date:'MMM d, y' }}</span></td>
                  <td>
                    <div class="action-btns">
                      @if (canChangeRole()) {
                        <button class="btn btn-ghost btn-xs" (click)="openRoleModal(user)" title="Change Role">
                          🔄
                        </button>
                      }
                      @if (canChangeStatus()) {
                        <button class="btn btn-ghost btn-xs" 
                                [class.btn-danger]="user.isActive"
                                [class.btn-success]="!user.isActive"
                                (click)="toggleStatus(user)"
                                [title]="user.isActive ? 'Deactivate' : 'Activate'">
                          {{ user.isActive ? '🔒' : '🔓' }}
                        </button>
                      }
                      @if (canDelete()) {
                        <button class="btn btn-ghost btn-xs btn-danger" 
                                (click)="deleteUser(user)"
                                title="Delete User">
                          🗑️
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Change Role Modal -->
      @if (showRoleModal()) {
        <div class="modal-overlay" (click)="closeRoleModal()">
          <div class="modal glass-card" (click)="$event.stopPropagation()">
            <h3>Change User Role</h3>
            <div class="modal-body">
              <div class="user-info">
                <div class="user-avatar large">{{ selectedUser()!.fullName[0] }}</div>
                <div>
                  <div class="user-name">{{ selectedUser()!.fullName }}</div>
                  <div class="user-email">{{ selectedUser()!.email }}</div>
                  <div class="current-role">Current: <span class="badge" [class]="getRoleBadgeClass(selectedUser()!.role)">{{ selectedUser()!.role }}</span></div>
                </div>
              </div>
              
              <div class="form-group">
                <label>Select New Role</label>
                <select [(ngModel)]="newRole" class="form-control">
                  <option value="SuperAdmin">Super Admin</option>
                  <option value="OperationsManager">Operations Manager</option>
                  <option value="WarehouseManager">Warehouse Manager</option>
                  <option value="Driver">Driver</option>
                  <option value="Customer">Customer</option>
                  <option value="FinanceOfficer">Finance Officer</option>
                  <option value="Dispatcher">Dispatcher</option>
                  <option value="SupportAgent">Support Agent</option>
                </select>
              </div>

              <div class="form-group">
                <label>Reason (Optional)</label>
                <textarea [(ngModel)]="roleChangeReason" class="form-control" rows="3" 
                          placeholder="Reason for role change..."></textarea>
              </div>

              <div class="role-descriptions">
                <h4>Role Descriptions:</h4>
                <ul>
                  <li><strong>Super Admin:</strong> Full system access</li>
                  <li><strong>Operations Manager:</strong> Manage operations & users</li>
                  <li><strong>Warehouse Manager:</strong> Manage warehouse operations</li>
                  <li><strong>Driver:</strong> Delivery & fleet operations</li>
                  <li><strong>Customer:</strong> Create & track shipments</li>
                  <li><strong>Finance Officer:</strong> Billing & payments</li>
                  <li><strong>Dispatcher:</strong> Assign & coordinate shipments</li>
                  <li><strong>Support Agent:</strong> Customer support</li>
                </ul>
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-ghost" (click)="closeRoleModal()">Cancel</button>
              <button type="button" class="btn btn-primary" 
                      [disabled]="saving() || newRole === selectedUser()!.role"
                      (click)="changeRole()">
                @if (saving()) { <span class="spinner"></span> }
                Update Role
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .page { padding: 32px; max-width: 1600px; }
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; flex-wrap: wrap; }
    .page-title { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
    .page-sub { color: var(--text-muted); font-size: 14px; }
    .header-actions { display: flex; gap: 12px; align-items: center; }
    .role-badge { 
      padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 600;
      background: linear-gradient(135deg, var(--accent-blue), var(--accent-violet));
      color: #fff; border: 1px solid rgba(99,102,241,0.3);
    }

    .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .stat-card { 
      display: flex; align-items: center; gap: 16px; padding: 20px;
      background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg);
      transition: var(--transition);
      &:hover { transform: translateY(-2px); border-color: rgba(99,102,241,0.3); }
    }
    .stat-icon { font-size: 32px; }
    .stat-body { display: flex; flex-direction: column; gap: 4px; }
    .stat-label { font-size: 12px; color: var(--text-muted); text-transform: uppercase; }
    .stat-value { font-size: 24px; font-weight: 800; color: var(--text-primary); }

    .filters { display: flex; align-items: center; gap: 12px; padding: 16px 20px; margin-bottom: 16px; flex-wrap: wrap; }
    .search-wrap { 
      display: flex; align-items: center; gap: 8px; flex: 1; min-width: 250px;
      background: var(--bg-secondary); border-radius: var(--radius-md); padding: 8px 12px; border: 1px solid var(--border);
      &:focus-within { border-color: var(--accent-blue); }
    }
    .filter-input { background: none; border: none; outline: none; color: var(--text-primary); font-size: 14px; flex: 1; &::placeholder { color: var(--text-muted); } }
    .filter-select {
      padding: 8px 12px; border-radius: var(--radius-md); background: var(--bg-secondary);
      border: 1px solid var(--border); color: var(--text-primary); font-size: 14px;
      cursor: pointer; transition: var(--transition);
      &:hover { border-color: var(--accent-blue); }
      &:focus { outline: none; border-color: var(--accent-blue); }
    }

    .table-wrap { overflow: hidden; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--border); }
    .data-table th { 
      padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 600;
      color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em;
    }
    .table-row { 
      border-bottom: 1px solid rgba(255,255,255,0.04); transition: var(--transition-fast);
      &:hover { background: var(--bg-card-hover); }
      &:last-child { border-bottom: none; }
    }
    .data-table td { padding: 14px 16px; font-size: 14px; }

    .user-cell { display: flex; align-items: center; gap: 10px; }
    .user-avatar { 
      width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0;
      background: linear-gradient(135deg, var(--accent-blue), var(--accent-violet));
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; font-weight: 700; color: #fff;
      &.large { width: 56px; height: 56px; font-size: 20px; }
    }
    .user-name { font-weight: 600; color: var(--text-primary); }
    .user-email { font-size: 13px; color: var(--text-muted); }
    .dept-text { font-size: 13px; color: var(--text-secondary); }
    .date-text { font-size: 12px; color: var(--text-muted); }
    .id-text { 
      font-size: 11px; font-family: 'Courier New', monospace; 
      color: var(--text-muted); cursor: help;
    }
    .verify-badge { 
      font-size: 12px; color: var(--text-muted);
      &.verified { color: var(--accent-green); font-weight: 600; }
    }

    .badge { 
      display: inline-block; padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 600;
      text-transform: uppercase; letter-spacing: 0.03em;
    }
    .badge-green { background: rgba(16,185,129,0.15); color: var(--accent-green); border: 1px solid rgba(16,185,129,0.3); }
    .badge-red { background: rgba(239,68,68,0.15); color: var(--accent-red); border: 1px solid rgba(239,68,68,0.3); }
    .badge-blue { background: rgba(99,102,241,0.15); color: var(--accent-blue); border: 1px solid rgba(99,102,241,0.3); }
    .badge-violet { background: rgba(139,92,246,0.15); color: var(--accent-violet); border: 1px solid rgba(139,92,246,0.3); }
    .badge-cyan { background: rgba(6,182,212,0.15); color: var(--accent-cyan); border: 1px solid rgba(6,182,212,0.3); }
    .badge-orange { background: rgba(249,115,22,0.15); color: var(--accent-orange); border: 1px solid rgba(249,115,22,0.3); }

    .action-btns { display: flex; gap: 6px; flex-wrap: wrap; }
    .btn-danger { color: var(--accent-red) !important; &:hover { background: rgba(239,68,68,0.1); } }
    .btn-success { color: var(--accent-green) !important; &:hover { background: rgba(16,185,129,0.1); } }

    .table-skeleton { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .sk-row { display: flex; gap: 16px; align-items: center; }
    .sk-cell { 
      height: 16px; border-radius: 4px; flex: 1;
      background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.05) 50%, var(--bg-card) 75%);
      background-size: 200% 100%; animation: shimmer 1.5s infinite;
    }
    .sk-wide { flex: 2; } .sk-narrow { flex: 0.5; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .empty-state { 
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 60px; text-align: center;
    }
    .empty-icon { font-size: 48px; opacity: 0.5; }
    .empty-state h3 { font-size: 18px; font-weight: 700; }
    .empty-state p { color: var(--text-muted); font-size: 14px; }

    .modal-overlay { 
      position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px);
      z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px;
    }
    .modal { padding: 32px; width: 100%; max-width: 600px; max-height: 90vh; overflow-y: auto; }
    .modal h3 { font-size: 20px; font-weight: 700; margin-bottom: 24px; }
    .modal-body { display: flex; flex-direction: column; gap: 20px; }
    
    .user-info { 
      display: flex; gap: 16px; padding: 20px; border-radius: var(--radius-lg);
      background: var(--bg-secondary); border: 1px solid var(--border);
    }
    .current-role { margin-top: 8px; font-size: 12px; color: var(--text-muted); }

    .form-group { display: flex; flex-direction: column; gap: 8px; }
    .form-group label { 
      font-size: 12px; font-weight: 600; color: var(--text-secondary);
      text-transform: uppercase; letter-spacing: 0.04em;
    }

    .role-descriptions { 
      padding: 16px; border-radius: var(--radius-lg);
      background: var(--bg-secondary); border: 1px solid var(--border);
    }
    .role-descriptions h4 { font-size: 13px; font-weight: 700; margin-bottom: 12px; color: var(--text-primary); }
    .role-descriptions ul { margin: 0; padding-left: 20px; }
    .role-descriptions li { 
      font-size: 12px; color: var(--text-secondary); margin-bottom: 6px;
      strong { color: var(--text-primary); }
    }

    .modal-actions { 
      display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px;
      padding-top: 20px; border-top: 1px solid var(--border);
    }
    .spinner { 
      width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3);
      border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    @media (max-width: 1024px) {
      .data-table th:nth-child(4), .data-table td:nth-child(4),
      .data-table th:nth-child(7), .data-table td:nth-child(7) { display: none; }
    }
    @media (max-width: 768px) {
      .page { padding: 16px; }
      .stats-row { grid-template-columns: repeat(2, 1fr); }
    }
  `]
})
export class UserListComponent implements OnInit {
  private userSvc = inject(UserService);
  auth = inject(AuthService);
  private toast = inject(ToastService);

  users = signal<UserDto[]>([]);
  filteredUsers = signal<UserDto[]>([]);
  loading = signal(true);
  saving = signal(false);
  
  searchTerm = '';
  roleFilter = '';
  statusFilter = '';

  showRoleModal = signal(false);
  selectedUser = signal<UserDto | null>(null);
  newRole = '';
  roleChangeReason = '';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.userSvc.getAll().subscribe({
      next: (r: ApiResponse<UserDto[]>) => {
        if (r.succeeded) {
          this.users.set(r.data);
          this.applyFilters();
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  applyFilters(): void {
    let filtered = this.users();
    
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(u => 
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.role.toLowerCase().includes(term) ||
        (u.department && u.department.toLowerCase().includes(term))
      );
    }

    if (this.roleFilter) {
      filtered = filtered.filter(u => u.role === this.roleFilter);
    }

    if (this.statusFilter === 'active') {
      filtered = filtered.filter(u => u.isActive);
    } else if (this.statusFilter === 'inactive') {
      filtered = filtered.filter(u => !u.isActive);
    }

    this.filteredUsers.set(filtered);
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.roleFilter = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  activeCount = () => this.users().filter(u => u.isActive).length;
  inactiveCount = () => this.users().filter(u => !u.isActive).length;
  verifiedCount = () => this.users().filter(u => u.isEmailVerified).length;

  canChangeRole(): boolean {
    return this.auth.currentUser()?.role === 'SuperAdmin';
  }

  canChangeStatus(): boolean {
    const role = this.auth.currentUser()?.role;
    return role === 'SuperAdmin' || role === 'OperationsManager';
  }

  getRoleBadgeClass(role: string): string {
    const map: Record<string, string> = {
      SuperAdmin: 'badge-red',
      OperationsManager: 'badge-violet',
      WarehouseManager: 'badge-blue',
      Driver: 'badge-cyan',
      Customer: 'badge-green',
      FinanceOfficer: 'badge-orange',
      Dispatcher: 'badge-blue',
      SupportAgent: 'badge-cyan'
    };
    return map[role] || 'badge-blue';
  }

  openRoleModal(user: UserDto): void {
    this.selectedUser.set(user);
    this.newRole = user.role;
    this.roleChangeReason = '';
    this.showRoleModal.set(true);
  }

  closeRoleModal(): void {
    this.showRoleModal.set(false);
    this.selectedUser.set(null);
    this.newRole = '';
    this.roleChangeReason = '';
  }

  changeRole(): void {
    const user = this.selectedUser();
    if (!user || this.newRole === user.role) return;

    this.saving.set(true);
    this.userSvc.changeRole(user.id, this.newRole, this.roleChangeReason).subscribe({
      next: (r: ApiResponse<string>) => {
        if (r.succeeded) {
          this.toast.success('User role updated successfully');
          this.closeRoleModal();
          this.load();
        } else {
          this.toast.error(r.message);
        }
        this.saving.set(false);
      },
      error: (err: any) => {
        this.toast.error(err.error?.message ?? 'Failed to update role');
        this.saving.set(false);
      }
    });
  }

  toggleStatus(user: UserDto): void {
    const newStatus = !user.isActive;
    const action = newStatus ? 'activate' : 'deactivate';
    
    if (!confirm(`Are you sure you want to ${action} ${user.fullName}?`)) return;

    this.userSvc.changeStatus(user.id, newStatus).subscribe({
      next: (r: ApiResponse<string>) => {
        if (r.succeeded) {
          this.toast.success(`User ${action}d successfully`);
          this.load();
        } else {
          this.toast.error(r.message);
        }
      },
      error: (err: any) => {
        this.toast.error(err.error?.message ?? `Failed to ${action} user`);
      }
    });
  }

  deleteUser(user: UserDto): void {
    if (!confirm(`⚠️ WARNING: Are you sure you want to permanently delete ${user.fullName}?\n\nThis will:\n- Remove the user account\n- Delete all associated data\n- Cannot be undone\n\nType the user's email to confirm: ${user.email}`)) return;

    const confirmEmail = prompt(`Type "${user.email}" to confirm deletion:`);
    if (confirmEmail !== user.email) {
      this.toast.error('Email confirmation did not match. Deletion cancelled.');
      return;
    }

    this.userSvc.delete(user.id).subscribe({
      next: (r: ApiResponse<string>) => {
        if (r.succeeded) {
          this.toast.success('User deleted successfully');
          this.load();
        } else {
          this.toast.error(r.message);
        }
      },
      error: (err: any) => {
        this.toast.error(err.error?.message ?? 'Failed to delete user');
      }
    });
  }

  canDelete(): boolean {
    return this.auth.currentUser()?.role === 'SuperAdmin';
  }
}
