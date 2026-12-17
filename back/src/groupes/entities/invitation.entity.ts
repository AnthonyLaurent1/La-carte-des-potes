import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { GroupeEntity } from './groupe.entity.js';

@Entity('invitations_groupes')
export class InvitationEntity {
  @PrimaryColumn('text')
  empreinte!: string;

  @Column('text')
  groupeId!: string;

  @ManyToOne(() => GroupeEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupeId' })
  groupe!: Relation<GroupeEntity>;

  @Column({ type: Date })
  expireLe!: Date;

  @Column({ type: Date, nullable: true })
  utiliseeLe!: Date | null;
}