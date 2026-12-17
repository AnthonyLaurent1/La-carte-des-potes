import type { SessionDto } from '../dto/auth.dto.js';

/**
 * Vérifie la structure d’une session reçue ou restaurée avant son utilisation par le client.
 *
 * @param valeur - Donnée issue de l’API ou du stockage du navigateur.
 * @returns Vrai si la donnée contient un jeton et un profil public valides en structure.
 * @remarks La vérification du jeton et de sa validité relève de l’API.
 */
export function estSessionDto(valeur: unknown): valeur is SessionDto {
  if (
    typeof valeur !== 'object' ||
    valeur === null ||
    !('accessToken' in valeur) ||
    typeof valeur.accessToken !== 'string' ||
    !valeur.accessToken.trim() ||
    !('utilisateur' in valeur)
  ) {
    return false;
  }

  const { utilisateur } = valeur;
  return (
    typeof utilisateur === 'object' &&
    utilisateur !== null &&
    'id' in utilisateur &&
    typeof utilisateur.id === 'string' &&
    utilisateur.id.trim().length > 0 &&
    'pseudo' in utilisateur &&
    typeof utilisateur.pseudo === 'string' &&
    utilisateur.pseudo.trim().length > 0
  );
}
