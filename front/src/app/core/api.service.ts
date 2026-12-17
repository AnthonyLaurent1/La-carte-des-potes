import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import {
  estSessionDto,
  presenterCoordonnees,
  type AdhesionGroupeDto,
  type AvisAvecAuteurDto,
  type ConnexionDto,
  type CoordonneesDto,
  type CreerAdresseDto,
  type CreerGroupeDto,
  type DetailAdresseDto,
  type EnregistrerAvisDto,
  type FiltresAdresseDto,
  type GroupeMembreDto,
  type InscriptionDto,
  type InvitationDto,
  type ModifierAdresseDto,
  type RejoindreGroupeDto,
  type ResumeAdresseDto,
  type SessionDto,
} from '@carte-des-potes/shared';
import { firstValueFrom } from 'rxjs';

export interface ResultatGeocodage {
  libelle: string;
  coordonnees: CoordonneesDto;
}

const sessionKey = 'carte-des-potes.session';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly session = signal(this.lireSession());

  /**
   * Ouvre une session et la conserve pour l’onglet après validation de la réponse.
   *
   * @param email - Adresse de connexion.
   * @param motDePasse - Mot de passe transmis à l’API.
   * @param pseudo - Pseudo fourni lors d’une inscription.
   */
  async authentifier(email: string, motDePasse: string, pseudo?: string) {
    const identifiants: ConnexionDto | InscriptionDto =
      pseudo === undefined ? { email, motDePasse } : { email, motDePasse, pseudo };
    const session = await firstValueFrom(
      this.http.post<unknown>(
        'pseudo' in identifiants ? '/api/auth/register' : '/api/auth/login',
        identifiants,
      ),
    );
    if (!estSessionDto(session)) {
      throw new Error('La réponse de connexion ne contient pas une session valide.');
    }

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
    const groupe: CreerGroupeDto = { nom };
    return firstValueFrom(this.http.post<GroupeMembreDto>('/api/groups', groupe, this.options()));
  }

  rejoindreGroupe(code: string) {
    const invitation: RejoindreGroupeDto = { code };
    return firstValueFrom(
      this.http.post<AdhesionGroupeDto>('/api/groups/join', invitation, this.options()),
    );
  }

  inviter(groupeId: string) {
    return firstValueFrom(
      this.http.post<InvitationDto>(`/api/groups/${groupeId}/invitations`, null, this.options()),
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
    return resultat.features.map(({ geometry: { coordinates: [longitude, latitude] }, properties }) => ({
      libelle: properties.label,
      coordonnees: presenterCoordonnees(latitude, longitude),
    }));
  }

  private chemin(groupeId: string, adresseId?: string) {
    return `/api/groups/${groupeId}/places${adresseId ? '/' + adresseId : ''}`;
  }

  private options() {
    return { headers: { Authorization: 'Bearer ' + (this.session()?.accessToken ?? '') } };
  }

  private lireSession(): SessionDto | null {
    try {
      const valeur: unknown = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
      return estSessionDto(valeur) ? valeur : null;
    } catch {
      return null;
    }
  }
}

/**
 * Traduit une erreur inconnue en message pour l’interface après vérification de son type.
 *
 * @param erreur - Erreur interceptée par l’appelant.
 * @param defaut - Message affiché si aucun détail exploitable n’est disponible.
 */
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
