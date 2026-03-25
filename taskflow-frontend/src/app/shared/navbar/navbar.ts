// src/app/shared/navbar/navbar.ts (your Navbar component)
import { Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth';
import { HasRoleDirective } from '../directives/has-role.directive';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterModule, CommonModule, HasRoleDirective],
  templateUrl: './navbar.html',
})
export class Navbar {
  isOpen = false;
  constructor(private router: Router) { }
  auth = inject(AuthService);

  userName$ = this.auth.currentUser(); // { fullName, role } | null


  toggleMenu() { this.isOpen = !this.isOpen; }
  logout() { this.auth.logout(); this.router.navigate(['/login']); }



  /** Build initials like "AJ" from "Alex J." or "Alex Johnson" */
  initials(name?: string): string {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }



  avatarColor(name?: string): string {
    if (!name) return '#607D8B'; // fallback blue-grey
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash << 5) - hash + name.charCodeAt(i);
      hash |= 0; // 32-bit
    }
    // Map hash to HSL: hue 0-360, fixed sat/light for consistency.
    const hue = Math.abs(hash) % 360;
    const saturation = 65; // %
    const lightness = 45;  // %
    return `hsl(${hue} ${saturation}% ${lightness}%)`;
  }

  fetchAvatarColor() {
    return localStorage.getItem('avatarColor');
  }



}