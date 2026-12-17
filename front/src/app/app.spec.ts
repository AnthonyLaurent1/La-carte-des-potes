import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('Navigation de La Carte des potes', () => {
  beforeEach(() => {
    sessionStorage.removeItem('carte-des-potes.session');
    localStorage.removeItem('carte-des-potes.theme');
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter(routes)] });
  });

  it('affiche l’accueil', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'La Carte des potes',
    );
  });

  afterEach(() => {
    localStorage.removeItem('carte-des-potes.theme');
    delete document.documentElement.dataset['theme'];
  });

  it('bascule le thème et le mémorise', async () => {
    localStorage.setItem('carte-des-potes.theme', 'sombre');
    const harness = await RouterTestingHarness.create('/');
    const bouton = harness.routeNativeElement?.querySelector<HTMLButtonElement>(
      'button[aria-label="Mode sombre"]',
    );
    expect(bouton?.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.dataset['theme']).toBe('sombre');

    bouton?.click();
    harness.detectChanges();

    expect(bouton?.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.dataset['theme']).toBe('clair');
    expect(localStorage.getItem('carte-des-potes.theme')).toBe('clair');
  });

  it('réserve la carte du groupe aux utilisateurs connectés', async () => {
    await RouterTestingHarness.create('/groupes/00000000-0000-4000-8000-000000000001');
    expect(TestBed.inject(Router).url).toBe('/connexion');
  });
});
