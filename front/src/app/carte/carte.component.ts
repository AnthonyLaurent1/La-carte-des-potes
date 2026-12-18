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
import type { Map as MapLibre, TransformStyleFunction } from 'maplibre-gl';
import type {
  CircleMarker,
  LayerGroup,
  LeafletMouseEvent,
  Map as CarteLeaflet,
  Marker,
  PointExpression,
} from 'leaflet';
import { regrouperReperesVisibles } from './reperes-visibles';
import { lireLieuVectoriel } from './lieux-vectoriels';
import { ThemeService } from '../core/theme.service';
import { couleur, initiale, nomType, noteFormatee } from '../core/pastilles';
import {
  RechercheCarteService,
  type LieuCarte,
  type VilleCarte,
} from '../core/recherche-carte.service';

const STYLES_CARTE = {
  clair: 'https://tiles.openfreemap.org/styles/liberty',
  sombre: 'https://tiles.openfreemap.org/styles/fiord',
};
const COULEURS_RUES_FIORD = new Map([
  ['highway_minor', '#68758d'],
  ['highway_major_inner', '#8291ab'],
  ['highway_major_subtle', '#65748e'],
]);
const LIBELLES_FIORD = new Map([
  ['highway_name_other', '#e3eaf5'],
  ['place_suburb', '#d2e8f4'],
  ['water_name', '#b8d5f1'],
]);
const rendreFiordLisible: TransformStyleFunction = (_ancien, style) => ({
  ...style,
  layers: style.layers.map((couche) => {
    const rue = COULEURS_RUES_FIORD.get(couche.id);
    if (couche.type === 'line' && rue) {
      return { ...couche, paint: { ...couche.paint, 'line-color': rue } };
    }
    const libelle = LIBELLES_FIORD.get(couche.id);
    if (couche.type === 'symbol' && libelle) {
      return {
        ...couche,
        layout: { ...couche.layout, 'text-size': 12 },
        paint: { ...couche.paint, 'text-color': libelle, 'text-halo-color': '#28344a' },
      };
    }
    return couche;
  }),
});
const CLE_VUE_CARTE = 'carte-des-potes.vue-carte';
const ZOOM_RECHERCHE = 15;
const ZOOM_MIN_SUIVI_LIEUX = 14;
const DELAI_SUIVI_LIEUX = 450;
type SuiviLieux = 'pret' | 'actif' | 'masque';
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
  private readonly suiviLieux = signal<SuiviLieux>('pret');
  readonly suiviLieuxActif = computed(() => this.suiviLieux() === 'actif');
  readonly statutOutils = computed(() => {
    if (this.lieuxVisibles() && this.chargementLieux()) return 'Recherche de lieux…';
    if (this.lieuxVisibles() && this.messageLieux()) return this.messageLieux();
    if (this.localisationEnCours()) return 'Localisation…';
    return this.statutPosition();
  });
  villeSaisie = '';

  private readonly recherche = inject(RechercheCarteService);
  private readonly theme = inject(ThemeService);
  private readonly fondVectoriel = signal<MapLibre | null>(null);
  private readonly support = viewChild<ElementRef<HTMLDivElement>>('support');
  private readonly champVille = viewChild<ElementRef<HTMLInputElement>>('champVille');
  private readonly boutonVille = viewChild<ElementRef<HTMLButtonElement>>('boutonVille');
  private readonly destroyRef = inject(DestroyRef);
  private readonly carte = signal<CarteLeaflet | null>(null);
  private leaflet?: typeof import('leaflet');
  private reperes?: LayerGroup;
  private brouillon?: Marker;
  private maPosition?: CircleMarker;
  private reperesLieux?: LayerGroup;
  private readonly lieux = signal<LieuCarte[]>([]);
  private listeLieux?: import('leaflet').Popup;
  private derniereRecherche?: { cle: string; lieux: LieuCarte[] };
  private rechercheLieuxEnCours?: AbortController;
  private delaiRechercheLieux?: ReturnType<typeof setTimeout>;
  private recentrerSurGroupe = true;
  private versionVue = 0;
  private versionLocalisation = 0;
  private rechercheApresLocalisation = false;
  private derniereEmprise = '';
  private dernierRecentrage: ResumeAdresseDto | null = null;
  private detruite = false;
  private redimensionnement?: ResizeObserver;
  private animationRecentrage = 0;
  private delaiFond?: ReturnType<typeof setTimeout>;
  private installationFond?: Promise<void>;

  constructor() {
    effect(() => this.champVille()?.nativeElement.focus());
    effect(() => {
      const theme = this.theme.theme();
      this.fondVectoriel()?.setStyle(STYLES_CARTE[theme], {
        diff: false,
        transformStyle: theme === 'sombre' ? rendreFiordLisible : undefined,
      });
    });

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
        this.effacerLieux();
        if (visibles && ajout) void this.chercherLieux();
      });
    });

    effect(() => {
      this.dessinerLieux();
    });

    this.destroyRef.onDestroy(() => {
      this.detruite = true;
      this.annulerRechercheLieux();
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
    const demande = ++this.versionLocalisation;
    this.localisationEnCours.set(true);
    this.statutPosition.set('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (this.detruite || demande !== this.versionLocalisation) return;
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
        carte.setView(pos, coords.accuracy > 1000 ? 13 : 15, { animate: false });
        this.memoriserVue(carte);
        this.statutPosition.set('Carte centrée sur ta position.');
        this.actualiserApresRecentrage();
      },
      (erreur) => {
        if (this.detruite || demande !== this.versionLocalisation) return;
        this.localisationEnCours.set(false);
        this.rechercheApresLocalisation = false;
        if (version !== this.versionVue) return;
        this.statutPosition.set(
          erreur.code === erreur.PERMISSION_DENIED
            ? 'Position non autorisée. Tu peux choisir une ville.'
            : 'Position indisponible. Tu peux choisir une ville.',
        );
      },
      { timeout: 7000, maximumAge: 120000 },
    );
  }

  basculerRechercheVille() {
    this.statutPosition.set('');
    if (!this.rechercheVilleAffichee()) this.versionVue++;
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
      if (texte === this.villeSaisie.trim()) {
        this.messageVilles.set('La recherche de ville est indisponible. Réessaie dans un instant.');
      }
    } finally {
      this.chargementVilles.set(false);
    }
  }

  allerDansVille(ville: VilleCarte) {
    this.versionVue++;
    this.recentrerSurGroupe = false;
    const carte = this.carte();
    if (carte) {
      const centre = carte.project([ville.coordonnees.latitude, ville.coordonnees.longitude], ZOOM_RECHERCHE)
        .subtract([this.margePanneau(carte.getSize().x) / 2, 0]);
      carte.setView(carte.unproject(centre, ZOOM_RECHERCHE), ZOOM_RECHERCHE, {
        animate: false,
      });
      this.memoriserVue(carte);
    }
    this.rechercheVilleAffichee.set(false);
    this.statutPosition.set('Carte centrée sur ' + ville.nom + '.');
    if (this.localisationEnCours()) this.localisationEnCours.set(false);
    this.actualiserApresRecentrage(true);
  }

  private actualiserApresRecentrage(rechercher = false) {
    const actualiser = rechercher || this.rechercheApresLocalisation || this.rechercheLieu() || this.suiviLieuxActif();
    this.effacerLieux();
    if (actualiser) void this.chercherLieux();
  }

  masquerLieux() {
    this.suiviLieux.set('masque');
    this.effacerLieux();
  }

  private annulerRechercheLieux() {
    clearTimeout(this.delaiRechercheLieux);
    this.rechercheLieuxEnCours?.abort();
    this.rechercheLieuxEnCours = undefined;
    this.chargementLieux.set(false);
  }

  private effacerLieux() {
    this.annulerRechercheLieux();
    this.rechercheApresLocalisation = false;
    this.listeLieux?.remove();
    this.messageLieux.set('');
    if (this.lieux().length) this.lieux.set([]);
  }

  async chercherLieux(mode: 'manuel' | 'recentrage' | 'deplacement' = 'recentrage') {
    const carte = this.carte();
    const leaflet = this.leaflet;
    const reperes = this.reperesLieux;
    if (!carte || !leaflet || !reperes || !this.lieuxVisibles() || this.placement()) return;
    this.suiviLieux.set('actif');
    this.annulerRechercheLieux();
    if (mode === 'manuel') {
      this.listeLieux?.remove();
      this.statutPosition.set('');
      this.rechercheVilleAffichee.set(false);
    }
    if (carte.getZoom() < 12) {
      this.rechercheApresLocalisation = this.localisationEnCours();
      this.messageLieux.set(this.rechercheApresLocalisation ? '' : 'Zoome sur un quartier ou recherche une ville.');
      return;
    }

    const taille = carte.getSize();
    const gauche = this.margePanneau(taille.x);
    const centreVisible = carte.containerPointToLatLng([(taille.x + gauche) / 2, taille.y / 2]);
    if (mode !== 'deplacement' && carte.getZoom() < ZOOM_RECHERCHE) {
      const centreCarte = carte.project(centreVisible, ZOOM_RECHERCHE).subtract([gauche / 2, 0]);
      this.recentrerSurGroupe = false;
      carte.setView(carte.unproject(centreCarte, ZOOM_RECHERCHE), ZOOM_RECHERCHE, { animate: false });
    }
    // Un zoom déclenché par cette recherche peut avoir programmé sa propre relance.
    clearTimeout(this.delaiRechercheLieux);
    const controleur = new AbortController();
    this.rechercheLieuxEnCours = controleur;
    const { signal } = controleur;
    const centre = centreVisible.wrap();
    const rayon = Math.min(
      3,
      Math.max(0.35, centre.distanceTo(carte.getBounds().getNorthEast()) / 1000),
    );
    const cle = [centre.lat.toFixed(4), centre.lng.toFixed(4), carte.getZoom(), taille.x, taille.y, gauche].join('/');
    const memoire = this.derniereRecherche;
    this.chargementLieux.set(true);
    this.messageLieux.set('');
    if (mode !== 'deplacement') this.lieux.set([]);
    try {
      const lieux =
        memoire?.cle === cle
          ? memoire.lieux
          : await this.rechercherSurCarte(
              carte, signal, { latitude: centre.lat, longitude: centre.lng }, rayon, mode === 'deplacement',
            );
      if (signal.aborted) return;

      if (lieux.length) this.derniereRecherche = { cle, lieux };
      this.lieux.set(lieux);
      this.messageLieux.set(lieux.length ? '' : 'Aucun lieu trouvé ici. Déplace la carte et réessaie.');
    } catch {
      if (!signal.aborted)
        this.messageLieux.set('Recherche indisponible. Réessaie ou saisis l’adresse à la main.');
    } finally {
      if (this.rechercheLieuxEnCours === controleur) {
        this.rechercheLieuxEnCours = undefined;
        this.chargementLieux.set(false);
      }
    }
  }

  private async rechercherSurCarte(
    carte: CarteLeaflet, signal: AbortSignal, centre: CoordonneesDto, rayon: number, apresDeplacement: boolean,
  ) {
    if (!this.fondVectoriel()) await this.installationFond;
    if (signal.aborted) return [];
    const fond = this.fondVectoriel();
    if (fond) {
      if (!fond.getSource('openmaptiles') || !fond.isSourceLoaded('openmaptiles') || !fond.areTilesLoaded()) {
        await new Promise<void>((resolve) => {
          const fin = () => {
            clearTimeout(delai);
            fond.off('idle', fin);
            signal.removeEventListener('abort', fin);
            resolve();
          };
          const delai = setTimeout(fin, 2200);
          fond.once('idle', fin);
          signal.addEventListener('abort', fin, { once: true });
        });
      }
      if (signal.aborted) return [];
      const lieux = this.lieuxDuFond(carte);
      // Pendant le suivi, réutilise les tuiles pour éviter une requête externe à chaque arrêt.
      if (lieux.length || apresDeplacement) return lieux;
    }
    try {
      const lieux = await this.recherche.etablissements(centre, rayon, signal);
      return lieux.length || signal.aborted ? lieux : this.lieuxDuFond(carte);
    } catch (erreur) {
      if (signal.aborted) return [];
      const lieux = this.lieuxDuFond(carte);
      if (lieux.length) return lieux;
      throw erreur;
    }
  }

  private planifierRechercheLieux(carte: CarteLeaflet) {
    clearTimeout(this.delaiRechercheLieux);
    if (!this.suiviLieuxActif() || !this.lieuxVisibles() || this.placement() ||
        getComputedStyle(carte.getContainer()).visibility === 'hidden') {
      this.dessinerLieux();
      return;
    }
    if (carte.getZoom() < ZOOM_MIN_SUIVI_LIEUX) {
      if (this.lieux().length) this.lieux.set([]);
      this.messageLieux.set('Zoome sur un quartier pour afficher les lieux.');
      return;
    }
    this.delaiRechercheLieux = setTimeout(() => {
      if (this.suiviLieuxActif() && getComputedStyle(carte.getContainer()).visibility !== 'hidden') {
        void this.chercherLieux('deplacement');
      }
    }, DELAI_SUIVI_LIEUX);
  }

  private lieuxDuFond(carte: CarteLeaflet): LieuCarte[] {
    const fond = this.fondVectoriel();
    if (!fond?.getSource('openmaptiles')) return [];
    const { x, y } = carte.getSize();
    const { haut, bas } = this.margesVerticales(carte);
    const coinHaut = carte.containerPointToLatLng([this.margePanneau(x) + 14, haut + 14]);
    const coinBas = carte.containerPointToLatLng([x - 14, y - bas - 14]);
    const limites = this.leaflet!.latLngBounds(coinHaut, coinBas);
    const lieux = new Map<string, LieuCarte>();
    for (const feature of fond.querySourceFeatures('openmaptiles', { sourceLayer: 'poi' })) {
      const lieu = lireLieuVectoriel(feature);
      if (lieu && limites.contains([lieu.coordonnees.latitude, lieu.coordonnees.longitude])) {
        lieux.set(lieu.osmId, lieu);
      }
    }
    return [...lieux.values()];
  }

  private margesVerticales(carte: CarteLeaflet) {
    const styles = getComputedStyle(carte.getContainer());
    return {
      haut: Number.parseFloat(styles.getPropertyValue('--carte-menu-haut')) || 0,
      bas: Number.parseFloat(styles.getPropertyValue('--carte-menu-bas')) || 0,
    };
  }

  private margePanneau(largeur: number) {
    return largeur > 700 && !this.rechercheLieu() ? Math.min(356, Math.max(290, largeur * 0.42)) + 14 : 0;
  }

  private dessinerLieux() {
    const carte = this.carte();
    const leaflet = this.leaflet;
    const reperes = this.reperesLieux;
    const lieux = this.lieux();
    if (!carte || !leaflet || !reperes || (!lieux.length && !reperes.getLayers().length)) return;
    reperes.clearLayers();
    const identifiants = new Set(this.adresses().map((adresse) => adresse.osmId));
    const { haut, bas } = this.margesVerticales(carte);
    const points = [];
    for (const lieu of lieux) {
      if (identifiants.has(lieu.osmId)) continue;
      const { x, y } = carte.latLngToContainerPoint([lieu.coordonnees.latitude, lieu.coordonnees.longitude]);
      points.push({ valeur: lieu, x, y: y - haut });
    }
    const { x: largeur, y: hauteur } = carte.getSize();
    const groupes = regrouperReperesVisibles(points, largeur, hauteur - haut - bas, this.margePanneau(largeur));
    if (lieux.length) this.messageLieux.set(groupes.size ? '' : 'Aucun lieu à afficher dans ce cadre. Relance la recherche ici.');
    for (const groupe of groupes.values()) {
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

  private ouvrirListeLieux(carte: CarteLeaflet, centre: import('leaflet').LatLng, lieux: LieuCarte[]) {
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
    const vue = this.lireVue();
    this.recentrerSurGroupe = !vue;
    const carte = leaflet.map(support, {
      zoomControl: false,
      trackResize: false,
      maxZoom: 19,
    }).setView(vue ? [vue[0], vue[1]] : [46.6, 2.4], vue?.[2] ?? 6);
    carte.attributionControl.setPrefix(false);
    leaflet.control.zoom({ position: 'bottomright' }).addTo(carte);
    this.reperes = leaflet.layerGroup().addTo(carte);
    carte.createPane('lieuxPublics').style.zIndex = '590';
    this.reperesLieux = leaflet.layerGroup().addTo(carte);
    carte.on('movestart', () => this.annulerRechercheLieux());
    carte.on('moveend', () => this.planifierRechercheLieux(carte));
    carte.on('dragstart', () => {
      this.versionVue++;
      this.recentrerSurGroupe = false;
      if (this.lieuxVisibles() && !this.placement() && this.suiviLieux() === 'pret') {
        this.suiviLieux.set('actif');
      }
    });
    carte.on('dragend zoomend', () => this.memoriserVue(carte));
    carte.on('click', ({ latlng }: LeafletMouseEvent) => {
      if (this.placement()) this.pointChoisi.emit({ latitude: latlng.lat, longitude: latlng.lng });
    });
    this.redimensionnement = new ResizeObserver(() => carte.invalidateSize());
    this.redimensionnement.observe(support);
    this.carte.set(carte);
    this.installationFond = this.installerFond(carte, leaflet);
    this.localiser();
  }

  private lireVue(): [number, number, number] | null {
    try {
      const vue: unknown = JSON.parse(localStorage.getItem(CLE_VUE_CARTE) ?? 'null');
      if (!Array.isArray(vue) || vue.length !== 3 || !vue.every(Number.isFinite)) return null;
      const [lat, lng, zoom] = vue;
      return Math.abs(lat) <= 85 && Math.abs(lng) <= 180 && zoom >= 10 && zoom <= 19
        ? [lat, lng, zoom] : null;
    } catch {
      return null;
    }
  }

  private memoriserVue(carte: CarteLeaflet) {
    const zoom = carte.getZoom();
    if (zoom < 10) return;
    const { lat, lng } = carte.getCenter().wrap();
    try {
      localStorage.setItem(CLE_VUE_CARTE, JSON.stringify([lat, lng, zoom]));
    } catch {
      // La carte reste utilisable quand le stockage est bloqué.
    }
  }

  private async installerFond(carte: CarteLeaflet, leaflet: typeof import('leaflet')) {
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

  private centrerDepuisListe(carte: CarteLeaflet, coordonnees: CoordonneesDto) {
    const { x: largeur } = carte.getSize();
    const { haut, bas } = this.margesVerticales(carte);
    const decalage = this.leaflet!.point(this.margePanneau(largeur) / 2, (haut - bas) / 2);
    const zoom = Math.max(carte.getZoom(), 14);
    const point = carte.project([coordonnees.latitude, coordonnees.longitude], zoom);
    const centre = carte.unproject(point.subtract(decalage), zoom);
    const reduireAnimations = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.versionVue++;
    this.recentrerSurGroupe = false;
    carte.flyTo(centre, zoom, { animate: !reduireAnimations, duration: 0.45 });
  }

  private dessiner(
    carte: CarteLeaflet,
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
    const { haut, bas } = this.margesVerticales(carte);
    const padding: PointExpression = grandEcran ? [370, 68] : [28, haut + 54];
    const margeBasse: PointExpression = grandEcran ? [50, 90] : [44, bas + 44];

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
