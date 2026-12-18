import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type {
  CoordonneesDto,
  ResumeAdresseDto,
  UtilisateurPublicDto,
} from '@carte-des-potes/shared';
import { FormsModule } from '@angular/forms';
import type {
  CircleMarker,
  LayerGroup,
  LeafletMouseEvent,
  Map,
  Marker,
  PointExpression,
} from 'leaflet';
import { couleur, initiale, nomType, noteFormatee } from '../core/pastilles';
import {
  RechercheCarteService,
  type LieuCarte,
  type VilleCarte,
} from '../core/recherche-carte.service';

@Component({
  selector: 'app-carte',
  imports: [FormsModule],
  templateUrl: './carte.component.html',
  styleUrl: './carte.component.css',
})
export class CarteComponent {
  readonly active = input(false);
  readonly adresses = input<ResumeAdresseDto[]>([]);
  readonly membres = input<UtilisateurPublicDto[]>([]);
  readonly selection = input<string | null>(null);
  readonly recentrageListe = input<ResumeAdresseDto | null>(null);
  readonly placement = input(false);
  readonly rechercheLieu = input(false);
  readonly lieuxVisibles = input(false);
  readonly lieuChoisi = output<LieuCarte>();
  readonly nouveauRepere = input<CoordonneesDto | null>(null);
  readonly adresseChoisie = output<string>();
  readonly pointChoisi = output<CoordonneesDto>();
  readonly tuilesIndisponibles = signal(false);
  readonly localisationEnCours = signal(false);
  readonly statutPosition = signal('');
  readonly rechercheVilleAffichee = signal(false);
  readonly villes = signal<VilleCarte[]>([]);
  readonly chargementVilles = signal(false);
  readonly messageVilles = signal('');
  readonly chargementLieux = signal(false);
  readonly messageLieux = signal('');
  private readonly rechercheManuelle = signal(false);
  readonly statutOutils = computed(() => {
    if (this.localisationEnCours()) return 'Localisation…';
    if (this.statutPosition()) return this.statutPosition();
    if (!this.lieuxVisibles() || (!this.rechercheLieu() && !this.rechercheManuelle())) return '';
    return this.chargementLieux() ? 'Recherche de lieux…' : this.messageLieux();
  });
  villeSaisie = '';

  private readonly recherche = inject(RechercheCarteService);
  private readonly support = viewChild<ElementRef<HTMLDivElement>>('support');
  private readonly champVille = viewChild<ElementRef<HTMLInputElement>>('champVille');
  private readonly boutonVille = viewChild<ElementRef<HTMLButtonElement>>('boutonVille');
  private readonly destroyRef = inject(DestroyRef);
  private readonly carte = signal<Map | null>(null);
  private leaflet?: typeof import('leaflet');
  private reperes?: LayerGroup;
  private brouillon?: Marker;
  private maPosition?: CircleMarker;
  private reperesLieux?: LayerGroup;
  private readonly lieux = signal<LieuCarte[]>([]);
  private derniereRecherche?: { cle: string; lieux: LieuCarte[] };
  private versionLieux = 0;
  private recentrerSurGroupe = true;
  private versionVue = 0;
  private derniereEmprise = '';
  private dernierRecentrage: ResumeAdresseDto | null = null;
  private detruite = false;
  private redimensionnement?: ResizeObserver;
  private animationRecentrage = 0;

