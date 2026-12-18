import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { presenterCoordonnees, type CoordonneesDto, type TypeLieu } from '@carte-des-potes/shared';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';

export interface LieuCarte {
  osmId: string;
  nom: string;
  type: TypeLieu;
  rue?: string;
  quartier?: string;
  specialite?: string;
  coordonnees: CoordonneesDto;
}

export interface VilleCarte {
  nom: string;
  description: string;
  coordonnees: CoordonneesDto;
  source?: 'IGN';
}

interface ResultatsCommunesIgn {
  features: {
    geometry: { coordinates: [number, number] };
    properties: { name?: string; context?: string; type?: string; score?: number; citycode?: string };
  }[];
}

interface ProprietesPhoton {
  name?: string;
  city?: string;
  district?: string;
  locality?: string;
  street?: string;
  housenumber?: string;
  state?: string;
  country?: string;
  osm_type?: 'N' | 'W' | 'R';
  osm_id?: number;
  osm_value?: string;
  extra?: { cuisine?: string };
}

interface ResultatsPhoton {
  features: {
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: ProprietesPhoton;
  }[];
}

interface ElementOverpass {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface ResultatsOverpass {
  elements: ElementOverpass[];
  remark?: string;
}

const PREFIXES_OSM = { node: 'N', way: 'W', relation: 'R' } as const;

@Injectable({ providedIn: 'root' })
export class RechercheCarteService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'https://photon.komoot.io';

