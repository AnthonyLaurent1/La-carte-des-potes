import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, of, switchMap, tap } from 'rxjs';

export interface PhotoLieu {
  url: string;
  source: string;
  attribution: string;
}

interface ElementOsm {
  tags?: Record<string, string>;
}

interface PhotoCommons {
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  extmetadata?: Record<string, { value?: string }>;
}

const TYPES_OSM: Record<string, string> = { N: 'node', W: 'way', R: 'relation' };

@Injectable({ providedIn: 'root' })
export class PhotoLieuService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, PhotoLieu | null>();

  /** Cherche un fichier Commons lié à l’établissement OSM exact. */
  trouver(osmId: string | null | undefined) {
    if (!osmId || !/^[NWR][1-9]\d*$/.test(osmId)) return of(null);
    const memoire = this.cache.get(osmId);
    if (memoire !== undefined) return of(memoire);

    const type = TYPES_OSM[osmId.charAt(0)];
    return this.http.get<{ elements?: ElementOsm[] }>(
      `https://api.openstreetmap.org/api/0.6/${type}/${osmId.slice(1)}.json`, { timeout: 3500 },
    ).pipe(
      map((resultat) => resultat.elements?.[0]?.tags),
      switchMap((tags) => {
        const fichier = this.fichierCommons(tags?.['wikimedia_commons']) ??
          this.fichierCommons(tags?.['image']);
        const photo = fichier ? this.lirePhoto(fichier) : of(null);
        return photo.pipe(switchMap((photo) => photo ? of(photo) : this.photoWikidata(tags?.['wikidata'])));
      }),
      tap((photo) => {
        if (this.cache.size >= 100) {
          const premier = this.cache.keys().next().value;
          if (premier !== undefined) this.cache.delete(premier);
        }
        this.cache.set(osmId, photo);
      }),
      catchError(() => of(null)),
    );
  }

  private fichierCommons(tag: string | undefined) {
    const valeur = tag?.trim();
    if (!valeur) return null;
    const lien = /^https?:\/\/commons\.wikimedia\.org\/wiki\/((?:File|Image):[^?#]+)(?:[?#].*)?$/i.exec(valeur);
    const titre = lien ? decodeURIComponent(lien[1]!) : valeur;
    return /^(File|Image):.+/i.test(titre) ? titre : null;
  }

  private photoWikidata(id: string | undefined) {
    if (!id || !/^Q[1-9]\d*$/.test(id)) return of(null);
    return this.http.get<{
      claims?: { P18?: { rank?: string; mainsnak?: { datavalue?: { value?: unknown } } }[] };
    }>('https://www.wikidata.org/w/api.php', {
      params: { action: 'wbgetclaims', entity: id, property: 'P18', format: 'json', origin: '*' },
      timeout: 3500,
    }).pipe(switchMap(({ claims }) => {
      const images = claims?.P18?.filter(({ rank }) => rank !== 'deprecated') ?? [];
      const image = images.find(({ rank }) => rank === 'preferred') ?? images[0];
      const fichier = image?.mainsnak?.datavalue?.value;
      return typeof fichier === 'string' && fichier ? this.lirePhoto('File:' + fichier) : of(null);
    }));
  }

  private lirePhoto(fichier: string) {
    return this.http.get<{ query?: { pages?: { imageinfo?: PhotoCommons[] }[] } }>(
      'https://commons.wikimedia.org/w/api.php', {
        params: {
          action: 'query',
          titles: fichier,
          redirects: '1',
          prop: 'imageinfo',
          iiprop: 'url|mime|extmetadata',
          iiextmetadatafilter: 'Attribution|Artist|LicenseShortName',
          iiurlwidth: '640',
          format: 'json',
          formatversion: '2',
          origin: '*',
        },
        timeout: 3500,
      },
    ).pipe(map(({ query }): PhotoLieu | null => {
      const photo = query?.pages?.[0]?.imageinfo?.[0];
      const vignette = photo?.thumburl;
      if (!vignette || !/^https:\/\/(thumb|upload)\.wikimedia\.org\//.test(vignette) ||
          !photo?.descriptionurl?.startsWith('https://commons.wikimedia.org/') ||
          !/^(image\/(jpeg|png|webp))$/.test(photo.mime ?? '')) return null;
      const licence = photo.extmetadata?.['LicenseShortName']?.value;
      const auteur = photo.extmetadata?.['Attribution']?.value || photo.extmetadata?.['Artist']?.value;
      const auteurTexte = auteur?.replace(/<[^>]*>/g, '').trim();
      if (!licence || !/^(CC[- ](?:BY(?:[- ]SA)?\b|0)|Public domain$)/i.test(licence) ||
          (!auteurTexte && /^CC[- ]BY/i.test(licence))) return null;
      return {
        url: vignette,
        source: photo.descriptionurl,
        attribution: [auteurTexte, licence].filter(Boolean).join(' · '),
      };
    }));
  }
}
