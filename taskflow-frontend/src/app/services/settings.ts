// src/app/services/settings.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export type Theme = 'LIGHT' | 'DARK' | 'SYSTEM';

export interface PreferencesUpdate {
  theme?: Theme;
  notifyAssigned?: boolean;
  notifyComment?: boolean;
  notifySubtask?: boolean;
  notifyOverdue?: boolean;
  notifyTeam?: boolean;
  avatarColour?: string;
  bio?: string;
}

export interface UserProfileUpdate {
  fullName: string;
  email: string;
  avatarColour?: string;
  bio?: string;
  currentPassword?: string; // required only if changing email
}

export interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}

export interface SessionView {
  jti: string;
  device: string;
  ip: string;
  issuedAt: string;   // ISO
  lastActive: string; // ISO
  current: boolean;
}

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly http = inject(HttpClient);
  private readonly base = 'http://localhost:8080/api/users/me';

  // --- profile ---
  updateProfile(body: UserProfileUpdate):Observable<any> {
    return this.http.patch(`${this.base}/profile`, body);
  }

  deleteMe(confirmEmail: string) {
    return this.http.request('DELETE', `${this.base}`, { body: { confirmEmail } });
  }

  // --- password ---
  changePassword(body: PasswordChangeRequest) {
    return this.http.patch(`${this.base}/password`, body);
  }

  // --- preferences ---
  updatePreferences(body: PreferencesUpdate) {
    return this.http.patch(`${this.base}/preferences`, body);
  }

  // --- sessions ---
  sessions(): Observable<SessionView[]> {
    return this.http.get<SessionView[]>(`${this.base}/sessions`).pipe(
      map(list =>
        list.map(s => ({
          ...s,
          issuedAt: s.issuedAt ? s.issuedAt : '',
          lastActive: s.lastActive ? s.lastActive : '',
        }))
      )
    );
  }

  revokeSession(jti: string) {
    return this.http.delete(`${this.base}/sessions/${jti}`);
  }

  revokeAllOthers() {
    return this.http.delete(`${this.base}/sessions`);
  }
}