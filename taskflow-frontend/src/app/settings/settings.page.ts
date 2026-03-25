// src/app/settings/settings.page.ts
import {  DatePipe, NgClass, NgFor, NgIf, NgStyle } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter, map, startWith, switchMap, takeUntil } from 'rxjs/operators';
import { Subject, combineLatest, firstValueFrom } from 'rxjs';

import { SettingsService, SessionView, Theme } from '../services/settings';
import { ThemeService } from '../services/theme';
import { AuthService } from '../services/auth';
import { HasRoleDirective } from '../shared/directives/has-role.directive';

type TabKey = 'profile' | 'security' | 'theme' | 'notifications' | 'team';

@Component({
    selector: 'app-settings',
    standalone: true,
    imports: [
      RouterModule, ReactiveFormsModule, NgIf, NgFor, NgClass, NgStyle, DatePipe, HasRoleDirective
    ],
    templateUrl: './settings.page.html',
    styleUrls: ['./settings.page.css']
})
export class SettingsPage implements OnInit, OnDestroy {

    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly svc = inject(SettingsService);
    private readonly theme = inject(ThemeService);
    protected readonly auth = inject(AuthService);
    private cdr = inject(ChangeDetectorRef);

    private readonly destroy$ = new Subject<void>();

    // ----- tabs -----
    tab = signal<TabKey>('profile');
    tabs: { key: TabKey; label: string; icon: string }[] = [
        { key: 'profile', label: 'Profile', icon: '👤' },
        { key: 'security', label: 'Security', icon: '🔒' },
        { key: 'theme', label: 'Theme', icon: '🎨' },
        { key: 'notifications', label: 'Notifications', icon: '🔔' },
        { key: 'team', label: 'Team Settings', icon: '👥' },
    ];

    // ----- profile -----
    profileForm = this.fb.group({
        fullName: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        avatarColour: ['#2635BE'],
        bio: ['']
    });
    bioCount = computed(() => this.profileForm.get('bio')?.value?.length ?? 0);

    savingProfile = signal<boolean>(false);
    profileSaved = signal<'idle' | 'ok' | 'err'>('idle');

    // ----- password -----
    passwordForm = this.fb.group({
        currentPassword: ['', [Validators.required]],
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirm: ['', [Validators.required]]
    });
    passStrength = signal<'Weak' | 'Medium' | 'Strong' | 'Empty'>('Empty');
    changingPassword = signal<boolean>(false);
    changeDone = signal<'idle' | 'ok' | 'err'>('idle');

    // ----- preferences (theme + notifications) -----
    activeTheme = signal<Theme>('LIGHT');
    notifyAssigned = signal<boolean>(true);
    notifyComment = signal<boolean>(true);
    notifySubtask = signal<boolean>(true);
    notifyOverdue = signal<boolean>(true);
    notifyTeam = signal<boolean>(true);

    // autosave status indicator
    savingPrefs = signal<'idle' | 'saving' | 'saved' | 'err'>('idle');

    // ----- sessions -----
    sessions: SessionView[] = [];
    loadingSessions = signal<boolean>(false);

    // ----- danger zone -----
    confirmEmail = signal<string>('');
    deleting = signal<boolean>(false);
    deleteError = signal<string>('');

