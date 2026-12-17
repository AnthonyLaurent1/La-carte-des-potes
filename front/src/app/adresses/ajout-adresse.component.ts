import { Component, inject, signal } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-ajout-adresse',
  imports: [FormsModule],
  templateUrl: './ajout-adresse.component.html',
  styleUrl: './ajout-adresse.component.css',
})
export class AjoutAdresseComponent {
  readonly vm = inject(CarnetService);
  readonly aTester = signal(false);
}
