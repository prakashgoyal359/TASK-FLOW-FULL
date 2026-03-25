// src/app/admin/admin.page.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../services/admin';
import { FormsModule } from '@angular/forms';

type Role = 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER';

type UserRow = {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
  // optional: if backend later returns team names, we'll show them
  teams?: string;
};

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.page.html',
})
export class AdminPage implements OnInit {
  loading = true;
  users: UserRow[] = [];
  roles: Role[] = ['ADMIN', 'MANAGER', 'MEMBER', 'VIEWER'];

  // 🔹 NEW: search & filter state for the SRS UI
  q = '';
  roleTab: 'ALL' | 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER' | 'INACTIVE' = 'ALL';

  constructor(private admin: AdminService) {}

  ngOnInit(): void { this.load(); }

  load() {
    this.loading = true;
    this.admin.list().subscribe({
      next: (res: any) => { this.users = (res || []) as UserRow[]; this.loading = false; },
      error: () => { this.loading = false; alert('Failed to load users'); }
    });
  }

  setRole(u: UserRow, role: Role) {
    this.admin.changeRole(u.id, role).subscribe({
      next: () => { u.role = role; },
      error: () => alert('Failed to change role')
    });
  }

  toggleActive(u: UserRow) {
    this.admin.changeStatus(u.id, !u.isActive).subscribe({
      next: () => { u.isActive = !u.isActive; },
      error: () => alert('Failed to update status')
    });
  }

  delete(u: UserRow) {
    if (!confirm(`Delete user ${u.fullName}?`)) return;
    this.admin.deleteUser(u.id).subscribe({
      next: () => this.users = this.users.filter(x => x.id !== u.id),
      error: () => alert('Failed to delete user')
    });
  }

  // 🔹 NEW: stats used by the header cards
  get total()      { return this.users.length; }
  get admins()     { return this.users.filter(u => u.role === 'ADMIN').length; }
  get managers()   { return this.users.filter(u => u.role === 'MANAGER').length; }
  get deactivated(){ return this.users.filter(u => !u.isActive).length; }

  // 🔹 NEW: filtered list used by the table (search + tabs)
  get filtered(): UserRow[] {
    const qLower = this.q.trim().toLowerCase();
    return this.users.filter(u => {
      // role tab filter
      if (this.roleTab === 'INACTIVE' && u.isActive) return false;
      if (this.roleTab !== 'ALL' && this.roleTab !== 'INACTIVE' && u.role !== this.roleTab) return false;

      // search
      if (!qLower) return true;
      return (
        u.fullName.toLowerCase().includes(qLower) ||
        u.email.toLowerCase().includes(qLower) ||
        (u.teams || '').toLowerCase().includes(qLower)
      );
    });
  }

  // 🔹 NEW: small UI helpers to style chips/tabs like the mock
  roleBadgeClass(r: Role) {
    switch (r) {
      case 'ADMIN':   return 'bg-red-100 text-red-700 border border-red-200';
      case 'MANAGER': return 'bg-purple-100 text-purple-700 border border-purple-200';
      case 'MEMBER':  return 'bg-blue-100 text-blue-700 border border-blue-200';
      default:        return 'bg-gray-100 text-gray-700 border border-gray-200';
    }
  }

  statusBadgeClass(active: boolean) {
    return active
      ? 'bg-green-100 text-green-700 border border-green-200'
      : 'bg-gray-200 text-gray-700 border border-gray-300';
  }

  tabClass(tab: AdminPage['roleTab']) {
    return (this.roleTab === tab)
      ? 'px-3 py-1 rounded-full bg-blue-600 text-white'
      : 'px-3 py-1 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200';
  }
}
