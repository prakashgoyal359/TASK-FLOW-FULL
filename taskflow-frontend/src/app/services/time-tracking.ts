import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type TimeLog = {
  id: number;
  type: 'Timer'|'Manual';
  durationMinutes: number;
  logDate: string;         // yyyy-MM-dd
  note?: string;
  loggedBy: string;
  createdAt: string;
};

@Injectable({ providedIn: 'root' })
export class TimeTrackingService {
  API = 'http://localhost:8080';

  constructor(private http: HttpClient) {}

  // timer state
  state(taskId: number) {
    return this.http.get<{running: boolean; startTime?: string}>(`${this.API}/api/tasks/${taskId}/timer`);
  }
  start(taskId: number) {
    return this.http.post<void>(`${this.API}/api/tasks/${taskId}/timer/start`, {});
  }
  stop(taskId: number) {
    return this.http.post<TimeLog>(`${this.API}/api/tasks/${taskId}/timer/stop`, {});
  }

  // manual
  manual(taskId: number, body: { durationMinutes: number; logDate: string; note?: string }) {
    return this.http.post<TimeLog>(`${this.API}/api/tasks/${taskId}/time-logs`, body);
  }

  // logs
  list(taskId: number) {
    return this.http.get<TimeLog[]>(`${this.API}/api/tasks/${taskId}/time-logs`);
  }
  total(taskId: number) {
    return this.http.get<{ totalMinutes: number }>(`${this.API}/api/tasks/${taskId}/time-logs/total`);
  }
  delete(id: number) {
    return this.http.delete<void>(`${this.API}/api/time-logs/${id}`);
  }
}