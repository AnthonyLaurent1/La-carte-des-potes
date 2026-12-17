import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

type Theme = 'clair' | 'sombre';
const CLE_THEME = 'carte-des-potes.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly fenetre = this.document.defaultView;
  private readonly systeme = this.fenetre?.matchMedia?.('(prefers-color-scheme: dark)');
  private choix?: Theme;
  private readonly themeActuel = signal<Theme>('clair');
  readonly theme = this.themeActuel.asReadonly();

  constructor() {
    try {
      const sauvegarde = this.fenetre?.localStorage.getItem(CLE_THEME);
      if (sauvegarde === 'clair' || sauvegarde === 'sombre') this.choix = sauvegarde;
    } catch {
      // Le thème reste utilisable lorsque le navigateur bloque le stockage.
    }

    const suivreSysteme = () => this.appliquer(this.choix ?? (this.systeme?.matches ? 'sombre' : 'clair'));
    suivreSysteme();
    this.systeme?.addEventListener('change', suivreSysteme);
    inject(DestroyRef).onDestroy(() => this.systeme?.removeEventListener('change', suivreSysteme));
  }

  basculer() {
    const actuel = this.choix ?? this.themeActuel();
    const theme = actuel === 'sombre' ? 'clair' : 'sombre';
    this.choix = theme;
    const reduireAnimations = this.fenetre?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (this.document.startViewTransition && !reduireAnimations) {
      this.document.startViewTransition(() => this.appliquer(this.choix ?? theme));
    } else {
      this.appliquer(theme);
    }
    try {
      this.fenetre?.localStorage.setItem(CLE_THEME, theme);
    } catch {
      // Le choix reste actif pour la session en cours.
    }
  }

  private appliquer(theme: Theme) {
    this.themeActuel.set(theme);
    this.document.documentElement.dataset['theme'] = theme;
  }
}
