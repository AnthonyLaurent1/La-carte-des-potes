import type { AvisAvecAuteurDto, EnregistrerAvisDto } from './avis.dto.js';
import type { UtilisateurPublicDto } from './groupe.dto.js';

export const TYPES_LIEU = ['restaurant', 'bar', 'cafe'] as const;
export type TypeLieu = (typeof TYPES_LIEU)[number];

export interface CoordonneesDto {
  latitude: number;
  longitude: number;
}

export interface AdresseDto {
  id: string;
  groupeId: string;
  nom: string;
  type: TypeLieu;
  rue: string;
  quartier: string;
  budgetParPersonne: number | null;
  specialite: string;
  coordonnees: CoordonneesDto;
}

export type CreerAdresseDto = Omit<AdresseDto, 'id' | 'groupeId'> & {
  /** À fournir pour une adresse déjà testée. Une adresse sans avis reste à tester. */
  premierAvis?: EnregistrerAvisDto;
  osmId?: string;
};

export type ModifierAdresseDto = Partial<
  Pick<AdresseDto, 'nom' | 'budgetParPersonne' | 'specialite'>
>;

/** Critères facultatifs de recherche dans les adresses d’un groupe. */
export interface FiltresAdresseDto {
  osmId?: string;
  quartier?: string;
  /** Plafond en euros par personne. Les adresses sans montant sont exclues s’il est renseigné. */
  budgetMax?: number;
  type?: TypeLieu;
}

export type ResumeAdresseDto = Pick<
  AdresseDto,
  'id' | 'nom' | 'type' | 'quartier' | 'budgetParPersonne' | 'coordonnees'
> & {
  osmId: string | null;
  nombreAvis: number;
  noteMoyenne: number | null;
  auteurs: UtilisateurPublicDto[];
  recommandation: Pick<AvisAvecAuteurDto, 'auteur' | 'commentaire'> | null;
};

export type DetailAdresseDto = AdresseDto & {
  avis: AvisAvecAuteurDto[];
};
