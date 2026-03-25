import {
  Component, inject, OnInit, OnDestroy, ChangeDetectorRef, ViewChild, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // for [(ngModel)]
import { Task , ActivityItem} from '../../services/task';
import { Navbar } from '../../shared/navbar/navbar';
import { TaskForm } from '../task-form/task-form';
import { AuthService } from '../../services/auth';
import { Router } from '@angular/router';
import Chart from 'chart.js/auto';

type FilterKey = 'ALL' | 'TODO' | 'IN_PROGRESS' | 'DONE' | 'MINE';
type SortKey   = 'DEFAULT' | 'PRIORITY' | 'DUE_DATE';
type SortDir   = 'ASC' | 'DESC';
type DueState = 'OVERDUE' | 'TODAY' | 'UPCOMING' | 'DONE' | 'UNKNOWN';


@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, TaskForm, Navbar],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit, OnDestroy {
  private change = inject(ChangeDetectorRef);
  private auth   = inject(AuthService);
  private router = inject(Router);

  // Data
  tasks: any[] = [];

  
activity: ActivityItem[] = [];
activityLoading = false;

  // UI state
  user :String|null= 'Hello Guest User';
  showForm = false;
  selectedTask: any = null;

  // Delete popup
  popup = false;
  pendingDeleteId: number | null = null;

  // Filters/sort
  activeFilter: FilterKey = 'ALL';
  sortKey: SortKey = 'DEFAULT';
  sortDir: SortDir = 'DESC';
  sortSelection: 'NONE' | 'PRIORITY_DESC' | 'PRIORITY_ASC' | 'DUE_DATE_ASC' | 'DUE_DATE_DESC' = 'NONE';

  // Banner
  bannerDismissed = false;
  overdueCount = 0;
  dueTodayCount = 0;




  // Inside your DashboardComponent class:

// === Due Soon overlay state ===
showDueSoonPanel = false;

// "Upcoming" window for Due Soon overlay (days from today)
dueSoonDays = 7;

// Computed task groups for the overlay
buckets: Record<'OVERDUE' | 'TODAY' | 'UPCOMING' | 'DONE', any[]> = {
  OVERDUE: [],
  TODAY: [],
  UPCOMING: [],
  DONE: []
};


  
  // Current user id for "Assigned to Me" (optional)
  currentUserId: number | null = null;
  get canFilterMine(): boolean { return !!this.currentUserId || !!this.user; }

  // Analytics panel & charts
  showAnalyticsPanel = false;

  @ViewChild('statusChartCanvas')   statusChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('priorityChartCanvas') priorityChartRef!: ElementRef<HTMLCanvasElement>;
  private statusChart?: Chart;
  private priorityChart?: Chart;

  analytics = {
    total: 0,
    overdue: 0,
    dueToday: 0,
    thisWeek: 0,
    completionRate: 0,
    status:   { TODO: 0, IN_PROGRESS: 0, DONE: 0, BLOCKED: 0, OTHER: 0 },
    priority: { HIGH: 0, MEDIUM: 0, LOW: 0, NONE: 0 }
  };

  constructor(private taskService: Task) {}

  ngOnInit() {
    this.loadTasks();
    this.loadActivity();
    
if (!this.auth.getUserName()==null) {
  this.user = this.auth.getUserName();
}
    try {
      // @ts-ignore only if your AuthService provides it
      this.currentUserId = this.auth.getUserId ? this.auth.getUserId() : null;
    } catch {
      this.currentUserId = null;
    }
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  // ---------- ROUTING ----------
  viewTask(id: number) {
    this.router.navigate(['/tasks', id]);
  }

  // ---------- DELETE CONFIRMATION ----------
  askDelete(id: number) {
    this.pendingDeleteId = id;
    this.popup = true;
  }

  iwant(confirmed: boolean) {
    if (!confirmed) {
      this.popup = false;
      this.pendingDeleteId = null;
      return;
    }
    const id = this.pendingDeleteId!;
    this.taskService.deleteTask(id).subscribe({
      next: () => {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.recomputeBanner();
         this.loadActivity(); 
        if (this.showAnalyticsPanel) setTimeout(() => this.rebuildAnalytics(), 0);
        this.popup = false;
        this.pendingDeleteId = null;
        this.change.detectChanges();
      },
      error: (err) => {
        console.error('Delete failed', err);
        this.popup = false;
        this.pendingDeleteId = null;
        alert('Failed to delete. Please try again.');
        this.change.detectChanges();
      }
    });
  }





loadActivity() {
  this.activityLoading = true;
  this.taskService.getActivities(20).subscribe({
    next: (list) => { this.activity = list || []; },
    error: (err) => { console.error('activity load failed', err); },
    complete: () => { this.activityLoading = false; this.change.detectChanges(); }
  });
}

/** Relative 'time ago' formatter */
timeAgo(iso?: string): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  const now = Date.now();
  const s = Math.floor((now - then) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

/** Icon color per type (small circular dot) */
activityDot(type?: string): string {
  switch ((type || '').toUpperCase()) {
    case 'TASK_CREATED':    return 'bg-blue-500';
    case 'TASK_UPDATED':    return 'bg-amber-500';
    case 'TASK_DELETED':    return 'bg-red-500';
    case 'COMMENT_ADDED':   return 'bg-green-500';
    case 'COMMENT_DELETED': return 'bg-red-400';
    case 'ASSIGNEE_CHANGED':return 'bg-fuchsia-500';
    case 'STATUS_CHANGED':  return 'bg-sky-500';
    default:                return 'bg-slate-400';
  }
}

/** Label per type (optional) */
activityLabel(type?: string): string {
  switch ((type || '').toUpperCase()) {
    case 'TASK_CREATED': return 'Created';
    case 'TASK_UPDATED': return 'Updated';
    case 'TASK_DELETED': return 'Deleted';
    case 'COMMENT_ADDED': return 'Comment';
    case 'COMMENT_DELETED': return 'Comment';
    case 'ASSIGNEE_CHANGED': return 'Assignee';
    case 'STATUS_CHANGED': return 'Status';
    default: return 'Activity';
  }
}
  // Optional: immediate delete
  deleteTask(id: number) {
    const ok = confirm('Are you sure you want to delete this task?');
    if (!ok) return;

    this.taskService.deleteTask(id).subscribe({
      next: () => {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.recomputeBanner();
         this.loadActivity(); 
        if (this.showAnalyticsPanel) setTimeout(() => this.rebuildAnalytics(), 0);
        this.change.detectChanges();
      },
      error: (err) => {
        console.error('Delete failed', err);
        alert('Failed to delete. Please try again.');
        this.change.detectChanges();
      }
    });
  }

  // ---------- CRUD UI helpers ----------
  loadTasks() {
    this.taskService.getTasks().subscribe((res: any) => {
      this.tasks = res || [];
      this.recomputeBanner();
      //this.loadActivity();
      if (this.showAnalyticsPanel) setTimeout(() => this.rebuildAnalytics(), 0);
      this.change.detectChanges();
    });
  }

  openForm() {
    this.selectedTask = null;
    this.showForm = true;
  }

  editTask(task: any) {
    this.selectedTask = task;
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
  }

  // ---------- STATS ----------
  getCount(status: string) {
    return this.tasks.filter((t) => (t.status || '').toUpperCase() === status.toUpperCase()).length;
  }

  // ---------- BANNER ----------
  private recomputeBanner() {
    const today = new Date(); today.setHours(0,0,0,0);
    let overdue = 0, todayDue = 0;

    for (const t of this.tasks) {
      const dueStr = t?.dueDate;
      if (!dueStr) continue;

      const due = new Date(dueStr);
      due.setHours(0,0,0,0);

      if (due < today) overdue++;
      else if (due.getTime() === today.getTime()) todayDue++;
    }

    this.overdueCount = overdue;
    this.dueTodayCount = todayDue;
  }

  dismissBanner() {
    this.bannerDismissed = true;
  }

  // ---------- FILTERS ----------
  setFilter(f: FilterKey) {
    this.activeFilter = f;
    this.change.detectChanges();
    if (this.showAnalyticsPanel) setTimeout(() => this.rebuildAnalytics(), 0);
  }

  private matchesFilter(t: any): boolean {
    const s = (t?.status || '').toUpperCase();
    switch (this.activeFilter) {
      case 'ALL': return true;
      case 'TODO': return s === 'TODO' || s === 'TO_DO';
      case 'IN_PROGRESS': return s === 'IN_PROGRESS';
      case 'DONE': return s === 'DONE';
      case 'MINE':
        if (this.currentUserId != null) {
          return (t?.assignee?.id ?? null) === this.currentUserId;
        }
        // Fallback: fuzzy match with displayed name
        const display = String(this.user || '').replace(/^hello\s+/i, '').trim();
        return !!t?.assignee?.fullName && t.assignee.fullName.toLowerCase().includes(display.toLowerCase());
      default:
        return true;
    }
  }

  // ---------- SORT (Dropdown-driven) ----------
  onSortChange(value: string) {
    this.sortSelection = value as any;

    switch (value) {
      case 'PRIORITY_DESC':
        this.sortKey = 'PRIORITY'; this.sortDir = 'DESC'; break;
      case 'PRIORITY_ASC':
        this.sortKey = 'PRIORITY'; this.sortDir = 'ASC';  break;
      case 'DUE_DATE_ASC':
        this.sortKey = 'DUE_DATE'; this.sortDir = 'ASC';  break;
      case 'DUE_DATE_DESC':
        this.sortKey = 'DUE_DATE'; this.sortDir = 'DESC'; break;
      case 'NONE':
      default:
        this.sortKey = 'DEFAULT';  this.sortDir = 'DESC'; break; // dir ignored in DEFAULT
    }

    if (this.showAnalyticsPanel) setTimeout(() => this.rebuildAnalytics(), 0);
    this.change.detectChanges();
  }

  private priorityRank(p?: string): number {
    switch ((p || '').toUpperCase()) {
      case 'HIGH': return 3;
      case 'MEDIUM': return 2;
      case 'LOW': return 1;
      default: return 0;
    }
  }

  private compareByPriority(a: any, b: any): number {
    const ra = this.priorityRank(a?.priority);
    const rb = this.priorityRank(b?.priority);
    return ra - rb;
  }

  private compareByDueDate(a: any, b: any): number {
    const ad = a?.dueDate ? new Date(a.dueDate).getTime() : Number.POSITIVE_INFINITY;
    const bd = b?.dueDate ? new Date(b.dueDate).getTime() : Number.POSITIVE_INFINITY;
    return ad - bd;
  }

  private applySort(list: any[]): any[] {
    if (this.sortKey === 'DEFAULT') return list;

    if (this.sortKey === 'PRIORITY') {
      const sorted = [...list].sort((a, b) => this.compareByPriority(a, b));
      return this.sortDir === 'DESC' ? sorted.reverse() : sorted;
    }

    if (this.sortKey === 'DUE_DATE') {
      const sorted = [...list].sort((a, b) => this.compareByDueDate(a, b));
      return this.sortDir === 'DESC' ? sorted.reverse() : sorted;
    }

    return list;
  }

  // ---------- COMPUTED LIST ----------
  get filteredTasks(): any[] {
    const filtered = this.tasks.filter(t => this.matchesFilter(t));
    return this.applySort(filtered);
  }

  trackById(_: number, item: any) {
    return item?.id;
  }

  // ---------- UI Coloring Helpers ----------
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
      case 'TO_DO':
        return 'bg-blue-100 text-blue-700 ring-1 ring-blue-300';
      case 'IN_PROGRESS':
        return 'bg-amber-100 text-amber-700 ring-1 ring-amber-300';
      case 'DONE':
        return 'bg-green-100 text-green-700 ring-1 ring-green-300';
      case 'BLOCKED':
        return 'bg-red-100 text-red-700 ring-1 ring-red-300';
      default:
        return 'bg-gray-100 text-gray-700 ring-1 ring-gray-300';
    }
  }

  statusDot(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'TODO':
      case 'TO_DO':
        return 'bg-blue-500';
      case 'IN_PROGRESS':
        return 'bg-amber-500';
      case 'DONE':
        return 'bg-green-500';
      case 'BLOCKED':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  }

  // Hover glow + tint per status (Tailwind-friendly)
  cardHoverClass(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'TODO':
      case 'TO_DO':
        return 'hover:ring-2 hover:ring-blue-200 hover:bg-blue-50/40';
      case 'IN_PROGRESS':
        return 'hover:ring-2 hover:ring-orange-200 hover:bg-orange-50/40';
      case 'DONE':
        return 'hover:ring-2 hover:ring-green-200 hover:bg-green-50/40';
      case 'BLOCKED':
        return 'hover:ring-2 hover:ring-red-200 hover:bg-red-50/40';
      default:
        return 'hover:ring-2 hover:ring-slate-200 hover:bg-slate-50/40';
    }
  }

  cardBorderClass(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'TODO':
      case 'TO_DO':
        return 'border-l-4 border-blue-400';
      case 'IN_PROGRESS':
        return 'border-l-4 border-amber-400';
      case 'DONE':
        return 'border-l-4 border-green-400';
      case 'BLOCKED':
        return 'border-l-4 border-red-400';
      default:
        return 'border-l-4 border-gray-300';
    }
  }

  dueDateClass(due?: string | Date): string {
    if (!due) return 'text-gray-500';
    const d = new Date(due);
    const today = new Date();
    today.setHours(0,0,0,0);
    d.setHours(0,0,0,0);

    if (d < today) return 'text-red-600 font-semibold';
    if (d.getTime() === today.getTime()) return 'text-amber-600 font-semibold';
    return 'text-gray-500';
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
      case 'HIGH':
        return 'bg-red-100 text-red-700 ring-1 ring-red-300';
      case 'MEDIUM':
        return 'bg-amber-100 text-amber-700 ring-1 ring-amber-300';
      case 'LOW':
        return 'bg-gray-100 text-gray-700 ring-1 ring-gray-300';
      default:
        return 'bg-slate-100 text-slate-700 ring-1 ring-slate-300';
    }
  }

  // ---------- Analytics ----------
  toggleAnalytics() {
    this.showAnalyticsPanel = !this.showAnalyticsPanel;
    if (this.showAnalyticsPanel) {
      setTimeout(() => this.rebuildAnalytics(), 0);
    } else {
      this.destroyCharts();
    }
  }

  private rebuildAnalytics() {
    this.computeAnalytics();
    this.destroyCharts();
    this.buildStatusChart();
    this.buildPriorityChart();
  }

  private destroyCharts() {
    try { this.statusChart?.destroy(); } catch {}
    try { this.priorityChart?.destroy(); } catch {}
    this.statusChart = undefined;
    this.priorityChart = undefined;
  }

  private computeAnalytics() {
    // Compute from current tasks dataset; switch to a global array if you maintain one
    const data = this.tasks || [];
    const today = new Date(); today.setHours(0,0,0,0);

    // Week range (Mon-Sun)
    const monday = new Date(today);
    const day = today.getDay();                 // 0-6 (Sun-Sat)
    const toMon = (day + 6) % 7;                // convert to Mon=0
    monday.setDate(today.getDate() - toMon);    monday.setHours(0,0,0,0);
    const sunday = new Date(monday);            sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23,59,59,999);

    const status = { TODO: 0, IN_PROGRESS: 0, DONE: 0, BLOCKED: 0, OTHER: 0 };
    const priority = { HIGH: 0, MEDIUM: 0, LOW: 0, NONE: 0 };

    let overdue = 0, dueToday = 0, thisWeek = 0;

    for (const t of data) {
      // Status tallies
      const s = (t?.status || '').toUpperCase();
      if (s === 'TODO' || s === 'TO_DO') status.TODO++;
      else if (s === 'IN_PROGRESS') status.IN_PROGRESS++;
      else if (s === 'DONE') status.DONE++;
      else if (s === 'BLOCKED') status.BLOCKED++;
      else status.OTHER++;

      // Priority tallies
      const p = (t?.priority || '').toUpperCase();
      if (p === 'HIGH') priority.HIGH++;
      else if (p === 'MEDIUM') priority.MEDIUM++;
      else if (p === 'LOW') priority.LOW++;
      else priority.NONE++;

      // Due metrics
      if (t?.dueDate) {
        const due = new Date(t.dueDate);
        const dueKey = new Date(due); dueKey.setHours(0,0,0,0);

        if (dueKey < today) overdue++;
        else if (dueKey.getTime() === today.getTime()) dueToday++;

        if (due >= monday && due <= sunday) thisWeek++;
      }
    }

    const total = data.length;
    const completionRate = total > 0 ? (status.DONE / total) * 100 : 0;

    this.analytics = {
      total,
      overdue,
      dueToday,
      thisWeek,
      completionRate,
      status,
      priority
    };
  }

  private buildStatusChart() {
    if (!this.statusChartRef) return;
    const ctx = this.statusChartRef.nativeElement.getContext('2d')!;
    const s = this.analytics.status;

    this.statusChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['To‑Do', 'In Progress', 'Done', 'Blocked', 'Other'],
        datasets: [{
          data: [s.TODO, s.IN_PROGRESS, s.DONE, s.BLOCKED, s.OTHER],
          backgroundColor: ['#3b82f6','#f59e0b','#10b981','#ef4444','#9ca3af'],
          borderColor: '#ffffff',
          borderWidth: 2,
          hoverOffset: 6
        }]
      },
      options: {
        plugins: {
          legend: { position: 'right' },
          tooltip: { callbacks: { label: (c) => `${c.label}: ${c.parsed}` } }
        },
        maintainAspectRatio: false
      }
    });
  }
