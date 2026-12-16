import type { AvisAvecAuteurDto, EnregistrerAvisDto } from './avis.dto.js';
export declare const TYPES_LIEU: readonly ["restaurant", "bar", "cafe"];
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
    budgetParPersonne: number;
    specialite: string;
    coordonnees: CoordonneesDto;
}
export type CreerAdresseDto = Omit<AdresseDto, 'id' | 'groupeId'> & {
    premierAvis: EnregistrerAvisDto;
};
export type ModifierAdresseDto = Partial<Pick<AdresseDto, 'nom' | 'budgetParPersonne' | 'specialite'>>;
export interface FiltresAdresseDto {
    quartier?: string;
    budgetMax?: number;
    type?: TypeLieu;
}
export type ResumeAdresseDto = Pick<AdresseDto, 'id' | 'nom' | 'type' | 'quartier' | 'budgetParPersonne' | 'coordonnees'> & {
    nombreAvis: number;
    noteMoyenne: number | null;
};
export type DetailAdresseDto = AdresseDto & {
    avis: AvisAvecAuteurDto[];
};
