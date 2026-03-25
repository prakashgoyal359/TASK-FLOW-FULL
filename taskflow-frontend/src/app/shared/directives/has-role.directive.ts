// src/app/directives/has-role.directive.ts
import { Directive, Input, TemplateRef, ViewContainerRef, OnDestroy } from '@angular/core';
import { AuthService, Role } from '../../services/auth';
import { Subscription } from 'rxjs';

@Directive({ selector: '[appHasRole]', standalone: true })
export class HasRoleDirective implements OnDestroy {
  private roles: Role[] = [];
  private sub: Subscription;

  constructor(
    private tpl: TemplateRef<any>,
    private vcr: ViewContainerRef,
    private auth: AuthService
  ) {
    this.sub = this.auth.currentUser().subscribe(_ => this.update());
  }

  @Input() set appHasRole(value: Role[] | Role) {
    this.roles = Array.isArray(value) ? value : [value];
    this.update();
  }

  private update() {
    this.vcr.clear();
    const ok = this.roles.length === 0 || this.auth.hasRole(...this.roles);
    if (ok) this.vcr.createEmbeddedView(this.tpl);
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); }
}
