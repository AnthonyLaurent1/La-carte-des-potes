import type { UtilisateurPublicDto } from './groupe.dto.js';

export interface ConnexionDto {
  email: string;
  motDePasse: string;
}

export interface InscriptionDto extends ConnexionDto {
  pseudo: string;
}

/** Session renvoyée par l’API après inscription ou connexion. */
export interface SessionDto {
  accessToken: string;
  utilisateur: UtilisateurPublicDto;
}
