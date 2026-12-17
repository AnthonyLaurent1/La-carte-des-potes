import type { CoordonneesDto } from '../dto/adresse.dto.js';

export function presenterCoordonnees(latitude: number, longitude: number): CoordonneesDto {
  return { latitude, longitude };
}
