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

const postgres = process.env.NODE_ENV !== 'test' && !!process.env.DATABASE_URL?.trim();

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

  @Column({ type: 'text', collation: postgres ? undefined : 'NOCASE' })
  nom!: string;

  @Column('text')
  type!: TypeLieu;

  @Column({ type: 'text', collation: postgres ? undefined : 'NOCASE' })
  rue!: string;

  @Column('text')
  quartier!: string;

  @Column({ type: postgres ? 'double precision' : 'real', nullable: true })
  budgetParPersonne!: number | null;

  @Column({ type: 'text', nullable: true })
  osmId!: string | null;

  @Column('text')
  specialite!: string;

  @Column(postgres ? 'double precision' : 'real')
  latitude!: number;

  @Column(postgres ? 'double precision' : 'real')
  longitude!: number;
}