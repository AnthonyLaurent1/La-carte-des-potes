import { Component, inject } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { FiltresChipsComponent } from '../filtres/filtres-chips.component';

@Component({
  selector: 'app-liste-adresses',
  imports: [FiltresChipsComponent],
  templateUrl: './liste-adresses.component.html',
  styleUrl: './liste-adresses.component.css',
})
export class ListeAdressesComponent {
  readonly vm = inject(CarnetService);
}
