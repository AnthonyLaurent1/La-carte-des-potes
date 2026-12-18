import { describe, expect, it } from 'vitest';
import { lireLieuVectoriel } from './lieux-vectoriels';

describe('lecture des établissements OpenFreeMap', () => {
  const restaurant = {
    geometry: { type: 'Point' as const, coordinates: [-0.57, 44.84] },
    properties: { name: 'Bistrot', class: 'fast_food' },
  };

  it.each([[5682658891, 'N568265889'], [5682658892, 'W568265889'], [5682658893, 'R568265889']])(
    'convertit l’identifiant Planetiler %i en %s',
    (id, osmId) => {
      expect(lireLieuVectoriel({ ...restaurant, id })).toEqual({
        osmId, nom: 'Bistrot', type: 'restaurant',
        coordonnees: { latitude: 44.84, longitude: -0.57 },
      });
    },
  );

  it('écarte les types hors recherche et les lieux sans identifiant OSM exploitable', () => {
    expect(lireLieuVectoriel({ ...restaurant, id: 12340 })).toBeNull();
    expect(lireLieuVectoriel({ ...restaurant, id: 12341, properties: { ...restaurant.properties, class: 'shop' } })).toBeNull();
  });
});
