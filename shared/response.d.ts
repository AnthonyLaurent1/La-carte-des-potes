import { Adresse } from './adresse.js';
import type { Avis } from './avis.js';
import { Utilisateur } from './groupe.js';

export type ResumeAdresse = Pick<
  Adresse,
  'id' | 'nom' | 'type' | 'quartier' | 'budgetParPersonne' | 'coordonnees'
> & {
  nombreAvis: number;
  noteMoyenne: number | null;
};

export type AvisAvecAuteur = Pick<
  Avis,
  'id' | 'note' | 'commentaire' | 'creeLe'
> & {
  auteur: Pick<Utilisateur, 'id' | 'pseudo'>;
};

export type DetailAdresse = Adresse & {
  avis: AvisAvecAuteur[];
};