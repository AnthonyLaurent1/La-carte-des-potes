import type { DataSourceOptions } from 'typeorm';
import { AdresseEntity } from '../adresses/entities/adresse.entity.js';
import { AvisEntity } from '../avis/entities/avis.entity.js';
import { GroupeEntity } from '../groupes/entities/groupe.entity.js';
import { InvitationEntity } from '../groupes/entities/invitation.entity.js';
import { MembreGroupeEntity } from '../groupes/entities/membre-groupe.entity.js';
import { UtilisateurEntity } from '../utilisateurs/entities/utilisateur.entity.js';

const entities = [
  UtilisateurEntity,
  GroupeEntity,
  MembreGroupeEntity,
  InvitationEntity,
  AdresseEntity,
  AvisEntity,
];

export function optionsBase(): DataSourceOptions {
  const tests = process.env.NODE_ENV === 'test';
  const url = process.env.DATABASE_URL?.trim();

  if (!tests && url) {
    return {
      type: 'postgres',
      url,
      entities,
      synchronize: false,
      installExtensions: false,
      uuidExtension: 'pgcrypto',
      poolSize: 3,
    };
  }

  if (!tests && (process.env.NODE_ENV === 'production' || process.env.VERCEL)) {
    throw new Error('Configure DATABASE_URL pour la base PostgreSQL de production.');
  }

  return {
    type: 'better-sqlite3',
    database: tests ? ':memory:' : 'carte-des-potes.sqlite',
    entities,
    synchronize: true,
  };
}
