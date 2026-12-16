import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import type { TypeLieu } from '@carte-des-potes/shared';
import { GroupeEntity } from '../../groupes/entities/groupe.entity.js';

@Entity('adresses')
@Index(['groupeId', 'quartier'])
export class AdresseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  groupeId!: string;

  @ManyToOne(() => GroupeEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupeId' })
  groupe!: Relation<GroupeEntity>;

  @Column('text')
  nom!: string;

  @Column('text')
  type!: TypeLieu;

  @Column('text')
  rue!: string;

  @Column('text')
  quartier!: string;

  @Column('real')
  budgetParPersonne!: number;

  @Column('text')
  specialite!: string;

  @Column('real')
  latitude!: number;

  @Column('real')
  longitude!: number;
}