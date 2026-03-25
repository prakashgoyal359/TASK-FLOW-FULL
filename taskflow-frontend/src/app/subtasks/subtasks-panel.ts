import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SubtasksService, Subtask } from '../services/subtasks';

@Component({
  selector: 'app-subtasks-panel',
  standalone: true,
  imports: [CommonModule, FormsModule], // ⬅️ removed HasRoleDirective
  templateUrl: './subtasks-panel.html',
})
export class SubtasksPanel implements OnInit {
  @Input({ required: true }) taskId!: number;
  /** If true, hide create/toggle/delete controls (Viewer role) */
  @Input() readonly = false;

  subtasks: Subtask[] = [];
  total = 0;
  completed = 0;

  newTitle = '';
  busy = false;

  constructor(private svc: SubtasksService) {}

  ngOnInit(): void { this.loadAll(); }

  private loadAll() {
    this.busy = true;
    this.svc.list(this.taskId).subscribe({
      next: (res) => { this.subtasks = res || []; this.busy = false; },
      error: () => { this.busy = false; }
    });
    this.svc.summary(this.taskId).subscribe({
      next: (s) => { this.total = s.total; this.completed = s.completed; },
      error: () => {}
    });
  }

  add() {
    const title = (this.newTitle || '').trim();
    if (!title) return;
    this.svc.create(this.taskId, { title }).subscribe({
      next: (st) => {
        this.subtasks.push(st);
        this.newTitle = '';
        this.refreshSummary();
      },
      error: () => alert('Failed to add subtask')
    });
  }

  toggle(st: Subtask) {
    if (this.readonly) return;
    this.svc.toggle(st.id).subscribe({
      next: (updated) => {
        const i = this.subtasks.findIndex(x => x.id === st.id);
        if (i >= 0) this.subtasks[i] = updated;
        this.refreshSummary();
      },
      error: () => alert('Failed to toggle subtask')
    });
  }

  remove(st: Subtask) {
    if (this.readonly) return;
    if (!confirm('Delete this subtask?')) return;
    this.svc.delete(st.id).subscribe({
      next: () => {
        this.subtasks = this.subtasks.filter(x => x.id !== st.id);
        this.refreshSummary();
      },
      error: () => alert('Failed to delete subtask')
    });
  }

  private refreshSummary() {
    this.svc.summary(this.taskId).subscribe({
      next: (s) => { this.total = s.total; this.completed = s.completed; },
      error: () => {}
    });
  }

  progressPct(): number {
    return this.total > 0 ? Math.round((this.completed / this.total) * 100) : 0;
  }
}