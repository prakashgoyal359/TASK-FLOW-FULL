import { Component, Input, inject, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Task, UserSummary } from '../../services/task';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './task-form.html',
})
export class TaskForm {
  @Input() task: any = null;
  @Output() close = new EventEmitter<void>();
  @Output() refresh = new EventEmitter<void>();

  private cdr = inject(ChangeDetectorRef);

  users: UserSummary[] = [];
  saving = false;

  form: any = {
    title: '',
    description: '',
    dueDate: '',
    status: 'TODO',
    priority: 'MEDIUM',
    assignedTo: null as number | null,
  };

  constructor(private taskService: Task) {}

  ngOnInit() {
    // Load users for dropdown
    this.taskService.getUsers().subscribe((list) => {
      this.users = list || [];
      this.cdr.detectChanges();
    });

    if (this.task) {
      // Edit mode: seed form from task
      this.form = {
        title: this.task.title ?? '',
        description: this.task.description ?? '',
        // dueDate from API (LocalDate) is already yyyy-MM-dd
        dueDate: this.task.dueDate ?? '',
        status: this.task.status ?? 'TODO',
        priority: this.task.priority ?? 'MEDIUM',
        assignedTo: this.task.assignee?.id ?? null,
      };
    }
  }

  save() {
    // Basic guard (template already disables button)
    if (!this.form.title || !this.form.description || !this.form.dueDate || !this.form.status || !this.form.priority) {
      return;
    }

    // IMPORTANT: take priority from the FORM (not this.task)
    const payload = {
      title: this.form.title,
      description: this.form.description,
      dueDate: this.form.dueDate,              // yyyy-MM-dd
      status: this.form.status,                // TODO/IN_PROGRESS/DONE
      priority: this.form.priority,            // ✅ FIXED: HIGH/MEDIUM/LOW
      assignedTo: this.form.assignedTo ?? null // can be null
    };

    this.saving = true;

    const req$ = this.task
      ? this.taskService.updateTask(this.task.id, payload)
      : this.taskService.createTask(payload);

    req$.subscribe({
      next: () => {
        this.saving = false;
        this.refresh.emit();
        this.close.emit();
      },
      error: (err) => {
        console.error('Save failed', err);
        this.saving = false;
        // Optional UX: show a toast/alert
        alert('Failed to save task. Please check your inputs and try again.');
        this.cdr.detectChanges();
      }
    });
  }
}