import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('utilisateurs')
export class UtilisateurEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  pseudo!: string;

  @Column('text', { nullable: true, unique: true })
  email!: string | null;

  @Column('text', { nullable: true, select: false })
  motDePasseHash!: string | null;
}