  constructor() {
    effect(() => this.champVille()?.nativeElement.focus());

    effect(() => {
      const support = this.support()?.nativeElement;
      if (this.active() && support && !this.carte()) void this.initialiser(support);
    });

    effect(() => {
      const carte = this.carte();
      const adresses = this.adresses();
      const membres = this.membres();
      const selection = this.selection();
      const point = this.nouveauRepere();
      const placement = this.placement();
      const recentrage = this.recentrageListe();
      if (carte && this.active()) {
        this.dessiner(carte, adresses, membres, selection, point, placement, !!recentrage);
        if (recentrage && recentrage !== this.dernierRecentrage) {
          cancelAnimationFrame(this.animationRecentrage);
          this.animationRecentrage = requestAnimationFrame(() => {
            if (this.recentrageListe() !== recentrage) return;
            carte.invalidateSize({ pan: false });
            this.centrerDepuisListe(carte, recentrage.coordonnees);
          });
        }
        this.dernierRecentrage = recentrage;
      }
    });

    effect(() => {
      const carte = this.carte();
      const visibles = this.lieuxVisibles();
      const localisationEnCours = this.localisationEnCours();
      if (!carte || !this.reperesLieux) return;
      if (!visibles) {
        this.versionLieux++;
        this.chargementLieux.set(false);
        this.rechercheManuelle.set(false);
        this.lieux.set([]);
      } else if (!localisationEnCours) {
        untracked(() => void this.chercherLieux());
      }
    });

    effect(() => {
      const lieux = this.lieux();
      const adresses = this.adresses();
      if (this.carte() && this.reperesLieux) this.dessinerLieux(this.reperesLieux, lieux, adresses);
    });

    this.destroyRef.onDestroy(() => {
      this.detruite = true;
      cancelAnimationFrame(this.animationRecentrage);
      this.redimensionnement?.disconnect();
      this.carte()?.remove();
    });
  }

