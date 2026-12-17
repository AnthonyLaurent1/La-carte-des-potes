import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import {
  presenterUtilisateurPublic,
  type AdhesionGroupeDto,
  type GroupeMembreDto,
  type InvitationDto,
  type UtilisateurPublicDto,
} from '@carte-des-potes/shared';
import { GroupesRepository } from './groupes.repository.js';

function empreinteCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

@Injectable()
export class GroupesService {
  constructor(
    private readonly groupes: GroupesRepository,
    private readonly dataSource: DataSource,
  ) {}

  async lister(utilisateurId: string): Promise<GroupeMembreDto[]> {
    const adhesions = await this.groupes.listerPourUtilisateur(utilisateurId);

    if (adhesions.length === 0) return [];

    const membres = await this.groupes.listerMembres(adhesions.map(membre => membre.groupeId));
    const parGroupe = new Map<string, UtilisateurPublicDto[]>();
    for (const { groupeId, utilisateur } of membres) {
      const profils = parGroupe.get(groupeId) ?? [];
      profils.push(presenterUtilisateurPublic(utilisateur));
      parGroupe.set(groupeId, profils);
    }

    return adhesions.map(({ groupe, role }) => {
      const membres = parGroupe.get(groupe.id) ?? [];
      return { id: groupe.id, nom: groupe.nom, role, nombreMembres: membres.length, membres };
    });
  }

  creer(utilisateurId: string, nom: string): Promise<GroupeMembreDto> {
    return this.dataSource.transaction(async manager => {
      const groupe = await this.groupes.creerGroupe(nom.trim(), manager);
      await this.groupes.ajouterMembre(groupe.id, utilisateurId, 'admin', manager);

      const [{ utilisateur }] = await this.groupes.listerMembres([groupe.id], manager);
      const membres = [presenterUtilisateurPublic(utilisateur)];
      return { id: groupe.id, nom: groupe.nom, role: 'admin' as const, nombreMembres: 1, membres };
    });
  }

  async inviter(groupeId: string, utilisateurId: string): Promise<InvitationDto> {
    const membre = await this.groupes.trouverMembre(groupeId, utilisateurId);

    if (membre?.role !== 'admin') {
      throw new ForbiddenException('Seul un admin peut inviter un membre.');
    }

    const code = randomBytes(32).toString('hex');
    const expireLe = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.groupes.creerInvitation(groupeId, empreinteCode(code), expireLe);

    return { code, expireLe: expireLe.toISOString() };
  }

  rejoindre(utilisateurId: string, code: string): Promise<AdhesionGroupeDto> {
    return this.dataSource.transaction(async manager => {
      const empreinte = empreinteCode(code);
      const invitation = await this.groupes.trouverInvitation(empreinte, manager);

      if (!invitation) {
        throw new NotFoundException('Invitation invalide ou expirée.');
      }

      const dejaMembre = await this.groupes.trouverMembre(
        invitation.groupeId,
        utilisateurId,
        manager,
      );

      if (dejaMembre) {
        return { groupeId: invitation.groupeId, role: dejaMembre.role };
      }

      const resultat = await this.groupes.consommerInvitation(
        empreinte,
        new Date(),
        manager,
      );

      if (resultat.affected !== 1) {
        throw new NotFoundException('Invitation invalide ou expirée.');
      }

      await this.groupes.ajouterMembre(
        invitation.groupeId,
        utilisateurId,
        'membre',
        manager,
      );

      return { groupeId: invitation.groupeId, role: 'membre' as const };
    });
  }
}