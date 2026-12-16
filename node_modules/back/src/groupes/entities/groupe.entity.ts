import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('groupes')
export class GroupeEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  nom!: string;
}