import type { UtilisateurPublicDto } from './groupe.dto.js';

export const NOTES = [1, 2, 3, 4, 5] as const;
export type Note = (typeof NOTES)[number];

export interface AvisAvecAuteurDto {
  id: string;
  note: Note;
  commentaire: string;
  creeLe: string;
  auteur: UtilisateurPublicDto;
}

export type EnregistrerAvisDto = Pick<AvisAvecAuteurDto, 'note' | 'commentaire'>;
