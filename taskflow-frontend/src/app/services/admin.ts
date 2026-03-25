// src/app/services/admin.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class AdminService {
  API = 'http://localhost:8080/api/admin/users';

  constructor(private http: HttpClient) {}

  list() {
    return this.http.get<any[]>(this.API);
  }

  changeRole(id: number, role: 'ADMIN'|'MANAGER'|'MEMBER'|'VIEWER') {
    return this.http.patch<void>(`${this.API}/${id}/role`, { role });
  }

  changeStatus(id: number, isActive: boolean) {
    return this.http.patch<void>(`${this.API}/${id}/status`, { isActive });
  }

  deleteUser(id: number) {
    return this.http.delete<void>(`${this.API}/${id}`);
  }
}