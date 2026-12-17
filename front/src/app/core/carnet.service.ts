import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import type {
  CoordonneesDto,
  DetailAdresseDto,
  FiltresAdresseDto,
  GroupeMembreDto,
  InvitationDto,
  Note,
  ResumeAdresseDto,
  TypeLieu,
  UtilisateurPublicDto,
} from '@carte-des-potes/shared';
import { ApiService, messageApi, type ResultatGeocodage } from './api.service';
import type { LieuCarte } from './recherche-carte.service';
import { couleur, initiale, nomType, noteFormatee, notes, typesLieu } from './pastilles';

type Vue = 'liste' | 'fiche' | 'ajout' | 'edition' | 'avis';
type Dialogue = 'filtres' | 'groupes' | 'membres' | 'invitation' | 'pioche' | null;
type ActionGroupe = 'creer' | 'rejoindre' | null;

@Injectable({ providedIn: 'root' })
export class CarnetService {
  private readonly api = inject(ApiService);
  private readonly routeur = inject(Router);
  readonly session = this.api.session;
  readonly groupe = signal<GroupeMembreDto | null>(null);
  readonly groupes = signal<GroupeMembreDto[]>([]);
  readonly adresses = signal<ResumeAdresseDto[]>([]);
  readonly filtres = signal<FiltresAdresseDto>({});
  readonly quartiers = signal<string[]>([]);
  readonly fiche = signal<DetailAdresseDto | null>(null);
  readonly selection = signal<string | null>(null);
  readonly vue = signal<Vue>('liste');
  readonly listeMobile = signal(false);
  readonly afficherATester = signal(false);
  readonly recentrageListe = signal<ResumeAdresseDto | null>(null);
  readonly dialogue = signal<Dialogue>(null);
  readonly groupeMembres = signal<{ groupe: GroupeMembreDto; retourGroupes: boolean } | null>(null);
  readonly invitation = signal<InvitationDto | null>(null);
  readonly pioche = signal<ResumeAdresseDto | null>(null);
  readonly point = signal<CoordonneesDto | null>(null);
  readonly placement = signal(false);
  readonly rechercheLieu = signal(false);
  readonly lieuImporte = signal<LieuCarte | null>(null);
  readonly resultatsGeo = signal<ResultatGeocodage[]>([]);
  readonly adresseExistante = signal<string | null>(null);
  readonly modeAuth = signal<'connexion' | 'inscription' | null>(null);
  readonly actionGroupe = signal<ActionGroupe>(null);
  readonly occupe = signal(false);
  readonly chargement = signal(false);
  readonly erreur = signal('');
  readonly erreurListe = signal('');
  readonly message = signal('');

  readonly types = typesLieu;
  readonly notes = notes;
  readonly budgets = [10, 20, 30, 50];
  readonly couleur = (auteur: UtilisateurPublicDto) => couleur(auteur, this.groupe()?.membres);
  readonly initiale = initiale;
  readonly nomType = nomType;
  readonly noteFormatee = noteFormatee;
  readonly adressesATester = computed(() => this.adresses().filter(({ nombreAvis }) => nombreAvis === 0));
  readonly adressesTestees = computed(() => this.adresses().filter(({ nombreAvis }) => nombreAvis > 0));
  readonly adressesAffichees = computed(() =>
    this.afficherATester() ? this.adressesATester() : this.adresses(),
  );
  readonly selectionnee = computed(() => {
    const adresses = this.adressesAffichees();
    return adresses.find((adresse) => adresse.id === this.selection()) ?? adresses[0];
  });
  readonly lienItineraire = computed(() => {
    const lieu = this.fiche();
    if (!lieu) return '';
    const { latitude, longitude } = lieu.coordonnees;
    return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
  });

  connexion = { pseudo: '', email: '', motDePasse: '' };
  codeInvitation = '';
  nomGroupe = '';
  brouillonFiltres: FiltresAdresseDto = {};
  formulaireAdresse = this.adresseVide();
  formulaireAvis = { note: 5 as Note, commentaire: '' };
  formulaireEdition = { nom: '', budgetParPersonne: null as number | null, specialite: '' };

  private rechercheCourante = 0;
  private ficheCourante = 0;

  afficherMesGroupes() {
    return this.executer(() => this.chargerGroupes(undefined, false));
  }

