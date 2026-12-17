import { Component, inject } from '@angular/core';
import { CarnetService } from '../core/carnet.service';

@Component({
  selector: 'app-fiche-adresse',
  imports: [],
  templateUrl: './fiche-adresse.component.html',
  styleUrl: './fiche-adresse.component.css',
})
export class FicheAdresseComponent {
  readonly vm = inject(CarnetService);
}
