// src/app/services/auth.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, BehaviorSubject } from 'rxjs';

// === Types ===
export type Role = 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER';

export interface AuthResponse {
  token: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface CurrentUser {
  userId?: number; // optional; you can decode from JWT if you want
  email: string;
  fullName: string;
  role: Role;
  exp?: number;
}

const TOKEN_KEY = 'token';
const USER_NAME_KEY = 'user';
const ROLE_KEY = 'role';
const EMAIL_KEY = 'email';

@Injectable({ providedIn: 'root' })
export class AuthService {
  API = 'http://localhost:8080/api/auth';

  private currentUser$ = new BehaviorSubject<CurrentUser | null>(this.readFromStorage());

  constructor(private http: HttpClient) {}

  // ---- API calls ----
  register(data: { fullName: string; email: string; password: string; confirmPassword: string; }) {
    return this.http.post(`${this.API}/register`, data);
  }

  login(data: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API}/login`, data)
      .pipe(tap(res => this.saveAuth(res)));
  }

  // ---- Storage helpers ----
  /** Save the full auth response (token + name + role + email) */
  saveAuth(res: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_NAME_KEY, res.fullName);
    localStorage.setItem(ROLE_KEY, res.role);
    localStorage.setItem(EMAIL_KEY, res.email);

    this.currentUser$.next({
      email: res.email,
      fullName: res.fullName,
      role: res.role,
      // exp: you can decode from JWT if you want; not strictly needed for RBAC
    });
  }

  /** Back-compat for old code (kept but no longer used) */
  saveToken(token: string, fullName: string) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_NAME_KEY, fullName);

    // NOTE: role missing here; prefer saveAuth() after login
    this.currentUser$.next(this.readFromStorage());
  }

  get token(): string | null { return localStorage.getItem(TOKEN_KEY); }
  getUserName(): string | null { return localStorage.getItem(USER_NAME_KEY); }
  getRole(): Role | null { return (localStorage.getItem(ROLE_KEY) as Role) || null; }
  getEmail(): string | null { return localStorage.getItem(EMAIL_KEY); }

  /** Observable for navbar */
  currentUser() { return this.currentUser$.asObservable(); }

  /** Snapshot access */
  getCurrentUser(): CurrentUser | null { return this.currentUser$.value; }

  isLoggedIn(): boolean { return !!this.token; }

  hasRole(...roles: Role[]): boolean {
    const r = this.getRole();
    // alert(r);
    return !!r && roles.includes(r);
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_NAME_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(EMAIL_KEY);
    this.currentUser$.next(null);
  }

  // ---- internal ----
  private readFromStorage(): CurrentUser | null {
    const token = this.token;
    const fullName = this.getUserName();
    const email = this.getEmail();
    const role = this.getRole();
    if (!token || !fullName || !email || !role) return null;
    return { email, fullName, role };
  }
}