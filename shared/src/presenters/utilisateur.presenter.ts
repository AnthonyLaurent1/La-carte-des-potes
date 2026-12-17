import type { UtilisateurPublicDto } from '../dto/groupe.dto.js';

export function presenterUtilisateurPublic({ id, pseudo }: UtilisateurPublicDto): UtilisateurPublicDto {
  return { id, pseudo };
}
