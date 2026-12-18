import { Component, computed, effect, ElementRef, inject, viewChild } from '@angular/core';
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
  readonly carteMobile = computed(() => !!this.vm.groupe() && !this.vm.placement() &&
    !this.vm.rechercheLieu() && (
      (this.vm.vue() === 'liste' && !this.vm.listeMobile()) ||
      (this.vm.vue() === 'fiche' && !!this.vm.recentrageListe())
    ));
  private readonly application = viewChild.required<ElementRef<HTMLElement>>('application');
  private readonly entete = viewChild<ElementRef<HTMLElement>>('entete');
  private readonly panneau = viewChild<ElementRef<HTMLElement>>('panneau');

  constructor() {
    effect((nettoyer) => {
      const entete = this.entete()?.nativeElement;
      const panneau = this.panneau()?.nativeElement;
      if (!entete || !panneau || !this.carteMobile()) return;
      const application = this.application().nativeElement;
      const mesurer = () => {
        const { top, bottom, width } = application.getBoundingClientRect();
        const haut = width <= 700 && entete.offsetHeight ? entete.getBoundingClientRect().bottom - top : 0;
        const bas = width <= 700 && panneau.offsetHeight ? bottom - panneau.getBoundingClientRect().top : 0;
        application.style.setProperty('--carte-menu-haut', `${haut}px`);
        application.style.setProperty('--carte-menu-bas', `${bas}px`);
      };
      const observer = new ResizeObserver(mesurer);
      observer.observe(application);
      observer.observe(entete);
      observer.observe(panneau);
      mesurer();
      nettoyer(() => {
        observer.disconnect();
        application.style.removeProperty('--carte-menu-haut');
        application.style.removeProperty('--carte-menu-bas');
      });
    });

    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const groupeId = params.get('groupeId');
        if (groupeId) void this.vm.ouvrirGroupeDepuisUrl(groupeId);
      });
  }
}