  async villes(texte: string): Promise<VilleCarte[]> {
    const q = texte.trim();
    try {
      const params = new HttpParams({ fromObject: { q, type: 'municipality', limit: '6' } });
      const data = await firstValueFrom(
        this.http.get<ResultatsCommunesIgn>('https://data.geopf.fr/geocodage/search', { params, timeout: 3500 }),
      );
      const communes = new Map<string, VilleCarte>();
      for (const { geometry, properties } of data.features) {
        const [longitude, latitude] = geometry.coordinates;
        if (properties.type !== 'municipality' || !properties.name ||
            (properties.score ?? 0) < .64 || !Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
        const id = properties.citycode ?? properties.name;
        if (!communes.has(id)) communes.set(id, {
          nom: properties.name,
          description: properties.context ?? 'France',
          coordonnees: presenterCoordonnees(latitude, longitude),
          source: 'IGN',
        });
      }
      if (communes.size) return [...communes.values()];
    } catch {
      // Photon couvre aussi les villes hors de France et sert de relais pour l’IGN.
    }

    const params = new HttpParams({
      fromObject: {
        q,
        limit: '6',
        lang: 'fr',
        layer: ['city', 'locality'],
      },
    });
    const data = await firstValueFrom(
      this.http.get<ResultatsPhoton>(this.endpoint + '/api', { params, timeout: 5000 }),
    );

    return data.features.flatMap(({ geometry, properties }) => {
      const nom = properties.name ?? properties.city;
      if (!nom) return [];

      const [longitude, latitude] = geometry.coordinates;
      return [
        {
          nom,
          description: [properties.state, properties.country]
            .filter((valeur) => valeur && valeur !== nom)
            .join(' · '),
          coordonnees: presenterCoordonnees(latitude, longitude),
        },
      ];
    });
  }

  /**
   * Recherche les lieux OpenStreetMap autour d’un point via Overpass, avec Photon en secours.
   *
   * @param centre - Coordonnées du centre de la recherche.
   * @param rayon - Rayon de recherche en kilomètres.
   * @param signal - Annulation si la carte se déplace vers une autre zone.
   */
  async etablissements(centre: CoordonneesDto, rayon: number, signal: AbortSignal): Promise<LieuCarte[]> {
    signal.throwIfAborted();
    try {
      return await this.etablissementsOverpass(centre, rayon, signal);
    } catch {
      signal.throwIfAborted();
      return this.etablissementsPhoton(centre, rayon, signal);
    }
  }

  private async etablissementsOverpass(
    centre: CoordonneesDto,
    rayon: number,
    signal: AbortSignal,
  ): Promise<LieuCarte[]> {
    const metres = Math.round(rayon * 1000);
    const zone = [metres, centre.latitude.toFixed(5), centre.longitude.toFixed(5)].join(',');
    const requete =
      '[out:json][timeout:7];' +
      'nwr["amenity"~"^(restaurant|fast_food|bar|cafe)$"]["name"](around:' +
      zone +
      ');out center;';
    const params = new HttpParams().set('data', requete);
    const data = await firstValueFrom(
      this.http.get<ResultatsOverpass>('https://overpass.private.coffee/api/interpreter', {
        params,
        timeout: 5500,
      }).pipe(takeUntil(fromEvent(signal, 'abort'))),
    );
    if (data.remark || !Array.isArray(data.elements)) {
      throw new Error('Résultats Overpass incomplets.');
    }

    return data.elements.flatMap(({ id, type, lat, lon, center, tags }) => {
      const nom = tags?.['name:fr']?.trim() || tags?.['name']?.trim();
      const categorie = tags?.['amenity'];
      const latitude = center?.lat ?? lat;
      const longitude = center?.lon ?? lon;
      if (
        !nom ||
        !tags ||
        (categorie !== 'restaurant' &&
          categorie !== 'fast_food' &&
          categorie !== 'bar' &&
          categorie !== 'cafe') ||
        typeof latitude !== 'number' ||
        typeof longitude !== 'number' ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        return [];
      }

      const rue = [tags['addr:housenumber'], tags['addr:street'] ?? tags['addr:place']]
        .filter(Boolean)
        .join(' ');
      const ville = tags['addr:city'];
      return [
        {
          osmId: PREFIXES_OSM[type] + id,
          nom,
          type: categorie === 'fast_food' ? 'restaurant' : categorie,
          rue: [rue, ville].filter(Boolean).join(', ') || undefined,
          quartier:
            tags['addr:neighbourhood'] ?? tags['addr:suburb'] ?? tags['addr:district'] ?? ville,
          specialite: tags['cuisine']?.replaceAll('_', ' ').replaceAll(';', ', '),
          coordonnees: presenterCoordonnees(latitude, longitude),
        },
      ];
    });
  }

  private async etablissementsPhoton(
    centre: CoordonneesDto,
    rayon: number,
    signal: AbortSignal,
  ): Promise<LieuCarte[]> {
    const params = new HttpParams({
      fromObject: {
        lat: centre.latitude.toFixed(5),
        lon: centre.longitude.toFixed(5),
        radius: rayon.toFixed(2),
        limit: '30',
        lang: 'fr',
        osm_tag: ['amenity:restaurant', 'amenity:bar', 'amenity:cafe'],
      },
    });
    const data = await firstValueFrom(
      this.http.get<ResultatsPhoton>(this.endpoint + '/reverse', { params, timeout: 5500 })
        .pipe(takeUntil(fromEvent(signal, 'abort'))),
    );
    const types: Record<string, TypeLieu> = { restaurant: 'restaurant', bar: 'bar', cafe: 'cafe' };

    return data.features.flatMap(({ geometry, properties }) => {
      const nom = properties.name?.trim();
      const type = properties.osm_value && types[properties.osm_value];
      if (!nom || !type || !properties.osm_type || !properties.osm_id) return [];
      const [longitude, latitude] = geometry.coordinates;
      const rue = [properties.housenumber, properties.street].filter(Boolean).join(' ');
      return [
        {
          osmId: properties.osm_type + properties.osm_id,
          nom,
          type,
          rue: [rue, properties.city].filter(Boolean).join(', ') || undefined,
          quartier: properties.locality ?? properties.district ?? properties.city,
          specialite: properties.extra?.cuisine?.replaceAll('_', ' ').replaceAll(';', ', '),
          coordonnees: presenterCoordonnees(latitude, longitude),
        },
      ];
    });
  }
}