  async ouvrirGroupeDepuisUrl(groupeId: string) {
    if (this.groupe()?.id === groupeId) return;

    try {
      const groupes = await this.api.groupes();
      this.groupes.set(groupes);
      const groupe = groupes.find((groupe) => groupe.id === groupeId);
      if (groupe) {
        await this.activerGroupe(groupe, false);
      } else {
        await this.routeur.navigate(['/groupes']);
        this.erreur.set('Tu ne fais pas partie de ce groupe.');
      }
    } catch (erreur) {
      this.erreur.set(this.expliquer(erreur, 'Impossible de charger ce groupe.'));
    }
  }

  lancerConnexion() {
    this.actionGroupe.set(null);
    this.modeAuth.set('connexion');
    this.erreur.set('');
  }

  changerModeAuth() {
    this.modeAuth.update((mode) => (mode === 'inscription' ? 'connexion' : 'inscription'));
    this.erreur.set('');
  }

  demanderGroupe(action: Exclude<ActionGroupe, null>) {
    this.actionGroupe.set(action);
    this.erreur.set('');
    if (!this.session()) {
      this.modeAuth.set('connexion');
      return;
    }
    if (this.groupe()) this.dialogue.set('groupes');
  }

  async authentifier() {
    const { email, motDePasse, pseudo } = this.connexion;
    await this.executer(async () => {
      await this.api.authentifier(
        email.trim(),
        motDePasse,
        this.modeAuth() === 'inscription' ? pseudo.trim() : undefined,
      );
      this.connexion.motDePasse = '';
      this.modeAuth.set(null);
      if (this.actionGroupe() === 'rejoindre' && this.codeInvitation.trim()) {
        await this.rejoindre();
      } else {
        await this.chargerGroupes(undefined, this.actionGroupe() === null);
        if (this.actionGroupe() && this.groupe()) this.dialogue.set('groupes');
        if (!this.groupe()) await this.routeur.navigate(['/groupes']);
      }
    });
  }

  async creerGroupe() {
    await this.executer(async () => {
      const groupe = await this.api.creerGroupe(this.nomGroupe.trim());
      this.nomGroupe = '';
      await this.chargerGroupes(groupe.id);
      this.actionGroupe.set(null);
      this.dialogue.set(null);
    });
  }

  async rejoindreGroupe() {
    await this.executer(() => this.rejoindre());
  }

  private async rejoindre() {
    const { groupeId } = await this.api.rejoindreGroupe(this.codeInvitation.trim().toLowerCase());
    this.codeInvitation = '';
    await this.chargerGroupes(groupeId);
    this.actionGroupe.set(null);
    this.dialogue.set(null);
  }

  private async chargerGroupes(groupeId?: string, selectionner = true) {
    const groupes = await this.api.groupes();
    this.groupes.set(groupes);
    if (!selectionner || !groupes.length) return;
    const id = groupeId ?? this.groupe()?.id ?? sessionStorage.getItem('carte-des-potes.groupe');
    await this.activerGroupe(groupes.find((groupe) => groupe.id === id) ?? groupes[0]);
  }

  async activerGroupe(groupe: GroupeMembreDto, naviguer = true) {
    this.groupe.set(groupe);
    this.actionGroupe.set(null);
    this.dialogue.set(null);
    sessionStorage.setItem('carte-des-potes.groupe', groupe.id);
    this.filtres.set({});
    this.adresses.set([]);
    this.quartiers.set([]);
    this.listeMobile.set(false);
    this.afficherATester.set(false);
    this.revenirListe();
    if (naviguer) await this.routeur.navigate(['/groupes', groupe.id]);
    await this.chargerAdresses();
  }

  deconnecter() {
    this.api.deconnecter();
    this.rechercheCourante++;
    this.ficheCourante++;
    this.groupe.set(null);
    this.groupes.set([]);
    this.adresses.set([]);
    this.dialogue.set(null);
    this.actionGroupe.set(null);
    this.revenirListe();
    this.modeAuth.set(null);
    this.erreur.set('');
    void this.routeur.navigate(['/connexion']);
  }

