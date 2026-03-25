// src/app/services/attachments.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type AttachmentItem = {
  id: number;
  originalName: string;
  mimeType: string;
  fileSizeBytes: number;
  uploadedAt: string;
  uploaderId: number;
  uploaderName: string;
};

@Injectable({ providedIn: 'root' })
export class AttachmentsService {
  API = 'http://localhost:8080';

  constructor(private http: HttpClient) {}

  list(taskId: number) {
    return this.http.get<AttachmentItem[]>(`${this.API}/api/tasks/${taskId}/attachments`);
  }

  upload(taskId: number, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<AttachmentItem>(`${this.API}/api/tasks/${taskId}/attachments`, fd);
  }

  download(id: number) {
    return this.http.get(`${this.API}/api/attachments/${id}/download`, { responseType: 'blob' });
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.API}/api/attachments/${id}`);
  }
}