import type { AvisAvecAuteurDto } from '../dto/avis.dto.js';
import { presenterUtilisateurPublic } from './utilisateur.presenter.js';

type SourceAvis = Omit<AvisAvecAuteurDto, 'creeLe'> & {
  creeLe: Date | string;
};

export function presenterAvis(avis: SourceAvis): AvisAvecAuteurDto {
  return {
    id: avis.id,
    note: avis.note,
    commentaire: avis.commentaire,
    creeLe: avis.creeLe instanceof Date ? avis.creeLe.toISOString() : avis.creeLe,
    auteur: presenterUtilisateurPublic(avis.auteur),
  };
}
