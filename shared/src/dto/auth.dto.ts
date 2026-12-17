import type { UtilisateurPublicDto } from './groupe.dto.js';

export interface ConnexionDto {
  email: string;
  motDePasse: string;
}

export interface InscriptionDto extends ConnexionDto {
  pseudo: string;
}

export interface SessionDto {
  accessToken: string;
  utilisateur: UtilisateurPublicDto;
}
