import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import type { RoleGroupe } from '@carte-des-potes/shared';
import { UtilisateurEntity } from '../../utilisateurs/entities/utilisateur.entity.js';
import { GroupeEntity } from './groupe.entity.js';

@Entity('membres_groupes')
export class MembreGroupeEntity {
  @PrimaryColumn('text')
  groupeId!: string;

  @PrimaryColumn('text')
  utilisateurId!: string;

  @Column('text', { default: 'membre' })
  role!: RoleGroupe;

  @ManyToOne(() => GroupeEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupeId' })
  groupe!: Relation<GroupeEntity>;

  @ManyToOne(() => UtilisateurEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'utilisateurId' })
  utilisateur!: Relation<UtilisateurEntity>;
}