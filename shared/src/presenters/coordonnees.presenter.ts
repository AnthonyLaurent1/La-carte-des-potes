import type { CoordonneesDto } from '../dto/adresse.dto.js';

/** Construit l’objet de coordonnées commun au géocodage du front et aux réponses de l’API. */
export function presenterCoordonnees(latitude: number, longitude: number): CoordonneesDto {
  return { latitude, longitude };
}
