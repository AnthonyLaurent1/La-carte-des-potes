import { Component, inject, input } from '@angular/core';
import type { GroupeMembreDto } from '@carte-des-potes/shared';
import { CarnetService } from '../core/carnet.service';

@Component({
  selector: 'app-entete-groupe',
  template: `
    <div [attr.role]="titre() ? 'heading' : null" [attr.aria-level]="titre() ? 1 : null">
      <button
        type="button"
        class="nom-groupe"
        [attr.aria-label]="groupe().nom + ', ouvrir mes groupes'"
        aria-haspopup="dialog"
        (click)="vm.ouvrirGroupes()"
      >
        <strong>{{ groupe().nom }}</strong>
      </button>
    </div>
    <button
      type="button"
      class="compteur-potes"
      aria-haspopup="dialog"
      [attr.aria-label]="'Voir les potes du groupe ' + groupe().nom"
      (click)="vm.ouvrirMembres(groupe())"
    >
      {{ groupe().nombreMembres }} {{ groupe().nombreMembres === 1 ? 'pote' : 'potes' }}
    </button>
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
      justify-items: start;
      gap: 3px;
    }
    :host > div {
      min-width: 0;
      max-width: 100%;
    }
  `,
})
export class EnteteGroupeComponent {
  readonly groupe = input.required<GroupeMembreDto>();
  readonly titre = input(false);
  readonly vm = inject(CarnetService);
}
