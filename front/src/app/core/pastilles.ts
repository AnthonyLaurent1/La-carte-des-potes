import type { TypeLieu, UtilisateurPublicDto } from '@carte-des-potes/shared';

export const typesLieu = [
  { id: 'restaurant', nom: 'Resto' },
  { id: 'bar', nom: 'Bar' },
  { id: 'cafe', nom: 'Café' },
] as const satisfies readonly { id: TypeLieu; nom: string }[];

export const notes = [1, 2, 3, 4, 5] as const;

export function nomType(type: TypeLieu) {
  return typesLieu.find((lieu) => lieu.id === type)?.nom ?? type;
}

export function initiale(auteur: UtilisateurPublicDto) {
  return auteur.pseudo.trim().charAt(0).toLocaleUpperCase('fr-FR') || '?';
}

export function couleur(
  auteur: UtilisateurPublicDto,
  membres: readonly UtilisateurPublicDto[] = [],
) {
  const couleurs = ['#ffd064', '#a8d7f8', '#b7e3a9', '#efbde5', '#d2c7fa', '#f8c3a6'];
  const indexGroupe = membres.findIndex((membre) => membre.id === auteur.id);
  if (indexGroupe >= 0 && indexGroupe < couleurs.length) return couleurs[indexGroupe];

  const index = Array.from(auteur.id).reduce(
    (somme, lettre) => (somme * 31 + lettre.charCodeAt(0)) >>> 0,
    0,
  );
  return couleurs[index % couleurs.length];
}

export function noteFormatee(note: number | null) {
  return note === null
    ? '—'
    : note.toLocaleString('fr-FR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
}
