export interface Utilisateur {
  id: string;
  pseudo: string;
}

export interface Groupe {
  id: string;
  nom: string;
}

export interface MembreGroupe {
  groupeId: string;
  utilisateurId: string;
  role: 'admin' | 'membre';
}