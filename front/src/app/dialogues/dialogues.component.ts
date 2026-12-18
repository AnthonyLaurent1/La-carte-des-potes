import { afterRenderEffect, Component, ElementRef, inject, viewChild } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { ActionsGroupeComponent } from '../groupes/actions-groupe.component';
import { couleur } from '../core/pastilles';
import { SwipeAdressesComponent } from './swipe-adresses.component';

@Component({
  selector: 'app-dialogues',
  imports: [ActionsGroupeComponent, SwipeAdressesComponent],
  templateUrl: './dialogues.component.html',
  styleUrl: './dialogues.component.css',
})
export class DialoguesComponent {
  readonly vm = inject(CarnetService);
  readonly couleur = couleur;
  private readonly panneau = viewChild<ElementRef<HTMLElement>>('panneau');

  constructor() {
    afterRenderEffect({
      write: () => {
        const ouvert = this.vm.dialogue();
        if (ouvert === 'groupes' || ouvert === 'membres') {
          this.panneau()?.nativeElement.focus();
        }
      },
    });
  }
}
