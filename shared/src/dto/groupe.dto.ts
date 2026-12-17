export interface UtilisateurPublicDto {
  id: string;
  pseudo: string;
}

export interface GroupeDto {
  id: string;
  nom: string;
}

export type RoleGroupe = 'admin' | 'membre';

export interface GroupeMembreDto extends GroupeDto {
  role: RoleGroupe;
  nombreMembres: number;
  membres: UtilisateurPublicDto[];
}

export interface CreerGroupeDto {
  nom: string;
}

export interface RejoindreGroupeDto {
  code: string;
}

export interface AdhesionGroupeDto {
  groupeId: string;
  role: RoleGroupe;
}

export interface InvitationDto {
  code: string;
  expireLe: string;
}
