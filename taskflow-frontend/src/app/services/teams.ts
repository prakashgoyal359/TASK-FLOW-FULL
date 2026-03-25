// src/app/services/teams.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class TeamsService {
  API = 'http://localhost:8080/api/teams';

  constructor(private http: HttpClient) {}

  list() {
    return this.http.get<any[]>(this.API);
  }

  create(body: { name: string; description?: string; managerId?: number }) {
    return this.http.post<any>(this.API, body);
  }

  get(id: number) {
    return this.http.get<any>(`${this.API}/${id}`);
  }

  update(id: number, body: { name: string; description?: string; managerId?: number }) {
    // SRS shows PUT /api/teams/{id} for edit
    return this.http.put<any>(`${this.API}/${id}`, body);
  }

  delete(teamId: number) {
    // SRS shows DELETE /api/teams/{id}
    return this.http.delete<void>(`${this.API}/${teamId}`);
  }

  addMember(teamId: number, userId: number) {
    return this.http.post<void>(`${this.API}/${teamId}/members`, null, { params: { userId } as any });
  }

  removeMember(teamId: number, userId: number) {
    return this.http.delete<void>(`${this.API}/${teamId}/members/${userId}`);
  }
}