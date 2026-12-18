import {
  afterRenderEffect, Component, computed, DestroyRef, effect, ElementRef, inject, signal, viewChild,
} from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { PhotoLieuService, type PhotoLieu } from '../core/photo-lieu.service';

type ChoixCarte = 'passer' | 'aimer';

@Component({
  selector: 'app-swipe-adresses',
  templateUrl: './swipe-adresses.component.html',
  styleUrl: './swipe-adresses.component.css',
  host: { '(keydown)': 'choisirAuClavier($event)' },
})
export class SwipeAdressesComponent {
  readonly vm = inject(CarnetService);
  private readonly titre = viewChild.required<ElementRef<HTMLElement>>('titre');
  private readonly carte = viewChild<ElementRef<HTMLElement>>('carte');
  private readonly recommencer = viewChild<ElementRef<HTMLButtonElement>>('recommencer');
  private readonly adresses = this.vm.adressesAffichees();
  private readonly ordre = signal(this.melanger());
  readonly index = signal(0);
  private readonly photos = inject(PhotoLieuService);
  readonly photo = signal<PhotoLieu | null>(null);
  readonly photoChargee = signal(false);
  readonly carteVisible = computed(() => this.ordre().slice(this.index(), this.index() + 1));
  readonly decalage = signal(0);
  readonly enCours = signal(false);
  readonly enGlissement = signal(false);
  private geste?: { id: number; x: number; y: number };
  private animation?: Animation;
  private detruit = false;

  constructor() {
    effect((nettoyer) => {
      const osmId = this.carteVisible()[0]?.osmId;
      this.photo.set(null);
      this.photoChargee.set(false);
      const recherche = this.photos.trouver(osmId).subscribe((photo) => this.photo.set(photo));
      nettoyer(() => recherche.unsubscribe());
    });
    afterRenderEffect({
      write: () => {
        const recommencer = this.recommencer()?.nativeElement;
        if (recommencer) recommencer.focus();
        else if (this.index() === 0) this.titre().nativeElement.focus();
      },
    });
    inject(DestroyRef).onDestroy(() => {
      this.detruit = true;
      this.animation?.cancel();
    });
  }

  private melanger() {
    const adresses = [...this.adresses];
    for (let i = adresses.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [adresses[i], adresses[j]] = [adresses[j]!, adresses[i]!];
    }
    return adresses;
  }

  recommencerSerie() {
    this.ordre.set(this.melanger());
    this.index.set(0);
  }

  debutGeste(evenement: PointerEvent, carte: HTMLElement) {
    if (!evenement.isPrimary || evenement.button !== 0 || this.enCours()) return;
    this.geste = { id: evenement.pointerId, x: evenement.clientX, y: evenement.clientY };
    carte.setPointerCapture(evenement.pointerId);
  }

  deplacer(evenement: PointerEvent) {
    const geste = this.geste;
    if (!geste || evenement.pointerId !== geste.id) return;
    const dx = evenement.clientX - geste.x;
    const dy = evenement.clientY - geste.y;
    if (!this.enGlissement() && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy))) return;
    this.enGlissement.set(true);
    this.decalage.set(dx);
  }

  finGeste(evenement: PointerEvent) {
    const geste = this.geste;
    if (!geste || evenement.pointerId !== geste.id) return;
    const dx = evenement.clientX - geste.x;
    const dy = evenement.clientY - geste.y;
    this.geste = undefined;
    this.enGlissement.set(false);
    if (evenement.type === 'pointerup' && Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy)) {
      void this.choisir(dx > 0 ? 'aimer' : 'passer');
    } else {
      this.decalage.set(0);
    }
  }

  choisirAuClavier(evenement: KeyboardEvent) {
    if (evenement.altKey || evenement.ctrlKey || evenement.metaKey || evenement.repeat) return;
    if (evenement.key !== 'ArrowLeft' && evenement.key !== 'ArrowRight') return;
    evenement.preventDefault();
    void this.choisir(evenement.key === 'ArrowRight' ? 'aimer' : 'passer');
  }

  async choisir(choix: ChoixCarte) {
    const adresse = this.carteVisible()[0];
    const carte = this.carte()?.nativeElement;
    if (!adresse || this.enCours()) return;
    this.enCours.set(true);
    this.geste = undefined;
    this.enGlissement.set(false);
    const sens = choix === 'aimer' ? 1 : -1;
    if (carte?.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.animation = carte.animate(
        [
          { transform: getComputedStyle(carte).transform },
          { transform: `translateX(${sens * 115}%) rotate(${sens * 15}deg)`, opacity: 0 },
        ],
        { duration: 180, easing: 'ease-in', fill: 'forwards' },
      );
      try {
        await this.animation.finished;
      } catch {
        return;
      }
    }
    if (this.detruit) return;
    this.decalage.set(0);
    this.enCours.set(false);
    if (choix === 'aimer') void this.vm.ouvrirDepuisListe(adresse);
    else this.index.update((index) => index + 1);
  }
}
