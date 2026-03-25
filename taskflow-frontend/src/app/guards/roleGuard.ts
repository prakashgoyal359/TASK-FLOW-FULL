// src/app/guards/role-guard.ts
import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService, Role } from '../services/auth';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  const auth = inject(AuthService);

  if (!auth.isLoggedIn()) return router.parseUrl('/login');

  const allowed: Role[] = route.data?.['roles'] || [];
  if (allowed.length === 0) return true;

  return auth.hasRole(...allowed) ? true : router.parseUrl('/dashboard?denied=1');
};
