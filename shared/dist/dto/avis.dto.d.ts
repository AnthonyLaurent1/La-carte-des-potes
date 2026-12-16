import type { UtilisateurPublicDto } from './groupe.dto.js';
export declare const NOTES: readonly [1, 2, 3, 4, 5];
export type Note = (typeof NOTES)[number];
export interface AvisAvecAuteurDto {
    id: string;
    note: Note;
    commentaire: string;
    creeLe: string;
    auteur: UtilisateurPublicDto;
}
export type EnregistrerAvisDto = Pick<AvisAvecAuteurDto, 'note' | 'commentaire'>;
