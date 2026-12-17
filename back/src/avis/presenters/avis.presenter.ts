import { Expose, Type } from 'class-transformer';
import type {
  AvisAvecAuteurDto,
  Note,
  UtilisateurPublicDto,
} from '@carte-des-potes/shared';

export class AuteurPresenter implements UtilisateurPublicDto {
  @Expose()
  id!: string;

  @Expose()
  pseudo!: string;
}

export class AvisPresenter implements AvisAvecAuteurDto {
  @Expose()
  id!: string;

  @Expose()
  note!: Note;

  @Expose()
  commentaire!: string;

  @Expose()
  creeLe!: string;

  @Expose()
  @Type(() => AuteurPresenter)
  auteur!: AuteurPresenter;
}
