import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import type {
  AvisAvecAuteurDto,
  CoordonneesDto,
  CreerAdresseDto,
  DetailAdresseDto,
  EnregistrerAvisDto,
  FiltresAdresseDto,
  GroupeMembreDto,
  ModifierAdresseDto,
  ResumeAdresseDto,
  UtilisateurPublicDto,
} from '@carte-des-potes/shared';
import { firstValueFrom } from 'rxjs';

export interface Session {
  accessToken: string;
  utilisateur: UtilisateurPublicDto;
}

export interface Invitation {
  code: string;
  expireLe: string;
}

export interface ResultatGeocodage {
  libelle: string;
  coordonnees: CoordonneesDto;
}

const sessionKey = 'carte-des-potes.session';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly session = signal(this.lireSession());

  async authentifier(email: string, motDePasse: string, pseudo?: string) {
    const inscription = pseudo !== undefined;
    const session = await firstValueFrom(
      this.http.post<Session>(
        inscription ? '/api/auth/register' : '/api/auth/login',
        inscription ? { email, motDePasse, pseudo } : { email, motDePasse },
      ),
    );
    sessionStorage.setItem(sessionKey, JSON.stringify(session));
    this.session.set(session);
  }

  deconnecter() {
    sessionStorage.removeItem(sessionKey);
    this.session.set(null);
  }

  groupes() {
    return firstValueFrom(this.http.get<GroupeMembreDto[]>('/api/groups', this.options()));
  }

  creerGroupe(nom: string) {
    return firstValueFrom(this.http.post<GroupeMembreDto>('/api/groups', { nom }, this.options()));
  }

  rejoindreGroupe(code: string) {
    return firstValueFrom(
      this.http.post<{ groupeId: string }>('/api/groups/join', { code }, this.options()),
    );
  }

  inviter(groupeId: string) {
    return firstValueFrom(
      this.http.post<Invitation>(`/api/groups/${groupeId}/invitations`, null, this.options()),
    );
  }

  adresses(groupeId: string, filtres: FiltresAdresseDto) {
    let params = new HttpParams();
    if (filtres.quartier) params = params.set('quartier', filtres.quartier);
    if (filtres.budgetMax !== undefined) params = params.set('budgetMax', filtres.budgetMax);
    if (filtres.type) params = params.set('type', filtres.type);
    if (filtres.osmId) params = params.set('osmId', filtres.osmId);
    return firstValueFrom(
      this.http.get<ResumeAdresseDto[]>(this.chemin(groupeId), {
        ...this.options(),
        params,
      }),
    );
  }

  fiche(groupeId: string, adresseId: string) {
    return firstValueFrom(
      this.http.get<DetailAdresseDto>(this.chemin(groupeId, adresseId), this.options()),
    );
  }

  creerAdresse(groupeId: string, input: CreerAdresseDto) {
    return firstValueFrom(
      this.http.post<DetailAdresseDto>(this.chemin(groupeId), input, this.options()),
    );
  }

  modifierAdresse(groupeId: string, adresseId: string, input: ModifierAdresseDto) {
    return firstValueFrom(
      this.http.patch<DetailAdresseDto>(this.chemin(groupeId, adresseId), input, this.options()),
    );
  }

  enregistrerAvis(groupeId: string, adresseId: string, input: EnregistrerAvisDto) {
    return firstValueFrom(
      this.http.put<AvisAvecAuteurDto>(
        this.chemin(groupeId, adresseId) + '/reviews/me',
        input,
        this.options(),
      ),
    );
  }

  async geocoder(rue: string): Promise<ResultatGeocodage[]> {
    interface Reponse {
      features: Array<{
        geometry: { coordinates: [number, number] };
        properties: { label: string };
      }>;
    }

    const resultat = await firstValueFrom(
      this.http.get<Reponse>('https://data.geopf.fr/geocodage/search', {
        params: { q: rue, limit: 5, index: 'address' },
        timeout: 8000,
      }),
    );
    return resultat.features.map(({ geometry, properties }) => ({
      libelle: properties.label,
      coordonnees: { latitude: geometry.coordinates[1], longitude: geometry.coordinates[0] },
    }));
  }

  private chemin(groupeId: string, adresseId?: string) {
    return `/api/groups/${groupeId}/places${adresseId ? '/' + adresseId : ''}`;
  }

  private options() {
    return { headers: { Authorization: 'Bearer ' + (this.session()?.accessToken ?? '') } };
  }

  private lireSession(): Session | null {
    try {
      return JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null') as Session | null;
    } catch {
      return null;
    }
  }
}

export function messageApi(erreur: unknown, defaut: string): string {
  if (!(erreur instanceof HttpErrorResponse)) return defaut;
  if (erreur.status === 0 || erreur.status === 502 || erreur.status === 503) {
    return 'Le serveur est indisponible. Réessaie dans un instant.';
  }
  const message: unknown = erreur.error?.message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) {
    return 'Vérifie les champs renseignés et réessaie.';
  }
  return defaut;
}
