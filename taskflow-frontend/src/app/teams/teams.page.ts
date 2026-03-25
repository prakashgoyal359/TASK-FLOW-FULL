import { Component, OnInit, inject, computed, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TeamsService } from '../services/teams';
import { HttpClient } from '@angular/common/http';
import { HasRoleDirective } from '../shared/directives/has-role.directive';

type TeamMember = { id: number; fullName: string };

type TeamDto = {
  id: number;
  name: string;
  description?: string;
  managerId: number;
  managerName: string;
  members: TeamMember[];         // always an array (normalized in load/openDetail)
  activeTasks?: number;          // optional; shown if backend provides
};

@Component({
  selector: 'app-teams',
  standalone: true,
  imports: [CommonModule, FormsModule, HasRoleDirective],
  templateUrl: './teams.page.html',
})
export class TeamsPage implements OnInit {
  loading = true;
  teams: TeamDto[] = [];
  selected: TeamDto | null = null;
private cdr = inject(ChangeDetectorRef);
  // stats (computed)
  myTeams = computed(() => this.teams.length);
  totalMembers = computed(() => this.teams.reduce((sum, t) => sum + t.members.length, 0));
  activeTasksTotal = computed(() => this.teams.reduce((sum, t) => sum + (t.activeTasks || 0), 0));

  // create/edit modal
  showCreate = false;
  showEdit = false;
  createForm = { name: '', description: '', managerId: undefined as number | undefined };
  editForm = { id: 0, name: '', description: '' };

  // add member UI
  users: TeamMember[] = [];
  addUserId: number | null = null;

  constructor(private svc: TeamsService, private http: HttpClient) {}

  ngOnInit(): void {
    this.load();
  }

  /** Normalize server response so members is always an array */
  private normalizeTeam(raw: any): TeamDto {
    return {
      ...raw,
      members: Array.isArray(raw?.members) ? raw.members : [],
    } as TeamDto;
  }

  load() {
    this.loading = true;
    
    this.svc.list().subscribe({
      next: (res) => {
        const raw = (res || []) as any[];
        this.teams = raw.map(t => this.normalizeTeam(t));
        this.loading = false;
      },
      
      error: () => { this.loading = false; alert('Failed to load teams'); }
    });
    this.cdr.detectChanges();
  }

  cardAccentClass(i: number): string {
    // simple cycling accents like the mock: blue, purple, teal, amber
    const accents = [
      'border-t-4 border-blue-500',
      'border-t-4 border-purple-500',
      'border-t-4 border-teal-500',
      'border-t-4 border-amber-500'
    ];
    return accents[i % accents.length];
  }

  openDetail(team: TeamDto) {
    this.svc.get(team.id).subscribe({
      next: (res) => {
        this.selected = this.normalizeTeam(res);
        this.loadUsers();
      },
      error: () => alert('Failed to load team')
    });
  }

  // Create
  openCreate() { this.showCreate = true; }
  closeCreate() { this.showCreate = false; this.createForm = { name: '', description: '', managerId: undefined }; }

  createTeam() {
    if (!this.createForm.name.trim()) return;
    this.svc.create(this.createForm).subscribe({
      next: (res) => {
        const created = this.normalizeTeam(res);
        this.teams.unshift(created);
        this.closeCreate();
      },
      error: () => alert('Failed to create team')
    });
  }

  // Edit
  openEdit(team: TeamDto) {
    this.editForm = { id: team.id, name: team.name, description: team.description || '' };
    this.showEdit = true;
  }
  closeEdit() { this.showEdit = false; }
  saveEdit() {
    const { id, name, description } = this.editForm;
    this.svc.update(id, { name, description }).subscribe({
      next: (res) => {
        const updated = this.normalizeTeam(res);
        const idx = this.teams.findIndex(t => t.id === id);
        if (idx >= 0) this.teams[idx] = { ...this.teams[idx], ...updated };
        if (this.selected && this.selected.id === id) this.selected = { ...this.selected, ...updated };
        this.closeEdit();
      },
      error: () => alert('Failed to update team (ensure PUT /api/teams/{id} exists)')
    });
  }

  // Delete
  deleteTeam(team: TeamDto) {
    if (!confirm(`Delete team "${team.name}"? This cannot be undone.`)) return;
    this.svc.delete(team.id).subscribe({
      next: () => {
        this.teams = this.teams.filter(t => t.id !== team.id);
        if (this.selected?.id === team.id) this.selected = null;
      },
      error: () => alert('Failed to delete team (ensure DELETE /api/teams/{id} exists)')
    });
  }

  // Members
  loadUsers() {
    // GET /api/users -> [{id, fullName}]
    this.http.get<TeamMember[]>('http://localhost:8080/api/users').subscribe({
      next: (res) => this.users = res || [],
      error: () => {}
    });
  }

  addMember() {
    if (!this.selected || !this.addUserId) return;
    this.svc.addMember(this.selected.id, this.addUserId).subscribe({
      next: () => {
        const u = this.users.find(x => x.id === this.addUserId);
        if (u && !this.selected!.members.some(m => m.id === u.id)) {
          this.selected!.members.push(u);
        }
        this.addUserId = null;
      },
      error: () => alert('Failed to add member')
    });
  }

  removeMember(userId: number) {
    if (!this.selected) return;
    this.svc.removeMember(this.selected.id, userId).subscribe({
      next: () => this.selected!.members = this.selected!.members.filter(m => m.id !== userId),
      error: () => alert('Failed to remove member')
    });
  }
}
