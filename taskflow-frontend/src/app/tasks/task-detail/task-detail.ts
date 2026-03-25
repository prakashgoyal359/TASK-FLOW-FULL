import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Task, CommentResponse } from '../../services/task';
import { finalize } from 'rxjs/operators';
import { SubtasksService, Subtask } from '../../services/subtasks';
import { AuthService } from '../../services/auth';
import { AttachmentsPanel } from '../../attachments/attachments-panel';
import { TimeTrackingPanel } from '../../time-tracking/time-tracking-panel';
@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule,AttachmentsPanel,TimeTrackingPanel ], // ⬅️ removed HasRoleDirective
  templateUrl: './task-detail.html',
  styleUrls: ['./task-detail.css']
})
export class TaskDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private taskService = inject(Task);
  private subtasksSvc = inject(SubtasksService);
  private auth = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  task: any;
  loading = true;
  error = '';

  // ===== Comments =====
  comments: CommentResponse[] = [];
  newComment = '';

  // ===== Subtasks =====
  subtasks: Subtask[] = [];
  subTotal = 0;
  subCompleted = 0;
  newSubTitle = '';



  
// ▼▼ NEW: track Time Tracker visibility (default hidden) ▼▼
  showTracker = false;
  toggleTracker() { this.showTracker = !this.showTracker; }
  // ▲▲ NEW ends ▲▲


  

  // Hide subtask controls for Viewer role
  get isViewer() { return this.auth.getRole() === 'VIEWER'; } // ⬅️ fixed

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.error = 'Invalid task id';
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.taskService.getTaskById(id)
      .pipe(finalize(() => { this.loading = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: (res: any) => {
          this.task = res;
          this.loadComments();
          this.loadSubtasks();
        },
        error: (err: any) => {
          this.error =
            err?.status === 401 || err?.status === 403 ? 'Unauthorized. Please login again.' :
            err?.status === 404 ? `Task with id ${id} not found.` :
            'Failed to load task.';
        }
      });
  }

  // ===== Subtasks data =====
  private loadSubtasks() {
    if (!this.task?.id) return;
    this.subtasksSvc.list(this.task.id).subscribe({
      next: (items) => { this.subtasks = items || []; this.refreshSubSummary(); },
      error: () => {}
    });
  }
  private refreshSubSummary() {
    if (!this.task?.id) { this.subTotal = 0; this.subCompleted = 0; return; }
    this.subtasksSvc.summary(this.task.id).subscribe({
      next: (s) => { this.subTotal = s.total; this.subCompleted = s.completed; this.cdr.detectChanges(); },
      error: () => {}
    });
  }
  subProgressPct(): number {
    return this.subTotal > 0 ? Math.round((this.subCompleted / this.subTotal) * 100) : 0;
  }

  addSubtask() {
    const title = (this.newSubTitle || '').trim();
    if (!title || !this.task?.id || this.isViewer) return;
    this.subtasksSvc.create(this.task.id, { title }).subscribe({
      next: (st) => {
        this.subtasks.push(st);
        this.newSubTitle = '';
        this.refreshSubSummary();
      },
      error: () => alert('Failed to add subtask')
    });
  }
  toggleSubtask(st: Subtask) {
    if (this.isViewer) return;
    this.subtasksSvc.toggle(st.id).subscribe({
      next: (updated) => {
        const i = this.subtasks.findIndex(x => x.id === st.id);
        if (i >= 0) this.subtasks[i] = updated;
        this.refreshSubSummary();
      },
      error: () => alert('Failed to toggle subtask')
    });
  }
  deleteSubtask(st: Subtask) {
    if (this.isViewer) return;
    if (!confirm('Delete this subtask?')) return;
    this.subtasksSvc.delete(st.id).subscribe({
      next: () => {
        this.subtasks = this.subtasks.filter(x => x.id !== st.id);
        this.refreshSubSummary();
      },
      error: () => alert('Failed to delete subtask')
    });
  }

  // ===== Comments =====
  private loadComments() {
    if (!this.task?.id) return;
    this.taskService.listComments(this.task.id).subscribe({
      next: (list) => {
        this.comments = list;
        setTimeout(() => this.cdr.detectChanges(), 1);
      },
      error: (err) => console.error('[TaskDetail] comments load error', err)
    });
  }
  postComment() {
    const text = this.newComment.trim();
    if (!text || !this.task?.id) return;
    this.taskService.addComment(this.task.id, { body: text }).subscribe({
      next: () => {
        this.newComment = '';
        this.loadComments();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('[TaskDetail] post comment error', err);
        alert('Failed to post comment');
      }
    });
  }
  deleteComment(commentId: number) {
    if (!this.task?.id) return;
    this.taskService.deleteComment(this.task.id, commentId).subscribe({
      next: () => { this.comments = this.comments.filter(c => c.id !== commentId); this.cdr.detectChanges(); },
      error: (err) => {
        console.error('[TaskDetail] delete comment error', err);
        alert('Failed to delete comment');
      }
    });
  }

  // ===== Navigation & actions =====
  goBack() { this.router.navigate(['/dashboard']); }
  editTask() { this.router.navigate(['/dashboard'], { queryParams: { edit: this.task.id }}); }
  deleteTask() {
    this.taskService.deleteTask(this.task.id).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => alert('Delete failed')
    });
  }

  // ===== UI helpers (unchanged) =====
  friendlyStatus(status?: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'TO_DO' || s === 'TODO') return 'To Do';
    if (s === 'IN_PROGRESS') return 'In Progress';
    if (s === 'DONE') return 'Done';
    if (s === 'BLOCKED') return 'Blocked';
    return 'Unknown';
  }
  statusChip(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'TODO':
      case 'TO_DO':      return 'bg-blue-100 text-blue-700 ring-1 ring-blue-300';
      case 'IN_PROGRESS':return 'bg-amber-100 text-amber-700 ring-1 ring-amber-300';
      case 'DONE':       return 'bg-green-100 text-green-700 ring-1 ring-green-300';
      case 'BLOCKED':    return 'bg-red-100 text-red-700 ring-1 ring-red-300';
      default:           return 'bg-gray-100 text-gray-700 ring-1 ring-gray-300';
    }
  }
  statusDot(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'TODO':
      case 'TO_DO':      return 'bg-blue-500';
      case 'IN_PROGRESS':return 'bg-amber-500';
      case 'DONE':       return 'bg-green-500';
      case 'BLOCKED':    return 'bg-red-500';
      default:           return 'bg-gray-500';
    }
  }
  friendlyPriority(priority?: string): string {
    const p = (priority || '').toUpperCase();
    if (p === 'HIGH') return 'High';
    if (p === 'MEDIUM') return 'Medium';
    if (p === 'LOW') return 'Low';
    return 'No Priority';
  }
  priorityChip(priority?: string): string {
    switch ((priority || '').toUpperCase()) {
      case 'HIGH':   return 'bg-red-100 text-red-700 ring-1 ring-red-300';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700 ring-1 ring-amber-300';
      case 'LOW':    return 'bg-gray-100 text-gray-700 ring-1 ring-gray-300';
      default:       return 'bg-slate-100 text-slate-700 ring-1 ring-slate-300';
    }
  }
  dueDateClass(due?: string | Date): string {
    if (!due) return 'text-gray-500';
    const d = new Date(due);
    const today = new Date();
    d.setHours(0,0,0,0); today.setHours(0,0,0,0);
    if (d < today) return 'text-red-600 font-semibold';
    if (d.getTime() === today.getTime()) return 'text-amber-600 font-semibold';
    return 'text-gray-700';
  }
  getAuthorName(author: any): string {
    if (!author) return 'User';
    if (author.fullName && author.fullName.trim().length > 0) return author.fullName;
    if (author.email) return author.email;
    if (author.username) return author.username;
    return 'User';
  }
}