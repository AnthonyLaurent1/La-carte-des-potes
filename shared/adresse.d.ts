export type TypeLieu = 'restaurant' | 'bar' | 'cafe';

export interface Coordonnees {
  latitude: number;
  longitude: number;
}

export interface Adresse {
  id: string;
  groupeId: string;
  nom: string;
  type: TypeLieu;
  rue: string;
  quartier: string;
  budgetParPersonne: number;
  specialite: string;
  coordonnees: Coordonnees;
}