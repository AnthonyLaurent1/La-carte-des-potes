import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import {
  grouperPar,
  presenterAvis,
  presenterDetailAdresse,
  presenterResumeAdresse,
  type CreerAdresseDto,
  type EnregistrerAvisDto,
  type FiltresAdresseDto,
  type ModifierAdresseDto,
} from '@carte-des-potes/shared';
import { AvisRepository } from '../avis/avis.repository.js';
import { contrainteUniquePostgres } from '../database/contrainte-unique.js';
import { GroupesRepository } from '../groupes/groupes.repository.js';
import { AdressesRepository } from './adresses.repository.js';

@Injectable()
export class AdressesService {
  constructor(
    private readonly adresses: AdressesRepository,
    private readonly avis: AvisRepository,
    private readonly groupes: GroupesRepository,
    private readonly dataSource: DataSource,
  ) {}

  async lister(groupeId: string, utilisateurId: string, filtres: FiltresAdresseDto) {
    await this.verifierAcces(groupeId, utilisateurId);

    const [adresses, avis] = await Promise.all([
      this.adresses.lister(groupeId, filtres),
      this.avis.pourResumeDuGroupe(groupeId),
    ]);

    const parAdresse = grouperPar(avis, (contribution) => contribution.adresseId);

    return adresses.map(adresse => {
      const contributions = parAdresse.get(adresse.id) ?? [];
      const auteurs = contributions.map(({ auteurId, pseudo }) => ({ id: auteurId, pseudo }));
      const premierAvis = contributions[0];
      const total = contributions.reduce((somme, avis) => somme + avis.note, 0);

      return presenterResumeAdresse(adresse, {
        nombreAvis: contributions.length,
        noteMoyenne: contributions.length ? total / contributions.length : null,
        auteurs,
        recommandation: premierAvis
          ? { auteur: auteurs[0], commentaire: premierAvis.commentaire }
          : null,
      });
    });
  }

  async lire(groupeId: string, utilisateurId: string, adresseId: string) {
    await this.verifierAcces(groupeId, utilisateurId);
    return this.construireFiche(groupeId, adresseId);
  }

  async creer(groupeId: string, utilisateurId: string, input: CreerAdresseDto) {
    const membre = await this.verifierAcces(groupeId, utilisateurId);
    const { premierAvis, ...lieu } = input;

    return this.dataSource.transaction(async manager => {
      const adresse = await this.adresses.creer(groupeId, lieu, manager);
      if (!premierAvis) return presenterDetailAdresse(adresse, []);

      const avis = await this.avis.enregistrer(
        adresse.id,
        membre.utilisateurId,
        premierAvis,
        manager,
      );

      return presenterDetailAdresse(adresse, [avis]);
    }).catch(erreur => this.signalerDoublon(erreur, groupeId, lieu.nom, lieu.rue, lieu.osmId));
  }

  async modifier(groupeId: string, utilisateurId: string, adresseId: string, input: ModifierAdresseDto) {
    const membre = await this.verifierAcces(groupeId, utilisateurId);

    if (membre.role !== 'admin') {
      throw new ForbiddenException('Seul un admin peut modifier la fiche.');
    }

    if (Object.values(input).every(valeur => valeur === undefined)) {
      throw new BadRequestException('Indique au moins un champ à modifier.');
    }

    const actuelle = await this.trouverAdresse(groupeId, adresseId);
    const nom = input.nom?.trim();
    const champs = nom === undefined ? input : { ...input, nom };
    const resultat = await this.adresses
      .modifier(groupeId, adresseId, champs)
      .catch(erreur =>
        this.signalerDoublon(erreur, groupeId, nom ?? actuelle.nom, actuelle.rue),
      );
    if (!resultat.affected) {
      throw new NotFoundException('Adresse introuvable.');
    }

    return this.construireFiche(groupeId, adresseId);
  }

  async enregistrerMonAvis(groupeId: string, utilisateurId: string, adresseId: string, input: EnregistrerAvisDto) {
    const membre = await this.verifierAcces(groupeId, utilisateurId);
    const adresse = await this.trouverAdresse(groupeId, adresseId);

    return this.dataSource.transaction(async manager => {
      const avis = await this.avis.enregistrer(
        adresse.id,
        membre.utilisateurId,
        input,
        manager,
      );

      return presenterAvis(avis);
    });
  }

  private async construireFiche(groupeId: string, adresseId: string) {
    const adresse = await this.trouverAdresse(groupeId, adresseId);
    const avis = await this.avis.lister(adresse.id);

    return presenterDetailAdresse(adresse, avis);
  }

  private async trouverAdresse(groupeId: string, adresseId: string) {
    const adresse = await this.adresses.trouver(groupeId, adresseId);

    if (!adresse) {
      throw new NotFoundException('Adresse introuvable.');
    }

    return adresse;
  }

  private async signalerDoublon(
    erreur: unknown,
    groupeId: string,
    nom: string,
    rue: string,
    osmId?: string,
  ): Promise<never> {
    const contrainte = contrainteUniquePostgres(erreur);
    const doublonOsm = contrainte === 'uq_adresse_groupe_osm' ||
      (erreur instanceof QueryFailedError &&
        erreur.message.includes('UNIQUE constraint failed: adresses.groupeId, adresses.osmId'));
    const doublonAdresse = contrainte === 'uq_adresse_groupe_nom_rue' ||
      (erreur instanceof QueryFailedError &&
        erreur.message.includes('UNIQUE constraint failed: adresses.groupeId, adresses.nom, adresses.rue'));

    if (doublonOsm || doublonAdresse) {
      const identifiant = doublonOsm ? osmId : undefined;
      const existante = await this.adresses.trouverDoublon(groupeId, nom, rue, identifiant);

      throw new ConflictException({
        code: 'ADRESSE_EXISTANTE',
        message: 'Cette adresse est déjà sur la carte du groupe.',
        adresseId: existante?.id,
      });
    }

    throw erreur;
  }

  private async verifierAcces(groupeId: string, utilisateurId: string) {
    const membre = await this.groupes.trouverMembre(groupeId, utilisateurId);

    if (!membre) {
      throw new ForbiddenException('Tu ne fais pas partie de ce groupe.');
    }

    return membre;
  }
}