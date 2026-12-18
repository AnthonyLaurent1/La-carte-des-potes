import { presenterCoordonnees, type TypeLieu } from '@carte-des-potes/shared';
import type { MapGeoJSONFeature } from 'maplibre-gl';
import type { LieuCarte } from '../core/recherche-carte.service';

const TYPES_LIEU_VECTORIEL: ReadonlyMap<string, TypeLieu> = new Map([
  ['restaurant', 'restaurant'],
  ['fast_food', 'restaurant'],
  ['cafe', 'cafe'],
  ['bar', 'bar'],
  ['pub', 'bar'],
]);

/** Reconstitue l’identifiant OSM à partir de l’encodage Planetiler d’OpenFreeMap. */
export function lireLieuVectoriel(feature: Pick<MapGeoJSONFeature, 'id' | 'geometry' | 'properties'>): LieuCarte | null {
  const { id, geometry, properties } = feature;
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 11 || geometry.type !== 'Point') return null;

  const prefixe = ['', 'N', 'W', 'R'][id % 10];
  const nom: unknown = properties['name:fr'] ?? properties['name'];
  const classe: unknown = properties['class'];
  const sousClasse: unknown = properties['subclass'];
  const type = TYPES_LIEU_VECTORIEL.get(String(sousClasse)) ?? TYPES_LIEU_VECTORIEL.get(String(classe));
  const [longitude, latitude] = geometry.coordinates;
  if (!prefixe || typeof nom !== 'string' || !nom.trim() || !type ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  return {
    osmId: prefixe + Math.floor(id / 10),
    nom: nom.trim(),
    type,
    coordonnees: presenterCoordonnees(latitude, longitude),
  };
}
