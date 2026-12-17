import type { UtilisateurPublicDto } from '../dto/groupe.dto.js';

/** Expose uniquement l’identifiant et le pseudo du profil utilisateur. */
export function presenterUtilisateurPublic({ id, pseudo }: UtilisateurPublicDto): UtilisateurPublicDto {
  return { id, pseudo };
}
