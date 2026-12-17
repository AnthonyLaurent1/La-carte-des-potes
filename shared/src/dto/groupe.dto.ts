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
