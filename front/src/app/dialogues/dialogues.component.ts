import { Component, inject } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { ActionsGroupeComponent } from '../groupes/actions-groupe.component';

@Component({
  selector: 'app-dialogues',
  imports: [ActionsGroupeComponent],
  templateUrl: './dialogues.component.html',
  styleUrl: './dialogues.component.css',
})
export class DialoguesComponent {
  readonly vm = inject(CarnetService);
}
