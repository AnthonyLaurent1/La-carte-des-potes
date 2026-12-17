import type { AvisAvecAuteurDto } from '../dto/avis.dto.js';
import { presenterUtilisateurPublic } from './utilisateur.presenter.js';

type SourceAvis = Omit<AvisAvecAuteurDto, 'creeLe'> & {
  creeLe: Date | string;
};

/**
 * Prépare un avis pour l’API en limitant les champs exposés et en normalisant les dates.
 *
 * @param avis - Avis avec une date de création JavaScript ou déjà sérialisée.
 * @returns L’avis avec la date sous forme de chaîne et le profil public de son auteur.
 */
export function presenterAvis(avis: SourceAvis): AvisAvecAuteurDto {
  return {
    id: avis.id,
    note: avis.note,
    commentaire: avis.commentaire,
    creeLe: avis.creeLe instanceof Date ? avis.creeLe.toISOString() : avis.creeLe,
    auteur: presenterUtilisateurPublic(avis.auteur),
  };
}
