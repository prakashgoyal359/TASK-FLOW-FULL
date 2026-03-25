// src/app/attachments/attachments-panel.ts
import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttachmentsService, AttachmentItem } from '../services/attachments';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-attachments-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attachments-panel.html',
})
export class AttachmentsPanel implements OnInit {
  @Input({ required: true }) taskId!: number;

  items: AttachmentItem[] = [];
  uploading = false;
  errorMsg = '';
  zoneActive = false;

  readonly MAX_FILES = 5;
  readonly MAX_MB = 5;
  readonly MAX_BYTES = this.MAX_MB * 1024 * 1024;
  readonly ACCEPT_EXT = ['jpg','jpeg','png','gif','pdf','doc','docx','xls','xlsx','txt','zip'];

  get atLimit() { return this.items.length >= this.MAX_FILES; }
  get isViewer() { return this.auth.getRole() === 'VIEWER'; }

  constructor(private svc: AttachmentsService, private auth: AuthService) {}

  ngOnInit(): void { this.reload(); }

  reload() {
    this.svc.list(this.taskId).subscribe({
      next: list => this.items = list || [],
      error: () => this.errorMsg = 'Failed to load attachments'
    });
  }

  onBrowse(ev: any) {
    const files: FileList = ev.target.files;
    if (!files || !files.length) return;
    this.handleFiles(Array.from(files));
    ev.target.value = null; // reset
  }

  onDragOver(ev: DragEvent) {
    ev.preventDefault();
    if (this.isViewer || this.atLimit) return;
    this.zoneActive = true;
  }

  onDragLeave(ev: DragEvent) {
    ev.preventDefault();
    this.zoneActive = false;
  }

  onDrop(ev: DragEvent) {
    ev.preventDefault();
    this.zoneActive = false;
    if (this.isViewer || this.atLimit) return;
    const files = Array.from(ev.dataTransfer?.files || []);
    if (files.length) this.handleFiles(files);
  }

  private handleFiles(files: File[]) {
    if (this.isViewer) return;
    const remaining = this.MAX_FILES - this.items.length;
    const toUpload = files.slice(0, remaining);

    for (const f of toUpload) {
      // client-side checks
      if (f.size > this.MAX_BYTES) {
        this.errorMsg = `File exceeds ${this.MAX_MB} MB limit.`;
        continue; // don't call API
      }
      if (!this.isAllowedType(f)) {
        this.errorMsg = 'File type not allowed';
        continue;
      }
      this.uploadOne(f);
    }
  }

  private isAllowedType(f: File): boolean {
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    return this.ACCEPT_EXT.includes(ext);
  }

  private uploadOne(file: File) {
    this.uploading = true;
    this.svc.upload(this.taskId, file).subscribe({
      next: (item) => {
        this.items.unshift(item);
        this.errorMsg = '';
        this.uploading = false;
      },
      error: (err) => {
        this.uploading = false;
        this.errorMsg =
          err?.status === 413 ? `File exceeds ${this.MAX_MB} MB limit.` :
          err?.error?.message || 'Upload failed';
      }
    });
  }

  human(n: number): string {
    if (n < 1024) return `${n} B`;
    if (n < 1024*1024) return `${(n/1024).toFixed(1)} KB`;
    return `${(n/1024/1024).toFixed(2)} MB`;
  }

  icon(item: AttachmentItem): string {
    const t = (item.mimeType || '').toLowerCase();
    if (t.includes('pdf')) return '📕';
    if (t.includes('image')) return '🖼️';
    if (t.includes('word') || t.includes('msword')) return '📝';
    if (t.includes('excel') || t.includes('sheet')) return '📊';
    if (t.includes('zip')) return '🗜️';
    if (t.includes('text')) return '📄';
    return '📎';
    }

  download(item: AttachmentItem) {
    this.svc.download(item.id).subscribe({
      next: (blob: any) => {
        const a = document.createElement('a');
        const url = URL.createObjectURL(blob);
        a.href = url; a.download = item.originalName; a.click();
        URL.revokeObjectURL(url);
      },
      error: () => alert('Download failed')
    });
  }

  remove(item: AttachmentItem) {
    if (this.isViewer) return;
    if (!confirm(`Delete ${item.originalName}?`)) return;
    this.svc.delete(item.id).subscribe({
      next: () => this.items = this.items.filter(x => x.id !== item.id),
      error: (err) => alert(err?.error?.message || 'Delete failed')
    });
  }
}