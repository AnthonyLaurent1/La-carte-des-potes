import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CarnetService } from './core/carnet.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'carnet.echapper()' },
})
export class App {
  readonly carnet = inject(CarnetService);
}
