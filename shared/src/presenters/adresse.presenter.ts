import type {
  AdresseDto,
  CoordonneesDto,
  DetailAdresseDto,
  ResumeAdresseDto,
} from '../dto/adresse.dto.js';
import { presenterAvis } from './avis.presenter.js';
import { presenterCoordonnees } from './coordonnees.presenter.js';
import { presenterUtilisateurPublic } from './utilisateur.presenter.js';

type SourceAdresse = Omit<AdresseDto, 'coordonnees'> & CoordonneesDto & { osmId?: string | null };
type SourceAvis = Parameters<typeof presenterAvis>[0];
type StatistiquesAvis = Pick<
  ResumeAdresseDto,
  'nombreAvis' | 'noteMoyenne' | 'auteurs' | 'recommandation'
>;

function presenterChampsCommuns(adresse: SourceAdresse) {
  return {
    id: adresse.id,
    nom: adresse.nom,
    type: adresse.type,
    quartier: adresse.quartier,
    budgetParPersonne: adresse.budgetParPersonne,
    coordonnees: presenterCoordonnees(adresse.latitude, adresse.longitude),
  };
}

/**
 * Construit le résumé public utilisé sur la carte et dans la liste du groupe.
 *
 * @param adresse - Adresse persistée avec ses coordonnées à plat.
 * @param statistiques - Nombre d’avis, moyenne, auteurs et recommandation calculés par le serveur.
 * @returns Un résumé qui expose les profils publics des auteurs.
 */
export function presenterResumeAdresse(
  adresse: SourceAdresse,
  statistiques: StatistiquesAvis,
): ResumeAdresseDto {
  return {
    ...presenterChampsCommuns(adresse),
    osmId: adresse.osmId ?? null,
    nombreAvis: statistiques.nombreAvis,
    noteMoyenne: statistiques.noteMoyenne,
    auteurs: statistiques.auteurs.map(presenterUtilisateurPublic),
    recommandation: statistiques.recommandation && {
      auteur: presenterUtilisateurPublic(statistiques.recommandation.auteur),
      commentaire: statistiques.recommandation.commentaire,
    },
  };
}

/**
 * Construit la fiche d’une adresse avec les avis publics associés.
 *
 * @param adresse - Adresse persistée avec ses coordonnées à plat.
 * @param avis - Avis à présenter dans l’ordre fourni.
 */
export function presenterDetailAdresse(
  adresse: SourceAdresse,
  avis: readonly SourceAvis[],
): DetailAdresseDto {
  return {
    ...presenterChampsCommuns(adresse),
    groupeId: adresse.groupeId,
    rue: adresse.rue,
    specialite: adresse.specialite,
    avis: avis.map(presenterAvis),
  };
}
