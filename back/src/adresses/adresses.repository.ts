import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Raw, type EntityManager, type Repository } from 'typeorm';
import type {
  CreerAdresseDto,
  FiltresAdresseDto,
  ModifierAdresseDto,
} from '@carte-des-potes/shared';
import { AdresseEntity } from './entities/adresse.entity.js';

@Injectable()
export class AdressesRepository {
  constructor(@InjectRepository(AdresseEntity) private readonly repository: Repository<AdresseEntity>) {}

  lister(groupeId: string, filtres: FiltresAdresseDto) {
    return this.repository.find({
      where: {
        groupeId,
        ...(filtres.osmId !== undefined ? { osmId: filtres.osmId } : {}),
        ...(filtres.quartier !== undefined ? { quartier: filtres.quartier } : {}),
        ...(filtres.type !== undefined ? { type: filtres.type } : {}),
        ...(filtres.budgetMax !== undefined
          ? { budgetParPersonne: LessThanOrEqual(filtres.budgetMax) }
          : {}),
      },
      order: { nom: 'ASC', id: 'ASC' },
    });
  }

  trouver(groupeId: string, adresseId: string) {
    return this.repository.findOneBy({ id: adresseId, groupeId });
  }

  trouverDoublon(groupeId: string, nom: string, rue: string, osmId?: string) {
    if (osmId) return this.repository.findOneBy({ groupeId, osmId });
    return this.repository.findOneBy({
      groupeId,
      nom: Raw((colonne) => `lower(${colonne}) = lower(:nom)`, { nom: nom.trim() }),
      rue: Raw((colonne) => `lower(${colonne}) = lower(:rue)`, { rue: rue.trim() }),
    });
  }

  creer(groupeId: string, lieu: Omit<CreerAdresseDto, 'premierAvis'>, manager: EntityManager) {
    const { coordonnees, ...champs } = lieu;
    const repository = manager.getRepository(AdresseEntity);

    return repository.save(
      repository.create({
        ...champs,
        nom: champs.nom.trim(),
        rue: champs.rue.trim(),
        groupeId,
        latitude: coordonnees.latitude,
        longitude: coordonnees.longitude,
      }),
    );
  }

  modifier(groupeId: string, adresseId: string, champs: ModifierAdresseDto) {
    return this.repository.update({ id: adresseId, groupeId }, champs);
  }
}