pillClass(key: FilterKey): string {
    const base =
      'px-3 py-1.5 text-sm rounded-full border border-slate-200 bg-blue text-slate-700 transition';
    const active = ' bg-blue-600 text-white border-blue-600';
    const disabled = ' opacity-50 cursor-not-allowed';
    const isActive = this.activeFilter === key;
    const isDisabled = key === 'MINE' && !this.canFilterMine;
    return base + (isActive ? active : '') + (isDisabled ? disabled : '');
  }

  
  private buildPriorityChart() {
    if (!this.priorityChartRef) return;
    const ctx = this.priorityChartRef.nativeElement.getContext('2d')!;
    const p = this.analytics.priority;

    this.priorityChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['HIGH','MEDIUM','LOW'],
        datasets: [{
          label: 'Tasks',
          data: [p.HIGH, p.MEDIUM, p.LOW],
          backgroundColor: ['#ef4444','#f59e0b','#9ca3af'],
          borderRadius: 6,
          maxBarThickness: 42
        }]
      },
      options: {
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0 } }
        },
        plugins: { legend: { display: false } },
        maintainAspectRatio: false
      }
    });
  }
  

private normalize(d: Date): Date {
  const x = new Date(d);
  x.setHours(0,0,0,0);
  return x;
}

getDueState(t: any): DueState {
  const status = (t?.status || '').toUpperCase();
  if (status === 'DONE') return 'DONE';

  if (!t?.dueDate) return 'UNKNOWN';

  const due = this.normalize(new Date(t.dueDate));
  const today = this.normalize(new Date());

  if (due.getTime() === today.getTime()) return 'TODAY';
  if (due < today) return 'OVERDUE';
  if (due > today) return 'UPCOMING';
  return 'UNKNOWN';
}