  async chargerAdresses() {
    const groupe = this.groupe();
    if (!groupe) return;
    const version = ++this.rechercheCourante;
    this.chargement.set(true);
    this.erreurListe.set('');

    try {
      const resultats = await this.api.adresses(groupe.id, this.filtres());
      if (version !== this.rechercheCourante) return;
      this.adresses.set(resultats);
      this.quartiers.update((quartiers) =>
        [...new Set([...quartiers, ...resultats.map((adresse) => adresse.quartier)])].sort((a, b) =>
          a.localeCompare(b, 'fr'),
        ),
      );
    } catch (erreur) {
      if (version === this.rechercheCourante) {
        this.adresses.set([]);
        this.erreurListe.set(this.expliquer(erreur, 'Impossible de charger les adresses.'));
      }
    } finally {
      if (version === this.rechercheCourante) this.chargement.set(false);
    }
  }

  async ouvrirFiche(id: string, versAvis = false) {
    const groupe = this.groupe();
    if (!groupe) return;
    const version = ++this.ficheCourante;
    this.dialogue.set(null);
    this.placement.set(false);
    this.rechercheLieu.set(false);
    this.point.set(null);
    this.selection.set(id);
    this.fiche.set(null);
    this.vue.set('fiche');
    this.erreur.set('');
    try {
      const fiche = await this.api.fiche(groupe.id, id);
      if (version === this.ficheCourante) {
        this.fiche.set(fiche);
        if (versAvis) this.ouvrirAvis();
      }
    } catch (erreur) {
      if (version === this.ficheCourante) {
        this.erreur.set(this.expliquer(erreur, 'Impossible de charger cette fiche.'));
      }
    }
  }

  ouvrirDepuisListe(adresse: ResumeAdresseDto) {
    this.recentrageListe.set(adresse);
    return this.ouvrirFiche(adresse.id);
  }

  selectionnerSurCarte(id: string) {
    if (!this.placement() && !this.occupe() && this.vue() === 'liste') {
      const adresse = this.adresses().find((lieu) => lieu.id === id);
      void this.ouvrirFiche(id, !!adresse?.nombreAvis);
    }
  }

  revenirListe() {
    this.ficheCourante++;
    this.vue.set('liste');
    this.selection.set(null);
    this.recentrageListe.set(null);
    this.fiche.set(null);
    this.point.set(null);
    this.placement.set(false);
    this.rechercheLieu.set(false);
    this.erreur.set('');
  }

  ouvrirFiltres() {
    this.brouillonFiltres = { ...this.filtres() };
    this.dialogue.set('filtres');
  }

  appliquerFiltres() {
    this.filtres.set({ ...this.brouillonFiltres });
    this.fermerDialogue();
    this.revenirListe();
    void this.chargerAdresses();
  }

  ouvrirGroupes() {
    this.groupeMembres.set(null);
    this.actionGroupe.set(null);
    this.erreur.set('');
    this.dialogue.set('groupes');
  }

  async ouvrirMembres(groupe: GroupeMembreDto) {
    const cible = { groupe, retourGroupes: this.dialogue() === 'groupes' };
    this.erreur.set('');
    this.groupeMembres.set(cible);
    this.dialogue.set('membres');

    try {
      const groupes = await this.api.groupes();
      if (this.dialogue() !== 'membres' || this.groupeMembres() !== cible) return;

      this.groupes.set(groupes);
      const actualise = groupes.find(({ id }) => id === groupe.id);
      if (!actualise) {
        this.fermerDialogue();
        return;
      }

      if (this.groupe()?.id === groupe.id) this.groupe.set(actualise);
      this.groupeMembres.set({ ...cible, groupe: actualise });
    } catch {
      if (this.dialogue() === 'membres' && this.groupeMembres() === cible) {
        this.erreur.set('Impossible d’actualiser la liste des potes.');
      }
    }
  }

  async ouvrirInvitation() {
    const groupe = this.groupe();
    if (!groupe) return;
    this.dialogue.set('invitation');
    this.invitation.set(null);
    this.message.set('');
    await this.executer(async () => this.invitation.set(await this.api.inviter(groupe.id)));
  }

  async copierInvitation() {
    const invitation = this.invitation();
    if (!invitation) return;
    try {
      await navigator.clipboard.writeText(invitation.code);
      this.message.set('Code copié.');
    } catch {
      this.message.set('Sélectionne le code pour le copier.');
    }
  }

