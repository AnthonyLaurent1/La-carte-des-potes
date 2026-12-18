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
import type { Map as MapLibre } from 'maplibre-gl';
import type {
  CircleMarker,
  LayerGroup,
  LeafletMouseEvent,
  Map,
  Marker,
  PointExpression,
} from 'leaflet';
import { regrouperReperesVisibles } from './reperes-visibles';
import { ThemeService } from '../core/theme.service';
import { couleur, initiale, nomType, noteFormatee } from '../core/pastilles';
import {
  RechercheCarteService,
  type LieuCarte,
  type VilleCarte,
} from '../core/recherche-carte.service';

const STYLES_CARTE = {
  clair: 'https://tiles.openfreemap.org/styles/liberty',
  sombre: 'https://tiles.openfreemap.org/styles/dark',
};
const ATTRIBUTION_OPENFREEMAP =
  '<a href="https://openfreemap.org/">OpenFreeMap</a> · ' +
  '© <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · ' +
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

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
  readonly resultatsLieuxVisibles = computed(() => this.lieux().length > 0);
  readonly statutOutils = computed(() => {
    if (this.localisationEnCours()) return 'Localisation…';
    if (this.statutPosition()) return this.statutPosition();
    if (!this.lieuxVisibles()) return '';
    return this.chargementLieux() ? 'Recherche de lieux…' : this.messageLieux();
  });
  villeSaisie = '';

  private readonly recherche = inject(RechercheCarteService);
  private readonly theme = inject(ThemeService);
  private readonly fondVectoriel = signal<MapLibre | null>(null);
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
  private listeLieux?: import('leaflet').Popup;
  private derniereRecherche?: { cle: string; lieux: LieuCarte[] };
  private versionLieux = 0;
  private recentrerSurGroupe = true;
  private versionVue = 0;
  private derniereEmprise = '';
  private dernierRecentrage: ResumeAdresseDto | null = null;
  private detruite = false;
  private redimensionnement?: ResizeObserver;
  private animationRecentrage = 0;
  private delaiFond?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => this.champVille()?.nativeElement.focus());
    effect(() => this.fondVectoriel()?.setStyle(STYLES_CARTE[this.theme.theme()], { diff: false }));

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
      const ajout = this.rechercheLieu();
      if (!carte) return;
      untracked(() => {
        this.masquerLieux();
        if (visibles && ajout) void this.chercherLieux();
      });
    });

    effect(() => {
      this.dessinerLieux();
    });

    this.destroyRef.onDestroy(() => {
      this.detruite = true;
      cancelAnimationFrame(this.animationRecentrage);
      clearTimeout(this.delaiFond);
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
        this.actualiserApresRecentrage();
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
    this.actualiserApresRecentrage();
  }

  private actualiserApresRecentrage() {
    this.masquerLieux();
    if (this.rechercheLieu()) void this.chercherLieux();
  }

  masquerLieux() {
    this.versionLieux++;
    this.listeLieux?.remove();
    this.chargementLieux.set(false);
    this.messageLieux.set('');
    if (this.lieux().length) this.lieux.set([]);
  }

  async chercherLieux(manuel = false) {
    const carte = this.carte();
    const leaflet = this.leaflet;
    const reperes = this.reperesLieux;
    if (!carte || !leaflet || !reperes || !this.lieuxVisibles() || this.chargementLieux()) return;
    if (manuel) {
      this.listeLieux?.remove();
      this.statutPosition.set('');
      this.rechercheVilleAffichee.set(false);
    }

    const version = ++this.versionLieux;
    const taille = carte.getSize();
    const gauche = taille.x > 700 && !this.rechercheLieu()
      ? Math.min(356, Math.max(290, taille.x * 0.42)) + 14 : 0;
    const centre = carte.containerPointToLatLng([(taille.x + gauche) / 2, taille.y / 2]);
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
      this.messageLieux.set(lieux.length ? '' : 'Aucun lieu trouvé ici. Déplace la carte et réessaie.');
    } catch {
      if (!this.detruite && version === this.versionLieux)
        this.messageLieux.set('Recherche indisponible. Réessaie ou saisis l’adresse à la main.');
    } finally {
      if (!this.detruite && version === this.versionLieux) this.chargementLieux.set(false);
    }
  }

  private dessinerLieux() {
    const carte = this.carte();
    const leaflet = this.leaflet;
    const reperes = this.reperesLieux;
    const lieux = this.lieux();
    if (!carte || !leaflet || !reperes || (!lieux.length && !reperes.getLayers().length)) return;
    reperes.clearLayers();
    const identifiants = new Set(this.adresses().map((adresse) => adresse.osmId));
    const points = [];
    for (const lieu of lieux) {
      if (identifiants.has(lieu.osmId)) continue;
      const { x, y } = carte.latLngToContainerPoint([lieu.coordonnees.latitude, lieu.coordonnees.longitude]);
      points.push({ valeur: lieu, x, y });
    }
    const { x: largeur, y: hauteur } = carte.getSize();
    const gauche = largeur > 700 && !this.rechercheLieu()
      ? Math.min(356, Math.max(290, largeur * 0.42)) + 14 : 0;
    for (const groupe of regrouperReperesVisibles(points, largeur, hauteur, gauche).values()) {
      const { valeur: lieu } = groupe[0]!;
      const multiple = groupe.length > 1;
      const limites = leaflet.latLngBounds(groupe.map(({ valeur: { coordonnees } }) =>
        [coordonnees.latitude, coordonnees.longitude] as [number, number],
      ));
      const centre = limites.getCenter();
      const nom = multiple ? `${groupe.length} lieux` : `${lieu.nom} · ${nomType(lieu.type)}`;
      const etiquette = document.createElement('span');
      etiquette.textContent = multiple ? String(groupe.length) : '';
      const repere = leaflet
        .marker(centre, {
          pane: 'lieuxPublics',
          icon: leaflet.divIcon({
            className: 'repere ' + (multiple ? 'repere-grappe' : 'repere-etablissement'),
            html: etiquette,
            iconSize: multiple ? [36, 36] : [28, 28],
          }),
          alt: nom,
          autoPanOnFocus: false,
          riseOnHover: true,
        })
        .addTo(reperes);
      repere.getElement()?.setAttribute('aria-label', multiple ? `Afficher ${nom}` : `Ouvrir ${nom}`);
      if (multiple) {
        repere.on('click', () => {
          if (carte.getZoom() < 18 && !limites.getSouthWest().equals(limites.getNorthEast())) {
            carte.setView(centre, Math.min(18, carte.getZoom() + 2));
          } else {
            this.ouvrirListeLieux(carte, centre, groupe.map(({ valeur }) => valeur));
          }
        });
      } else {
        const titre = document.createElement('span');
        titre.textContent = nom;
        repere.bindTooltip(titre, { direction: 'top', offset: [0, -8] });
        repere.on('click', () => this.lieuChoisi.emit(lieu));
      }
    }
  }

  private ouvrirListeLieux(carte: Map, centre: import('leaflet').LatLng, lieux: LieuCarte[]) {
    const contenu = document.createElement('div');
    contenu.className = 'liste-lieux-carte';
    for (const lieu of lieux) {
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.textContent = `${lieu.nom} · ${nomType(lieu.type)}`;
      bouton.addEventListener('click', () => {
        this.listeLieux?.remove();
        this.lieuChoisi.emit(lieu);
      });
      contenu.append(bouton);
    }
    this.listeLieux = this.leaflet!.popup({ className: 'popup-lieux-carte', maxWidth: 230, maxHeight: 165 })
      .setLatLng(centre).setContent(contenu).openOn(carte);
    contenu.querySelector('button')?.focus({ preventScroll: true });
  }

  private async initialiser(support: HTMLDivElement) {
    const module = await import('leaflet');
    const leaflet = module.default ?? module;
    if (this.detruite || this.carte() || !this.active()) return;

    this.leaflet = leaflet;
    const carte = leaflet.map(support, {
      zoomControl: false,
      trackResize: false,
      maxZoom: 19,
    }).setView([48.8668, 2.371], 13);
    carte.attributionControl.setPrefix(false);
    leaflet.control.zoom({ position: 'bottomright' }).addTo(carte);
    this.reperes = leaflet.layerGroup().addTo(carte);
    carte.createPane('lieuxPublics').style.zIndex = '590';
    this.reperesLieux = leaflet.layerGroup().addTo(carte);
    carte.on('moveend', () => this.dessinerLieux());
    carte.on('click', ({ latlng }: LeafletMouseEvent) => {
      if (this.placement()) this.pointChoisi.emit({ latitude: latlng.lat, longitude: latlng.lng });
    });
    this.redimensionnement = new ResizeObserver(() => carte.invalidateSize({ pan: false }));
    this.redimensionnement.observe(support);
    this.carte.set(carte);
    void this.installerFond(carte, leaflet);
  }

  private async installerFond(carte: Map, leaflet: typeof import('leaflet')) {
    let couche: import('leaflet').MaplibreGL | undefined;
    let enSecours = false;
    const secours = () => {
      if (this.detruite || enSecours) return;
      enSecours = true;
      clearTimeout(this.delaiFond);
      if (couche) {
        this.fondVectoriel.set(null);
        couche.remove();
        couche = undefined;
        carte.attributionControl.removeAttribution(ATTRIBUTION_OPENFREEMAP);
      }
      leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'fond-carte-secours',
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      })
        .on('tileerror', () => this.tuilesIndisponibles.set(true))
        .on('tileload', () => this.tuilesIndisponibles.set(false))
        .addTo(carte);
    };

    try {
      const contexte = document.createElement('canvas').getContext('webgl2');
      if (!contexte) {
        secours();
        return;
      }
      contexte.getExtension('WEBGL_lose_context')?.loseContext();
      const [{ maplibreGL }, { setWorkerUrl }, { default: workerUrl }] = await Promise.all([
        import('@maplibre/maplibre-gl-leaflet'),
        import('maplibre-gl'),
        // TypeScript ne résout pas le type de l’URL produite par le loader Angular.
        // @ts-expect-error Le worker est émis comme un fichier, pas importé comme un module.
        import('maplibre-gl/dist/maplibre-gl-worker.mjs', { with: { loader: 'file' } }),
      ]);
      if (this.detruite) return;
      setWorkerUrl(new URL(workerUrl, document.baseURI).href);
      const options = { attributionControl: false as const, interactive: false, padding: 0.05 };
      couche = maplibreGL(options);
      couche.addTo(carte);
      carte.attributionControl.addAttribution(ATTRIBUTION_OPENFREEMAP);
      const fond = couche.getMaplibreMap();
      this.delaiFond = setTimeout(secours, 15_000);
      fond.once('load', () => clearTimeout(this.delaiFond));
      fond.once('webglcontextlost', secours);
      this.fondVectoriel.set(fond);
    } catch {
      // Leaflet peut avoir attaché le conteneur avant l’échec du constructeur WebGL.
      if (couche && !couche.getMaplibreMap()) {
        const conteneur = couche.getContainer();
        couche.onRemove = function () {
          conteneur?.remove();
          return this;
        };
      }
      secours();
    }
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
            iconSize: selectionnee ? [152, 29] : [60, 28],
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