  localiser() {
    const carte = this.carte();
    const leaflet = this.leaflet;
    if (!carte || !leaflet || this.localisationEnCours()) return;
    this.rechercheVilleAffichee.set(false);
    if (!navigator.geolocation) {
      this.statutPosition.set('Localisation indisponible. Tu peux choisir une ville.');
      return;
    }

    const version = ++this.versionVue;
    this.localisationEnCours.set(true);
    this.statutPosition.set('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (this.detruite) return;
        this.localisationEnCours.set(false);
        if (version !== this.versionVue) return;
        const pos: [number, number] = [coords.latitude, coords.longitude];
        if (this.maPosition) {
          this.maPosition.setLatLng(pos);
        } else {
          this.maPosition = leaflet
            .circleMarker(pos, {
              radius: 8,
              color: '#ffffff',
              weight: 3,
              fillColor: '#2176ed',
              fillOpacity: 1,
            })
            .bindTooltip('Ma position')
            .addTo(carte);
        }

        this.recentrerSurGroupe = false;
        carte.setView(pos, coords.accuracy > 1000 ? 12 : 15, { animate: false });
        this.statutPosition.set('Carte centrée sur ta position.');
      },
      (erreur) => {
        if (this.detruite) return;
        this.localisationEnCours.set(false);
        if (version !== this.versionVue) return;
        this.statutPosition.set(
          erreur.code === erreur.PERMISSION_DENIED
            ? 'Position non autorisée. Tu peux choisir une ville.'
            : 'Position indisponible. Tu peux choisir une ville.',
        );
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  basculerRechercheVille() {
    this.statutPosition.set('');
    this.rechercheVilleAffichee.update((ouverte) => !ouverte);
  }

  fermerRechercheVille(evenement: Event) {
    if (!this.rechercheVilleAffichee()) return;
    evenement.stopPropagation();
    this.rechercheVilleAffichee.set(false);
    this.boutonVille()?.nativeElement.focus();
  }

  async chercherVille() {
    const texte = this.villeSaisie.trim();
    if (texte.length < 2 || this.chargementVilles()) return;
    this.chargementVilles.set(true);
    this.messageVilles.set('');
    this.villes.set([]);
    try {
      const resultats = await this.recherche.villes(texte);
      if (texte !== this.villeSaisie.trim()) return;
      this.villes.set(resultats);
      if (!resultats.length) this.messageVilles.set('Aucune ville trouvée.');
    } catch {
      this.messageVilles.set('La recherche de ville est indisponible.');
    } finally {
      this.chargementVilles.set(false);
    }
  }

  allerDansVille(ville: VilleCarte) {
    this.versionVue++;
    this.recentrerSurGroupe = false;
    this.carte()?.setView([ville.coordonnees.latitude, ville.coordonnees.longitude], 14, {
      animate: false,
    });
    this.rechercheVilleAffichee.set(false);
    this.statutPosition.set('Carte centrée sur ' + ville.nom + '.');
    if (this.localisationEnCours()) this.localisationEnCours.set(false);
    else if (this.lieuxVisibles()) void this.chercherLieux();
  }

  async chercherLieux(manuel = false) {
    const carte = this.carte();
    const leaflet = this.leaflet;
    const reperes = this.reperesLieux;
    if (!carte || !leaflet || !reperes || !this.lieuxVisibles()) return;
    if (manuel) {
      this.rechercheManuelle.set(true);
      this.statutPosition.set('');
      this.rechercheVilleAffichee.set(false);
    }

    const version = ++this.versionLieux;
    const centre = carte.getCenter();
    const rayon = Math.min(
      3,
      Math.max(0.35, centre.distanceTo(carte.getBounds().getNorthEast()) / 1000),
    );
    const cle = [centre.lat.toFixed(3), centre.lng.toFixed(3), rayon.toFixed(1)].join('/');
    const memoire = this.derniereRecherche;
    this.chargementLieux.set(true);
    this.messageLieux.set('');
    try {
      const lieux =
        memoire?.cle === cle
          ? memoire.lieux
          : await this.recherche.etablissements(
              { latitude: centre.lat, longitude: centre.lng },
              rayon,
            );
      if (this.detruite || version !== this.versionLieux) return;

      this.derniereRecherche = { cle, lieux };
      this.lieux.set(lieux);
      this.messageLieux.set(
        lieux.length
          ? 'Choisis un établissement sur la carte.'
          : 'Aucun lieu trouvé ici. Déplace la carte et réessaie.',
      );
    } catch {
      if (!this.detruite && version === this.versionLieux)
        this.messageLieux.set('Recherche indisponible. Réessaie ou saisis l’adresse à la main.');
    } finally {
      if (!this.detruite && version === this.versionLieux) this.chargementLieux.set(false);
    }
  }

  private dessinerLieux(
    reperes: LayerGroup,
    lieux: readonly LieuCarte[],
    adresses: readonly ResumeAdresseDto[],
  ) {
    const leaflet = this.leaflet;
    if (!leaflet) return;

    reperes.clearLayers();
    const identifiants = new Set(adresses.map((adresse) => adresse.osmId).filter(Boolean));
    for (const lieu of lieux) {
      if (identifiants.has(lieu.osmId)) continue;

      const contenu = document.createElement('span');
      contenu.className = 'repere-contenu';
      contenu.textContent = lieu.nom;
      const repere = leaflet
        .marker([lieu.coordonnees.latitude, lieu.coordonnees.longitude], {
          pane: 'lieuxPublics',
          icon: leaflet.divIcon({
            className: 'repere repere-etablissement',
            html: contenu,
            iconSize: undefined,
          }),
          title: lieu.nom,
          alt: lieu.nom,
          riseOnHover: true,
        })
        .on('click', () => this.lieuChoisi.emit(lieu))
        .addTo(reperes);
      repere
        .getElement()
        ?.setAttribute('aria-label', 'Ouvrir ' + lieu.nom + ' · ' + nomType(lieu.type));
    }
  }

  private async initialiser(support: HTMLDivElement) {
    const module = await import('leaflet');
    const leaflet = module.default ?? module;
    if (this.detruite || this.carte() || !this.active()) return;

    this.leaflet = leaflet;
    const carte = leaflet.map(support, { zoomControl: false, trackResize: false }).setView([48.8668, 2.371], 13);
    carte.attributionControl.setPrefix(false);
    leaflet.control.zoom({ position: 'bottomright' }).addTo(carte);
    leaflet
      .tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      })
      .on('tileerror', () => this.tuilesIndisponibles.set(true))
      .on('tileload', () => this.tuilesIndisponibles.set(false))
      .addTo(carte);
    this.reperes = leaflet.layerGroup().addTo(carte);
    carte.createPane('lieuxPublics').style.zIndex = '590';
    this.reperesLieux = leaflet.layerGroup().addTo(carte);
    carte.on('click', ({ latlng }: LeafletMouseEvent) => {
      if (this.placement()) this.pointChoisi.emit({ latitude: latlng.lat, longitude: latlng.lng });
    });
    this.redimensionnement = new ResizeObserver(() => carte.invalidateSize({ pan: false }));
    this.redimensionnement.observe(support);
    this.carte.set(carte);
  }

