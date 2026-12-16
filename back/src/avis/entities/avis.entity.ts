import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import type { Note } from '@carte-des-potes/shared';
import { AdresseEntity } from '../../adresses/entities/adresse.entity.js';
import { UtilisateurEntity } from '../../utilisateurs/entities/utilisateur.entity.js';

@Entity('avis')
@Unique('uq_avis_adresse_auteur', ['adresseId', 'auteurId'])
@Check('ck_avis_note', '"note" IN (1, 2, 3, 4, 5)')
export class AvisEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  adresseId!: string;

  @ManyToOne(() => AdresseEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'adresseId' })
  adresse!: Relation<AdresseEntity>;

  @Column('text')
  auteurId!: string;

  @ManyToOne(() => UtilisateurEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'auteurId' })
  auteur!: Relation<UtilisateurEntity>;

  @Column('integer')
  note!: Note;

  @Column('text')
  commentaire!: string;

  @CreateDateColumn({ type: 'datetime' })
  creeLe!: Date;
}