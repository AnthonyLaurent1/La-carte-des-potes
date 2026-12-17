import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, MoreThan, type EntityManager, type Repository } from 'typeorm';
import type { RoleGroupe } from '@carte-des-potes/shared';
import { GroupeEntity } from './entities/groupe.entity.js';
import { InvitationEntity } from './entities/invitation.entity.js';
import { MembreGroupeEntity } from './entities/membre-groupe.entity.js';

@Injectable()
export class GroupesRepository {
  constructor(
    @InjectRepository(MembreGroupeEntity)
    private readonly membres: Repository<MembreGroupeEntity>,
    @InjectRepository(InvitationEntity)
    private readonly invitations: Repository<InvitationEntity>,
  ) {}

  trouverMembre(groupeId: string, utilisateurId: string, manager?: EntityManager) {
    const membres = manager?.getRepository(MembreGroupeEntity) ?? this.membres;
    return membres.findOneBy({ groupeId, utilisateurId });
  }

  listerPourUtilisateur(utilisateurId: string) {
    return this.membres.find({
      where: { utilisateurId },
      relations: { groupe: true },
      order: { groupe: { nom: 'ASC' }, groupeId: 'ASC' },
    });
  }

  listerMembres(groupeIds: string[], manager?: EntityManager) {
    const membres = manager?.getRepository(MembreGroupeEntity) ?? this.membres;
    return membres.find({
      where: { groupeId: In(groupeIds) },
      relations: { utilisateur: true },
      order: { utilisateurId: 'ASC' },
    });
  }

  creerGroupe(nom: string, manager: EntityManager) {
    const groupes = manager.getRepository(GroupeEntity);
    return groupes.save(groupes.create({ nom }));
  }

  ajouterMembre(
    groupeId: string,
    utilisateurId: string,
    role: RoleGroupe,
    manager: EntityManager,
  ) {
    return manager.getRepository(MembreGroupeEntity).insert({
      groupeId,
      utilisateurId,
      role,
    });
  }

  creerInvitation(groupeId: string, empreinte: string, expireLe: Date) {
    return this.invitations.insert({ groupeId, empreinte, expireLe });
  }

  trouverInvitation(empreinte: string, manager: EntityManager) {
    return manager.getRepository(InvitationEntity).findOneBy({ empreinte });
  }

  consommerInvitation(empreinte: string, maintenant: Date, manager: EntityManager) {
    return manager.getRepository(InvitationEntity).update(
      { empreinte, utiliseeLe: IsNull(), expireLe: MoreThan(maintenant) },
      { utiliseeLe: maintenant },
    );
  }
}