    ngOnInit(): void {
        // 1) Sync tab with query param (?tab=profile|security|theme|notifications|team)
        this.route.queryParamMap.pipe(
            map(q => (q.get('tab') as TabKey) || 'profile'),
            takeUntil(this.destroy$)
        ).subscribe(t => this.tab.set(t));

        // 2) Initialize from AuthService for profile placeholders
        this.auth.currentUser().pipe(
            takeUntil(this.destroy$),
            filter(Boolean)
        ).subscribe(u => {
            // Some projects hold email in auth payload, if not, leave as-is
            this.profileForm.patchValue({
                fullName: u.fullName ?? '',
                email: (u as any).email ?? '',
            }, { emitEvent: false });
        });

        // 3) Apply theme immediately based on current app setting (your ThemeService.init already runs in App)
        // Try derive initial theme from <html data-theme> or local storage through ThemeService if exposed;
        // fallback to LIGHT
        try {
            const current = (document.documentElement.getAttribute('data-theme')?.toUpperCase() as Theme) || 'LIGHT';
            if (['LIGHT', 'DARK', 'SYSTEM'].includes(current)) this.activeTheme.set(current);
        } catch { /* no-op */ }

        // 4) Password strength meter & confirm match indicator
        this.passwordForm.get('newPassword')?.valueChanges.pipe(
            startWith(''),
            takeUntil(this.destroy$)
        ).subscribe(val => this.passStrength.set(this.evaluateStrength(val || '')));

        // 5) Notifications auto-save on change (debounced)
        combineLatest([
            this.profileForm.get('avatarColour')!.valueChanges.pipe(startWith(this.profileForm.get('avatarColour')!.value)),
            this.profileForm.get('bio')!.valueChanges.pipe(startWith(this.profileForm.get('bio')!.value)),
        ]).pipe(
            debounceTime(300),
            distinctUntilChanged(),
            takeUntil(this.destroy$)
        ).subscribe(([avatarColour, bio]) => {
            // save avatar/bio as preferences (keeps server single source of truth)
            this.savePreferences({ avatarColour: avatarColour || undefined, bio: bio || undefined }, false);
        });

        // 6) Load sessions list initially for Security tab
        this.refreshSessions();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    /* -------------------- UI Helpers -------------------- */

    go(tab: TabKey) {
        this.router.navigate([], { queryParams: { tab }, queryParamsHandling: 'merge' });
    }

    // For theme cards styling
    isActiveTheme(t: Theme) { return this.activeTheme() === t; }

    pickTheme(t: Theme) {
        this.activeTheme.set(t);
        // apply locally
        this.theme.apply(t); // your ThemeService method
        // persist to backend
        this.savePreferences({ theme: t }, true);
        localStorage.setItem('taskflow_theme',t)
    }

    // Password strength
    private evaluateStrength(pw: string): 'Weak' | 'Medium' | 'Strong' | 'Empty' {
        if (!pw) return 'Empty';
        let score = 0;
        if (pw.length >= 8) score++;
        if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
        if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
        if (pw.length >= 12) score++;
        if (score >= 3) return 'Strong';
        if (score >= 2) return 'Medium';
        return 'Weak';
    }

    /* -------------------- Profile -------------------- */

    async saveProfile() {

        if (this.profileForm.invalid) return;
        this.savingProfile.set(true);
        this.profileSaved.set('idle');

        const body = this.profileForm.getRawValue();
        try {
            let updatedProfile: any;
            await firstValueFrom(this.svc.updateProfile({
                fullName: body.fullName!,
                email: body.email!,
                avatarColour: body.avatarColour || undefined,
                bio: body.bio || undefined,
                // If email changed, the backend expects currentPassword; we can prompt if needed (omitted here)
            })).then((res) => updatedProfile = res);
            localStorage.setItem('avatarColor', updatedProfile.avatarColour)
            this.profileSaved.set('ok');
        } catch (e: any) {
            this.profileSaved.set('err');
        } finally {
            this.savingProfile.set(false);
            setTimeout(() => this.profileSaved.set('idle'), 1500);
            this.cdr.detectChanges();
              this.router.navigate(['/dashboard'])
        }
    }

    discardProfile() {
        this.profileForm.reset({
            fullName: '',
            email: '',
            avatarColour: '#2635BE',
            bio: ''
        });
    }

    /* -------------------- Preferences (Notification toggles & theme/avatar/bio) -------------------- */

    // auto-save for toggles
    onToggleChanged(key: keyof Omit<ReturnType<typeof this.buildPrefsSnapshot>, 'theme' | 'avatarColour' | 'bio'>, val: boolean) {
        const patch: any = { [key]: val };
        this.savePreferences(patch, false);
        this.cdr.detectChanges()
    }

    private buildPrefsSnapshot() {
        return {
            theme: this.activeTheme(),
            notifyAssigned: this.notifyAssigned(),
            notifyComment: this.notifyComment(),
            notifySubtask: this.notifySubtask(),
            notifyOverdue: this.notifyOverdue(),
            notifyTeam: this.notifyTeam(),
            avatarColour: this.profileForm.get('avatarColour')?.value || undefined,
            bio: this.profileForm.get('bio')?.value || undefined,
        };
    }

    private savePreferences(patch: Partial<ReturnType<typeof this.buildPrefsSnapshot>>, showSavedBadge: boolean) {
        this.savingPrefs.set('saving');
        this.svc.updatePreferences(patch).subscribe({
            next: () => {
                this.savingPrefs.set(showSavedBadge ? 'saved' : 'idle');
                if (showSavedBadge) setTimeout(() => this.savingPrefs.set('idle'), 1200);
    
            },
            error: () => {
                this.savingPrefs.set('err');
                setTimeout(() => this.savingPrefs.set('idle'), 1500);
            }
        });
    }

    /* -------------------- Security: Password -------------------- */

    async updatePassword() {
        if (this.passwordForm.invalid) return;
        const { currentPassword, newPassword, confirm } = this.passwordForm.getRawValue();
        if (newPassword !== confirm) return;

        this.changingPassword.set(true);
        this.changeDone.set('idle');
        try {
            await firstValueFrom(this.svc.changePassword({
                currentPassword: currentPassword!,
                newPassword: newPassword!
            }));
            this.changeDone.set('ok');
            this.passwordForm.reset();
            this.passStrength.set('Empty');
        } catch {
            this.changeDone.set('err');
        } finally {
            this.changingPassword.set(false);
            setTimeout(() => this.changeDone.set('idle'), 1500);
        }
    }

    /* -------------------- Security: Sessions -------------------- */

    refreshSessions() {
        this.loadingSessions.set(true);
        this.svc.sessions().subscribe({
            next: (rows) => { this.sessions = rows; this.loadingSessions.set(false); },
            error: () => this.loadingSessions.set(false)
        });
    }

    revoke(jti: string) {
        this.svc.revokeSession(jti).subscribe({
            next: () => this.refreshSessions()
        });
    }

    revokeAllOthers() {
        this.svc.revokeAllOthers().subscribe({
            next: () => this.refreshSessions()
        });
    }

    /* -------------------- Danger Zone -------------------- */

    async deleteAccount() {
        const email = this.confirmEmail().trim();
        if (!email) { this.deleteError.set('Please type your email to confirm.'); return; }
        this.deleting.set(true);
        this.deleteError.set('');
        try {
            await firstValueFrom(this.svc.deleteMe(email));
            // Log out and redirect
            this.auth.logout();
            this.router.navigate(['/login']);
        } catch (e: any) {
            this.deleteError.set(e?.error?.message || 'Delete failed.');
        } finally {
            this.deleting.set(false);
        }
    }

    /* -------------------- Avatar helpers -------------------- */

    initials(name?: string | null): string {
        if (!name) return '?';
        const parts = name.trim().split(/\s+/).filter(Boolean);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
}
