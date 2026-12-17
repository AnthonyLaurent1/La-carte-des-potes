import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('Navigation de La Carte des potes', () => {
  beforeEach(() => {
    sessionStorage.removeItem('carte-des-potes.session');
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter(routes)] });
  });

  it('affiche l’accueil', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'La Carte des potes',
    );
  });

  it('réserve la carte du groupe aux utilisateurs connectés', async () => {
    await RouterTestingHarness.create('/groupes/00000000-0000-4000-8000-000000000001');
    expect(TestBed.inject(Router).url).toBe('/connexion');
  });
});
