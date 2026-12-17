import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { UtilisateurEntity } from './entities/utilisateur.entity.js';

@Injectable()
export class UtilisateursRepository {
  constructor(
    @InjectRepository(UtilisateurEntity)
    private readonly utilisateurs: Repository<UtilisateurEntity>,
  ) {}

  creer(pseudo: string, email: string, motDePasseHash: string) {
    return this.utilisateurs.save(
      this.utilisateurs.create({ pseudo, email, motDePasseHash }),
    );
  }

  trouverPourConnexion(email: string) {
    return this.utilisateurs
      .createQueryBuilder('utilisateur')
      .addSelect('utilisateur.motDePasseHash')
      .where('utilisateur.email = :email', { email })
      .getOne();
  }
}
