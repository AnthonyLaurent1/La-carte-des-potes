import { Component, inject } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { FormsModule } from '@angular/forms';
import { couleur } from '../core/pastilles';

@Component({
  selector: 'app-actions-groupe',
  imports: [FormsModule],
  templateUrl: './actions-groupe.component.html',
  styleUrl: './actions-groupe.component.css',
})
export class ActionsGroupeComponent {
  readonly vm = inject(CarnetService);
  readonly couleur = couleur;
}
