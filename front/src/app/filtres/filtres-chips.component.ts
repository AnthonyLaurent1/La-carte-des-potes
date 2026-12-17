import { Component, inject } from '@angular/core';
import { CarnetService } from '../core/carnet.service';

@Component({
  selector: 'app-filtres-chips',
  imports: [],
  templateUrl: './filtres-chips.component.html',
  styleUrl: './filtres-chips.component.css',
})
export class FiltresChipsComponent {
  readonly vm = inject(CarnetService);
}
