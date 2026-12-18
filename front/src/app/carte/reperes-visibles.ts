import { grouperPar } from '@carte-des-potes/shared';

export interface RepereProjete<T> {
  valeur: T;
  x: number;
  y: number;
}

/**
 * Regroupe les repères dans une grille de pixels dont la densité s’adapte à la zone visible.
 * Les repères hors cadre sont ignorés jusqu’au prochain déplacement de la carte.
 */
export function regrouperReperesVisibles<T>(
  reperes: readonly RepereProjete<T>[],
  largeur: number,
  hauteur: number,
  margeGauche = 0,
): Map<string, RepereProjete<T>[]> {
  const marge = 14;
  const zoneLarge = largeur - margeGauche - marge * 2;
  const zoneHaute = hauteur - marge * 2;
  if (zoneLarge <= 0 || zoneHaute <= 0) return new Map();

  const limite = largeur <= 700 ? 40 : 80;
  let taille = 46;
  while (Math.ceil(zoneLarge / taille) * Math.ceil(zoneHaute / taille) > limite) {
    taille += 8;
  }

  const gauche = margeGauche + marge;
  return grouperPar(
    reperes.filter(({ x, y }) => x >= gauche && x < largeur - marge && y >= marge && y < hauteur - marge),
    ({ x, y }) => `${Math.floor((x - gauche) / taille)}:${Math.floor((y - marge) / taille)}`,
  );
}
