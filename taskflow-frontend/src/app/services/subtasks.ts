import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type Subtask = {
  id: number;
  taskId: number;
  title: string;
  complete: boolean;
  assignedTo?: { id: number; fullName: string };
  createdBy: { id: number; fullName: string };
  createdAt: string;
  completedAt?: string;
};

@Injectable({ providedIn: 'root' })
export class SubtasksService {
  private API = 'http://localhost:8080';

  constructor(private http: HttpClient) {}

  list(taskId: number) {
    return this.http.get<Subtask[]>(`${this.API}/api/tasks/${taskId}/subtasks`);
  }
  create(taskId: number, body: { title: string; assignedTo?: number }) {
    return this.http.post<Subtask>(`${this.API}/api/tasks/${taskId}/subtasks`, body);
  }
  toggle(id: number) {
    return this.http.patch<Subtask>(`${this.API}/api/subtasks/${id}/toggle`, {});
  }
  update(id: number, body: { title?: string; assignedTo?: number }) {
    return this.http.put<Subtask>(`${this.API}/api/subtasks/${id}`, body);
  }
  delete(id: number) {
    return this.http.delete<void>(`${this.API}/api/subtasks/${id}`);
  }
  summary(taskId: number) {
    return this.http.get<{ total: number; completed: number }>(`${this.API}/api/tasks/${taskId}/subtasks/summary`);
  }
}