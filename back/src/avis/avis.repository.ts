import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import type { EnregistrerAvisDto } from '@carte-des-potes/shared';
import { AdresseEntity } from '../adresses/entities/adresse.entity.js';
import { AvisEntity } from './entities/avis.entity.js';

interface AvisPourResume {
  adresseId: string;
  auteurId: string;
  pseudo: string;
  note: number;
  commentaire: string;
}

@Injectable()
export class AvisRepository {
  constructor(@InjectRepository(AvisEntity) private readonly repository: Repository<AvisEntity>) {}

  lister(adresseId: string, manager?: EntityManager) {
    const repository = manager?.getRepository(AvisEntity) ?? this.repository;

    return repository.find({
      where: { adresseId },
      relations: { auteur: true },
      order: { creeLe: 'DESC', id: 'ASC' },
    });
  }

  pourResumeDuGroupe(groupeId: string) {
    return this.repository
      .createQueryBuilder('avis')
      .innerJoin(AdresseEntity, 'adresse', 'adresse.id = avis.adresseId')
      .innerJoin('avis.auteur', 'auteur')
      .where('adresse.groupeId = :groupeId', { groupeId })
      .select('avis.adresseId', 'adresseId')
      .addSelect('avis.auteurId', 'auteurId')
      .addSelect('auteur.pseudo', 'pseudo')
      .addSelect('avis.note', 'note')
      .addSelect('avis.commentaire', 'commentaire')
      .orderBy('avis.note', 'DESC')
      .addOrderBy('avis.creeLe', 'ASC')
      .addOrderBy('avis.id', 'ASC')
      .getRawMany<AvisPourResume>();
  }

  async enregistrer(adresseId: string, auteurId: string, input: EnregistrerAvisDto, manager: EntityManager) {
    const repository = manager.getRepository(AvisEntity);

    await repository.upsert(
      {
        adresseId,
        auteurId,
        note: input.note,
        commentaire: input.commentaire,
      },
      ['adresseId', 'auteurId'],
    );

    return repository.findOneOrFail({
      where: { adresseId, auteurId },
      relations: { auteur: true },
    });
  }
}