  private centrerDepuisListe(carte: Map, coordonnees: CoordonneesDto) {
    const { x: largeur } = carte.getSize();
    const panneau = Math.min(356, Math.max(290, largeur * 0.42)) + 14;
    const decalage = this.leaflet!.point(largeur > 700 ? panneau / 2 : 0, 0);
    const zoom = Math.max(carte.getZoom(), 14);
    const point = carte.project([coordonnees.latitude, coordonnees.longitude], zoom);
    const centre = carte.unproject(point.subtract(decalage), zoom);
    const reduireAnimations = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.versionVue++;
    this.recentrerSurGroupe = false;
    carte.flyTo(centre, zoom, { animate: !reduireAnimations, duration: 0.45 });
  }

  private dessiner(
    carte: Map,
    adresses: ResumeAdresseDto[],
    membres: UtilisateurPublicDto[],
    selection: string | null,
    point: CoordonneesDto | null,
    placement: boolean,
    recentrage: boolean,
  ) {
    const leaflet = this.leaflet!;
    const reperes = this.reperes!;
    carte.getContainer().classList.toggle('placement-actif', placement);
    reperes.clearLayers();
    this.brouillon?.remove();
    this.brouillon = undefined;
    const grandEcran = carte.getSize().x > 700;
    const padding: PointExpression = grandEcran ? [370, 68] : [28, 54];
    const margeBasse: PointExpression = grandEcran ? [50, 90] : [44, 44];

    for (const adresse of adresses) {
      const auteur = adresse.recommandation?.auteur ?? adresse.auteurs[0];
      const contenu = document.createElement('span');
      contenu.className = 'repere-contenu';
      if (auteur) {
        const pastille = document.createElement('span');
        pastille.className = 'repere-avatar';
        pastille.style.backgroundColor = couleur(auteur, membres);
        pastille.textContent = initiale(auteur);
        contenu.append(pastille);
      }
      const selectionnee = selection === adresse.id;
      const libelle = document.createElement('span');
      const statut = adresse.nombreAvis ? noteFormatee(adresse.noteMoyenne) : 'À tester';
      libelle.textContent = selectionnee ? `${adresse.nom} · ${statut}` : statut;
      contenu.append(libelle);
      const marqueur = leaflet
        .marker([adresse.coordonnees.latitude, adresse.coordonnees.longitude], {
          icon: leaflet.divIcon({
            className: 'repere ' + (selectionnee ? 'repere-selectionne' : ''),
            html: contenu,
            iconSize: selectionnee ? [174, 34] : [70, 34],
          }),
          title: adresse.nom,
          alt: adresse.nom,
          riseOnHover: true,
          zIndexOffset: selectionnee ? 1000 : 0,
        })
        .on('click', () => this.adresseChoisie.emit(adresse.id))
        .addTo(reperes);
      marqueur.getElement()?.setAttribute('aria-label', adresse.nom);
    }

    const emprise = JSON.stringify(adresses.map(({ coordonnees }) => coordonnees));
    if (adresses.length && emprise !== this.derniereEmprise && !point && !recentrage && this.recentrerSurGroupe) {
      const limites = leaflet.latLngBounds(
        adresses.map(
          ({ coordonnees }) => [coordonnees.latitude, coordonnees.longitude] as [number, number],
        ),
      );
      carte.fitBounds(limites, {
        paddingTopLeft: padding,
        paddingBottomRight: margeBasse,
        maxZoom: 15,
        animate: false,
      });
    }
    this.derniereEmprise = emprise;

    if (point) {
      const coords: [number, number] = [point.latitude, point.longitude];
      this.brouillon = leaflet
        .marker(coords, {
          interactive: false,
          icon: leaflet.divIcon({
            className: 'repere repere-brouillon',
            html: '<span class="repere-contenu">Ici</span>',
            iconSize: [58, 34],
          }),
        })
        .addTo(carte);
      carte.panInside(coords, {
        paddingTopLeft: padding,
        paddingBottomRight: margeBasse,
        animate: false,
      });
    } else if (!recentrage) {
      const lieu = adresses.find((adresse) => adresse.id === selection);
      if (lieu) {
        carte.panInside([lieu.coordonnees.latitude, lieu.coordonnees.longitude], {
          paddingTopLeft: padding,
          paddingBottomRight: margeBasse,
          animate: false,
        });
      }
    }
  }
}
