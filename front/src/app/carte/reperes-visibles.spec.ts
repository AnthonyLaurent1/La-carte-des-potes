import { describe, expect, it } from 'vitest';
import { regrouperReperesVisibles } from './reperes-visibles';

describe('regroupement des repères visibles', () => {
  it('regroupe les lieux voisins et ignore ceux derrière le panneau ou hors carte', () => {
    const groupes = regrouperReperesVisibles(
      [
        { valeur: 'café', x: 410, y: 120 },
        { valeur: 'bar', x: 411, y: 121 },
        { valeur: 'masqué', x: 220, y: 120 },
        { valeur: 'hors carte', x: 410, y: -1 },
      ],
      900, 600, 370,
    );
    expect([...groupes.values()].map(groupe => groupe.map(repere => repere.valeur))).toEqual([['café', 'bar']]);
  });

  it.each([[320, 570, 40], [1280, 720, 80]])(
    'borne le nombre de repères à %i × %i sans écarter les lieux visibles',
    (largeur, hauteur, limite) => {
      const points = Array.from({ length: 2500 }, (_, valeur) => ({
        valeur,
        x: 15 + (valeur % 50) * (largeur - 30) / 50,
        y: 15 + Math.floor(valeur / 50) * (hauteur - 30) / 50,
      }));
      const groupes = regrouperReperesVisibles(points, largeur, hauteur);
      expect(groupes.size).toBeLessThanOrEqual(limite);
      expect([...groupes.values()].flat()).toHaveLength(points.length);
    },
  );
});
