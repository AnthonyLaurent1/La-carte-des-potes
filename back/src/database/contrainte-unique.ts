import { QueryFailedError } from 'typeorm';

/** Renvoie le nom de la contrainte PostgreSQL violée si l’erreur est un doublon. */
export function contrainteUniquePostgres(erreur: unknown): string | undefined {
  if (!(erreur instanceof QueryFailedError)) return undefined;

  const detail: unknown = erreur.driverError;
  if (
    typeof detail === 'object' &&
    detail !== null &&
    'code' in detail &&
    detail.code === '23505' &&
    'constraint' in detail &&
    typeof detail.constraint === 'string'
  ) {
    return detail.constraint;
  }

  return undefined;
}