  tirerAdresse() {
    const adresses = this.adressesTestees();
    if (!adresses.length) return;
    const choix =
      adresses.length > 1
        ? adresses.filter((adresse) => adresse.id !== this.pioche()?.id)
        : adresses;
    this.pioche.set(choix[Math.floor(Math.random() * choix.length)]);
    this.dialogue.set('pioche');
  }

  ajouterAdresse() {
    this.formulaireAdresse = this.adresseVide();
    this.lieuImporte.set(null);
    this.resultatsGeo.set([]);
    this.adresseExistante.set(null);
    this.revenirListe();
    this.vue.set('ajout');
    this.trouverLieuSurCarte();
  }

  trouverLieuSurCarte() {
    this.erreur.set('');
    this.placement.set(false);
    this.rechercheLieu.set(true);
  }

  async choisirLieu(lieu: LieuCarte) {
    const groupe = this.groupe();
    if (!groupe || (this.vue() !== 'liste' && !this.rechercheLieu())) return;

    await this.executer(async () => {
      const [existante] = await this.api.adresses(groupe.id, { osmId: lieu.osmId });
      if (this.groupe()?.id !== groupe.id) return;
      if (existante) {
        await this.ouvrirFiche(existante.id, existante.nombreAvis > 0);
        return;
      }

      if (this.vue() === 'liste') {
        this.formulaireAdresse = this.adresseVide();
        this.resultatsGeo.set([]);
        this.adresseExistante.set(null);
      }
      this.vue.set('ajout');
      this.lieuImporte.set(lieu);
      this.formulaireAdresse = {
        ...this.formulaireAdresse,
        nom: lieu.nom.slice(0, 120),
        type: lieu.type,
        rue: (
          lieu.rue ??
          `Point GPS · ${lieu.coordonnees.latitude.toFixed(5)}, ${lieu.coordonnees.longitude.toFixed(5)}`
        ).slice(0, 200),
        quartier: (lieu.quartier ?? 'Quartier non renseigné').slice(0, 80),
        specialite: (lieu.specialite ?? 'Spécialité non renseignée').slice(0, 160),
        budgetParPersonne: null,
      };
      this.rechercheLieu.set(false);
      this.choisirPoint(lieu.coordonnees);
    });
  }

  libelleBudget(budget: number | null, parPersonne = false) {
    return budget === null
      ? 'Budget non renseigné'
      : budget + (parPersonne ? ' € par personne' : ' €');
  }

  modifierRue() {
    this.point.set(null);
    this.resultatsGeo.set([]);
  }

  async rechercherAdresse() {
    const rue = this.formulaireAdresse.rue.trim();
    if (rue.length < 4) {
      this.erreur.set('Renseigne au moins quatre caractères pour chercher une adresse.');
      return;
    }

    await this.executer(async () => {
      const resultats = await this.api.geocoder(rue).catch(() => {
        throw new Error('Géocodage indisponible');
      });
      if (this.formulaireAdresse.rue.trim() !== rue) return;
      this.resultatsGeo.set(resultats);
      if (!resultats.length)
        this.erreur.set('Adresse introuvable. Tu peux placer le repère sur la carte.');
    }, 'La recherche est indisponible. Tu peux placer le repère sur la carte.');
  }

  choisirResultat(resultat: ResultatGeocodage) {
    this.formulaireAdresse.rue = resultat.libelle;
    this.choisirPoint(resultat.coordonnees);
    this.resultatsGeo.set([]);
  }

  choisirPoint(point: CoordonneesDto) {
    this.point.set(point);
    this.placement.set(false);
    this.erreur.set('');
  }

