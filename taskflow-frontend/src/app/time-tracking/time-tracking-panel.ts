import { Component, Input, OnDestroy, OnInit, ViewChild, ElementRef, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TimeTrackingService, TimeLog } from '../services/time-tracking';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-time-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './time-tracking-panel.html',
})
export class TimeTrackingPanel implements OnInit, OnDestroy {



     private cdr = inject(ChangeDetectorRef);


     
  @Input({ required: true }) taskId!: number;

  /** Scroll container for the log table (must exist in template as: #logScroller) */
  @ViewChild('logScroller') logScroller!: ElementRef<HTMLDivElement>;

  // role
  get isViewer() { return this.auth.getRole() === 'VIEWER'; }

  // timer
  running = false;
  startTime?: Date;
  display = '00 : 00 : 00';
  tick?: any;

  // total
  totalMinutes = 0;

  // manual form
  hours = 0;
  minutes = 0;
  logDate = new Date().toISOString().substring(0, 10);
  note = '';

  // log table
  logs: TimeLog[] = [];

  constructor(private svc: TimeTrackingService, private auth: AuthService) {}

  ngOnInit(): void {
    this.loadAll();
  }

  ngOnDestroy(): void {
    if (this.tick) clearInterval(this.tick);
  }

  private loadAll() {
    this.svc.state(this.taskId).subscribe(s => {
       
      this.running = !!s.running;
      if (this.running && s.startTime) {
        this.startTime = new Date(s.startTime);
        this.startTicker();
        
      }
    });

    this.refreshLogs();
    this.refreshTotal();
  }

  private startTicker() {
    if (this.tick) clearInterval(this.tick);
    this.tick = setInterval(() => {   this.cdr.detectChanges();
      const base = this.startTime ? this.startTime.getTime() : Date.now();
      const diff = Math.max(0, Date.now() - base);
      this.display = this.formatHHMMSS(Math.floor(diff / 1000));
    }, 10);

  }

  private formatHHMMSS(totalSeconds: number): string {
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
    return `${h} : ${m} : ${s}`;
  }

  // -------------------- SCROLL HELPERS --------------------

  /** Scroll to top of the log list */
  scrollTop() {
    if (this.logScroller?.nativeElement) {
      this.logScroller.nativeElement.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /** Scroll to bottom of the log list */
  scrollBottom() {
    if (this.logScroller?.nativeElement) {
      const el = this.logScroller.nativeElement;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }

  /** After adding a new entry (we unshift at top), jump up so user sees it */
  
private jumpToTopSoon() {
  setTimeout(() => {
    if (this.logScroller?.nativeElement) {
      this.logScroller.nativeElement.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, 50);
}


  // -------------------- ACTIONS --------------------

  startTimer() {
    if (this.isViewer || this.running) return;
    this.svc.start(this.taskId).subscribe({
      next: () => {
        this.running = true;
        this.startTime = new Date(); // now; server has its own now
        this.startTicker();
      },
      error: (err) => alert(err?.error?.message || 'Failed to start timer')
    });
  }


//   stopTimer() {
//     if (this.isViewer || !this.running) return;
//     this.svc.stop(this.taskId).subscribe({
//       next: (log) => {
//         this.running = false; this.startTime = undefined;
//         if (this.tick) clearInterval(this.tick);
//         this.display = '00 : 00 : 00';

        // Insert latest at the top and jump to top so it’s visible
//         this.logs.unshift(log);
//         this.refreshTotal();
//         this.jumpToTopSoon();  // ✅ make the latest row visible
//       },
//       error: (err) => alert(err?.error?.message || 'Failed to stop timer')
//     });
//   }

stopTimer() {
  if (this.isViewer || !this.running) return;
 
  // ✅ STOP INTERVAL FIRST (IMPORTANT)
  if (this.tick) {
    clearInterval(this.tick);
    this.tick = undefined;
  }
 
  this.running = false;
  this.startTime = undefined;
  this.display = '00 : 00 : 00';
 
  this.svc.stop(this.taskId).subscribe({
    next: (log) => {
      // ✅ Always reload logs from backend
      this.refreshLogs();
      this.refreshTotal();
 
      // ✅ Scroll so user sees the entry
      this.jumpToTopSoon();
    },
    error: (err) => {
      alert(err?.error?.message || 'Failed to stop timer');
    }
  });
}




  addManual() {
    if (this.isViewer) return;
    const mins = (this.hours | 0) * 60 + (this.minutes | 0);
    if (mins <= 0) { alert('Enter a positive duration'); return; }

    this.svc.manual(this.taskId, {
      durationMinutes: mins,
      logDate: this.logDate,
      note: this.note || undefined
    }).subscribe({
      next: (log) => {
        // Insert latest at the top and jump to top so it’s visible
        this.logs.unshift(log);
        this.hours = 0; this.minutes = 0; this.note = '';
        this.refreshTotal();
        this.jumpToTopSoon();  // ✅ make the latest row visible
      },
      error: (err) => alert(err?.error?.message || 'Failed to add time')
    });
  }

  delete(log: TimeLog) {
    if (this.isViewer) return;
    if (log.type !== 'Manual') { alert('Timer entries cannot be deleted'); return; }
    if (!confirm('Delete this manual log?')) return;

    this.svc.delete(log.id).subscribe({
      next: () => {
        this.logs = this.logs.filter(l => l.id !== log.id);
        this.refreshTotal();
      },
      error: (err) => alert(err?.error?.message || 'Delete failed')
    });
  }

  // -------------------- LOADERS --------------------

  private refreshLogs() {
    this.svc.list(this.taskId).subscribe(list => this.logs = list || []);
  }

  private refreshTotal() {
    this.svc.total(this.taskId).subscribe(res => this.totalMinutes = res.totalMinutes || 0);
  }

  // -------------------- DISPLAY --------------------

  prettyTotal(): string {
    const h = Math.floor(this.totalMinutes / 60);
    const m = this.totalMinutes % 60;
    if (this.totalMinutes === 0) return 'No time logged';
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  }
}
