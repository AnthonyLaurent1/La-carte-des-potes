import type { Routes } from '@angular/router';
import { AccueilComponent } from './accueil/accueil.component';
import { CarteGroupeComponent } from './carte/carte-groupe.component';
import { accueilGuard, sessionGuard } from './core/session.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'connexion' },
  { path: 'connexion', component: AccueilComponent, canActivate: [accueilGuard] },
  { path: 'groupes', component: AccueilComponent, canActivate: [sessionGuard] },
  { path: 'groupes/:groupeId', component: CarteGroupeComponent, canActivate: [sessionGuard] },
  { path: '**', redirectTo: 'connexion' },
];