// Friendly label text
dueStateLabel(state: DueState): string {
  switch (state) {
    case 'OVERDUE': return 'Overdue';
    case 'TODAY':   return 'Due Today';
    case 'UPCOMING':return 'Upcoming';
    case 'DONE':    return 'Done';
    default:        return '—';
  }
}

dueBorderClass(state: DueState): string {
  switch (state) {
    case 'OVERDUE':  return 'border-l-4 border-red-500';
    case 'TODAY':    return 'border-l-4 border-amber-500';
    case 'UPCOMING': return 'border-l-4 border-blue-500';
    case 'DONE':     return 'border-l-4 border-green-500';
    default:         return 'border-l-4 border-slate-300';
  }
}

// Pill class for the small label
duePillClass(state: DueState): string {
  switch (state) {
    case 'OVERDUE':  return 'bg-red-100 text-red-700 ring-1 ring-red-300';
    case 'TODAY':    return 'bg-amber-100 text-amber-700 ring-1 ring-amber-300';
    case 'UPCOMING': return 'bg-blue-100 text-blue-700 ring-1 ring-blue-300';
    case 'DONE':     return 'bg-green-100 text-green-700 ring-1 ring-green-300';
    default:         return 'bg-slate-100 text-slate-700 ring-1 ring-slate-300';
  }

  
}


private isWithinDueSoonWindow(dueDate: any): boolean {
  if (!dueDate) return false;
  const due = this.normalize(new Date(dueDate));
  const today = this.normalize(new Date());
  const limit = this.normalize(new Date());
  limit.setDate(limit.getDate() + this.dueSoonDays);
  return due > today && due <= limit;
}
openDueSoonPanel(): void {
  this.computeDueBuckets();
  this.showDueSoonPanel = true;
}

closeDueSoonPanel(): void {
  this.showDueSoonPanel = false;
}

private computeDueBuckets(): void {
  const buckets = {
    OVERDUE: [] as any[],
    TODAY: [] as any[],
    UPCOMING: [] as any[],
    DONE: [] as any[]
  };

  for (const t of this.tasks || []) {
    const state = this.getDueState(t);
    if (state === 'UPCOMING' && !this.isWithinDueSoonWindow(t?.dueDate)) {
      // Only show near-future items in the overlay
      continue;
    }
    if (state === 'OVERDUE' || state === 'TODAY' || state === 'UPCOMING' || state === 'DONE') {
      buckets[state].push(t);
    }
  }

  this.buckets = buckets;
}




}