import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CarnetService } from './core/carnet.service';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'carnet.echapper()' },
})
export class App {
  readonly carnet = inject(CarnetService);

  constructor() {
    inject(ThemeService);
  }
}
