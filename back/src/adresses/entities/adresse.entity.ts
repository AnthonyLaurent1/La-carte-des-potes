import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import type { TypeLieu } from '@carte-des-potes/shared';
import { GroupeEntity } from '../../groupes/entities/groupe.entity.js';

@Entity('adresses')
@Index(['groupeId', 'quartier'])
@Index('uq_adresse_groupe_osm', ['groupeId', 'osmId'], { unique: true })
@Unique('uq_adresse_groupe_nom_rue', ['groupeId', 'nom', 'rue'])
export class AdresseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  groupeId!: string;

  @ManyToOne(() => GroupeEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupeId' })
  groupe!: Relation<GroupeEntity>;

  @Column({ type: 'text', collation: 'NOCASE' })
  nom!: string;

  @Column('text')
  type!: TypeLieu;

  @Column({ type: 'text', collation: 'NOCASE' })
  rue!: string;

  @Column('text')
  quartier!: string;

  @Column({ type: 'real', nullable: true })
  budgetParPersonne!: number | null;

  @Column({ type: 'text', nullable: true })
  osmId!: string | null;

  @Column('text')
  specialite!: string;

  @Column('real')
  latitude!: number;

  @Column('real')
  longitude!: number;
}