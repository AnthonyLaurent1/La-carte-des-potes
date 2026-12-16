export type Note = 1 | 2 | 3 | 4 | 5;

export interface Avis {
  id: string;
  adresseId: string;
  auteurId: string;
  note: Note;
  commentaire: string;
  creeLe: string;
}