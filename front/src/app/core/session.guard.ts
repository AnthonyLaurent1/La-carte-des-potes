import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { ApiService } from './api.service';

export const sessionGuard: CanActivateFn = () => {
  const api = inject(ApiService);
  return api.session() ? true : inject(Router).createUrlTree(['/connexion']);
};

export const accueilGuard: CanActivateFn = () => {
  const api = inject(ApiService);
  return api.session() ? inject(Router).createUrlTree(['/groupes']) : true;
};
