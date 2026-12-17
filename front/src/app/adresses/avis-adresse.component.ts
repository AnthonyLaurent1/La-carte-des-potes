import { Component, inject } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-avis-adresse',
  imports: [FormsModule],
  templateUrl: './avis-adresse.component.html',
  styleUrl: './avis-adresse.component.css',
})
export class AvisAdresseComponent {
  readonly vm = inject(CarnetService);
}
