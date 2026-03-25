import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';


// export interface TaskModel {
//   id: number;
//   title: string;
//   description: string;
//   status: 'TODO' | 'IN_PROGRESS' | 'DONE';
//   dueDate: string;         // or Date based on backend
//   priority?: 'LOW' | 'MEDIUM' | 'HIGH';
//   assignee?: string;
//   progress?: number;
// }


// @Injectable({ providedIn: 'root' })


// export class Task {
//   API = 'http://localhost:8080/api/tasks';

//   constructor(private http: HttpClient) {}

//   // GET ALL TASKS
//   getTasks() {
//     return this.http.get(this.API);
//   }


// getTaskById(id: number) {
//   return this.http.get<TaskModel>(`${this.API}/${id}`);
// }


//   // CREATE TASK
//   createTask(data: any) {
//     return this.http.post(this.API, data);
//   }

//   // UPDATE TASK
//   updateTask(id: number, data: any) {
//     return this.http.put(`${this.API}/${id}`, data);
//   }

//   // DELETE TASK
//   deleteTask(id: number) {
//     return this.http.delete(`${this.API}/${id}`);
//   }
// }
// export interface TaskModel {
export interface TaskModel {
  id: number;
  title: string;
  description: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  dueDate: string;                // ISO yyyy-MM-dd is fine for LocalDate
  assignee?: { id: number; fullName: string } | null; // ✅ assignee summary
}

// For dropdown
export interface UserSummary {
  id: number;
  fullName: string;
}



export interface ActivityItem {
  id: number;
  type: 'TASK_CREATED' | 'TASK_UPDATED' | 'TASK_DELETED' | 'COMMENT_ADDED' | 'COMMENT_DELETED' | 'ASSIGNEE_CHANGED' | 'STATUS_CHANGED' | 'PRIORITY_CHANGED' | 'DUE_DATE_CHANGED';
  message: string;
  actor: string;
  taskId: number | null;
  taskTitle: string | null;
  createdAt: string; // ISO
}




export interface CommentResponse {
  id: number;
  author: string;         // name/email string from backend DTO
  body: string;
  createdAt: string;      // ISO date-time
}
export interface CommentRequest {
  body: string;
}

@Injectable({ providedIn: 'root' })
export class Task {
  API = 'http://localhost:8080/api/tasks';
  API_USERS = 'http://localhost:8080/api/users';
  API_ACT = 'http://localhost:8080/api/activities';

  constructor(private http: HttpClient) {}

  getTasks() {
    return this.http.get<TaskModel[]>(this.API);
  }

  getTaskById(id: number) {
    return this.http.get<TaskModel>(`${this.API}/${id}`);
  }

getActivities(limit = 20) {
    return this.http.get<ActivityItem[]>(`${this.API_ACT}?limit=${limit}`);
  }

  /** ✅ New: get all users for "Assign To" */
  getUsers() {
    return this.http.get<UserSummary[]>(this.API_USERS);
  }

  /** ✅ Create/Update now accepts assignedTo in payload */
  createTask(data: {
    title: string; description: string; dueDate: string; status: string; priority: 'LOW' | 'MEDIUM' | 'HIGH'; assignedTo?: number | null;
  }) {
    return this.http.post(this.API, data);
  }

  updateTask(id: number, data: {
    title: string; description: string; dueDate: string; status: string; priority: 'LOW' | 'MEDIUM' | 'HIGH'; assignedTo?: number | null;
  }) {
    return this.http.put(`${this.API}/${id}`, data);
  }

  deleteTask(id: number) {
    return this.http.delete(`${this.API}/${id}`);
  }
  
listComments(taskId: number) {
    return this.http.get<CommentResponse[]>(`${this.API}/${taskId}/comments`);
  }

  addComment(taskId: number, req: CommentRequest) {
    return this.http.post<CommentResponse>(`${this.API}/${taskId}/comments`, req);
  }

  deleteComment(taskId: number, commentId: number) {
    return this.http.delete<void>(`${this.API}/${taskId}/comments/${commentId}`);
  }

}