import { Component, inject } from '@angular/core';
import { BoutonThemeComponent } from '../theme/bouton-theme.component';
import { CarnetService } from '../core/carnet.service';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CarteComponent } from './carte.component';
import { EnteteGroupeComponent } from '../groupes/entete-groupe.component';
import { FiltresChipsComponent } from '../filtres/filtres-chips.component';
import { DialoguesComponent } from '../dialogues/dialogues.component';
import { ListeAdressesComponent } from '../adresses/liste-adresses.component';
import { FicheAdresseComponent } from '../adresses/fiche-adresse.component';
import { AjoutAdresseComponent } from '../adresses/ajout-adresse.component';
import { EditionAdresseComponent } from '../adresses/edition-adresse.component';
import { AvisAdresseComponent } from '../adresses/avis-adresse.component';

@Component({
  selector: 'app-carte-groupe',
  imports: [
    CarteComponent,
    EnteteGroupeComponent,
    FiltresChipsComponent,
    DialoguesComponent,
    ListeAdressesComponent,
    FicheAdresseComponent,
    AjoutAdresseComponent,
    EditionAdresseComponent,
    AvisAdresseComponent,
    BoutonThemeComponent,
  ],
  templateUrl: './carte-groupe.component.html',
  styleUrl: './carte-groupe.component.css',
})
export class CarteGroupeComponent {
  readonly vm = inject(CarnetService);
  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const groupeId = params.get('groupeId');
        if (groupeId) void this.vm.ouvrirGroupeDepuisUrl(groupeId);
      });
  }
}
