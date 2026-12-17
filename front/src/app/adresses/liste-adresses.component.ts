import { Component, inject } from '@angular/core';
import { BoutonThemeComponent } from '../theme/bouton-theme.component';
import { CarnetService } from '../core/carnet.service';
import { FiltresChipsComponent } from '../filtres/filtres-chips.component';
import { EnteteGroupeComponent } from '../groupes/entete-groupe.component';

@Component({
  selector: 'app-liste-adresses',
  imports: [FiltresChipsComponent, BoutonThemeComponent, EnteteGroupeComponent],
  templateUrl: './liste-adresses.component.html',
  styleUrl: './liste-adresses.component.css',
})
export class ListeAdressesComponent {
  readonly vm = inject(CarnetService);
}
