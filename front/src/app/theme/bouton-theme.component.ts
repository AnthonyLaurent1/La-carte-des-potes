import { Component, inject } from '@angular/core';
import { ThemeService } from '../core/theme.service';

@Component({
  selector: 'app-bouton-theme',
  template: `
    <button
      type="button"
      class="contour bouton-theme"
      aria-label="Mode sombre"
      [attr.aria-pressed]="preferences.theme() === 'sombre'"
      [title]="preferences.theme() === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre'"
      (click)="preferences.basculer()"
    >
      <span class="icone-theme-clair" aria-hidden="true">☾</span>
      <span class="icone-theme-sombre" aria-hidden="true">☀</span>
    </button>
  `,
})
export class BoutonThemeComponent {
  readonly preferences = inject(ThemeService);
}
