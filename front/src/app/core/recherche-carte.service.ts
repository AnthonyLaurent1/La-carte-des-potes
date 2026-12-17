import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { CoordonneesDto, TypeLieu } from '@carte-des-potes/shared';
import { firstValueFrom } from 'rxjs';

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

@Injectable({ providedIn: 'root' })
export class RechercheCarteService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'https://photon.komoot.io';

  async villes(texte: string): Promise<VilleCarte[]> {
    const params = new HttpParams({
      fromObject: {
        q: texte.trim(),
        limit: '6',
        lang: 'fr',
        layer: ['city', 'locality'],
      },
    });
    const data = await firstValueFrom(
      this.http.get<ResultatsPhoton>(this.endpoint + '/api', { params, timeout: 8000 }),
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
          coordonnees: { latitude, longitude },
        },
      ];
    });
  }

  async etablissements(centre: CoordonneesDto, rayon: number): Promise<LieuCarte[]> {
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
      this.http.get<ResultatsPhoton>(this.endpoint + '/reverse', { params, timeout: 9000 }),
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
          coordonnees: { latitude, longitude },
        },
      ];
    });
  }
}
