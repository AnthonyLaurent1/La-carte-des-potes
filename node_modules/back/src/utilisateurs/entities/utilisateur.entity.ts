import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('utilisateurs')
export class UtilisateurEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  pseudo!: string;
}