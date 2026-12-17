import { Component, inject } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-edition-adresse',
  imports: [FormsModule],
  templateUrl: './edition-adresse.component.html',
  styleUrl: './edition-adresse.component.css',
})
export class EditionAdresseComponent {
  readonly vm = inject(CarnetService);
}
