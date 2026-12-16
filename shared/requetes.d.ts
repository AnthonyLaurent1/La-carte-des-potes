import { Adresse, TypeLieu } from './adresse.js';
import type { Avis } from './avis.js';

export interface FiltresAdresse {
  quartier?: string;
  budgetMax?: number;
  type?: TypeLieu;
}

export type EnregistrerAvis = Pick<Avis, 'note' | 'commentaire'>;

export type CreerAdresse = Omit<Adresse, 'id' | 'groupeId'> & {
  premierAvis: EnregistrerAvis;
};