  async enregistrerAdresse(aTester = false) {
    const groupe = this.groupe();
    const point = this.point();
    const { testee, note, commentaire, ...adresse } = this.formulaireAdresse;
    this.adresseExistante.set(null);

    if (
      !groupe ||
      !point ||
      (!aTester && (!testee || (adresse.budgetParPersonne === null && !this.lieuImporte())))
    ) {
      this.erreur.set(
        aTester ? 'Place le repère pour enregistrer cette adresse.' :
          'Place le repère et confirme que tu as testé cette adresse.',
      );
      return;
    }

    const osmId = this.lieuImporte()?.osmId;
    await this.executer(async () => {
      let fiche: DetailAdresseDto;
      try {
        fiche = await this.api.creerAdresse(groupe.id, {
          ...adresse,
          specialite: adresse.specialite.trim() || 'Spécialité non renseignée',
          ...(osmId ? { osmId } : {}),
          coordonnees: point,
          ...(aTester ? {} : { premierAvis: { note, commentaire } }),
        });
      } catch (erreur) {
        if (
          erreur instanceof HttpErrorResponse &&
          erreur.status === 409 &&
          typeof erreur.error?.adresseId === 'string'
        ) {
          this.adresseExistante.set(erreur.error.adresseId);
        }
        throw erreur;
      }
      if (this.groupe()?.id !== groupe.id) return;
      this.quartiers.update((quartiers) => [...new Set([...quartiers, fiche.quartier])].sort());
      await this.ouvrirFiche(fiche.id);
      await this.chargerAdresses();
    });
  }

  moyenne(fiche: DetailAdresseDto) {
    return fiche.avis.length
      ? fiche.avis.reduce((total, avis) => total + avis.note, 0) / fiche.avis.length
      : null;
  }

  aMonAvis() {
    const id = this.session()?.utilisateur.id;
    return this.fiche()?.avis.some((avis) => avis.auteur.id === id) ?? false;
  }

  modifierFiche() {
    const fiche = this.fiche();
    if (!fiche) return;
    const { nom, budgetParPersonne, specialite } = fiche;
    this.formulaireEdition = { nom, budgetParPersonne, specialite };
    this.erreur.set('');
    this.vue.set('edition');
  }

  async enregistrerFiche() {
    const groupe = this.groupe();
    const fiche = this.fiche();
    if (!groupe || !fiche) return;
    await this.executer(async () => {
      this.fiche.set(await this.api.modifierAdresse(groupe.id, fiche.id, this.formulaireEdition));
      this.vue.set('fiche');
      await this.chargerAdresses();
    });
  }

  ouvrirAvis() {
    const avis = this.fiche()?.avis.find(
      (avis) => avis.auteur.id === this.session()?.utilisateur.id,
    );
    this.formulaireAvis = { note: avis?.note ?? 5, commentaire: avis?.commentaire ?? '' };
    this.erreur.set('');
    this.vue.set('avis');
  }

  async enregistrerAvis() {
    const groupe = this.groupe();
    const fiche = this.fiche();
    if (!groupe || !fiche) return;
    await this.executer(async () => {
      await this.api.enregistrerAvis(groupe.id, fiche.id, this.formulaireAvis);
      await this.ouvrirFiche(fiche.id);
      await this.chargerAdresses();
    });
  }

  fermerDialogue() {
    this.dialogue.set(null);
    this.groupeMembres.set(null);
    this.actionGroupe.set(null);
    this.message.set('');
    this.erreur.set('');
  }

  echapper() {
    if (this.dialogue()) this.fermerDialogue();
    else if (this.rechercheLieu()) this.rechercheLieu.set(false);
    else if (this.placement()) this.placement.set(false);
    else if (this.vue() === 'avis' || this.vue() === 'edition') this.vue.set('fiche');
    else if (this.vue() !== 'liste') this.revenirListe();
  }

  private async executer(
    action: () => Promise<void>,
    defaut = 'Impossible de terminer cette action.',
  ) {
    if (this.occupe()) return;
    this.occupe.set(true);
    this.erreur.set('');
    try {
      await action();
    } catch (erreur) {
      this.erreur.set(this.expliquer(erreur, defaut));
    } finally {
      this.occupe.set(false);
    }
  }

  private expliquer(erreur: unknown, defaut: string) {
    if (erreur instanceof HttpErrorResponse && erreur.status === 401 && this.session()) {
      this.deconnecter();
      return 'Ta session a expiré. Reconnecte-toi pour continuer.';
    }
    return messageApi(erreur, defaut);
  }

  private adresseVide() {
    return {
      nom: '',
      rue: '',
      quartier: '',
      budgetParPersonne: null as number | null,
      specialite: '',
      type: 'restaurant' as TypeLieu,
      note: 5 as Note,
      commentaire: '',
      testee: false,
    };
  }
}
