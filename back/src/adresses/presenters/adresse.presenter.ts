import { Expose, Type } from 'class-transformer';
import type {
  CoordonneesDto,
  DetailAdresseDto,
  ResumeAdresseDto,
  UtilisateurPublicDto,
  TypeLieu,
} from '@carte-des-potes/shared';
import { AuteurPresenter, AvisPresenter } from '../../avis/presenters/avis.presenter.js';

class CoordonneesPresenter implements CoordonneesDto {
  @Expose()
  latitude!: number;

  @Expose()
  longitude!: number;
}

class AdressePresenterBase {
  @Expose()
  id!: string;

  @Expose()
  nom!: string;

  @Expose()
  type!: TypeLieu;

  @Expose()
  quartier!: string;

  @Expose()
  budgetParPersonne!: number | null;

  @Expose()
  @Type(() => CoordonneesPresenter)
  coordonnees!: CoordonneesPresenter;
}

class RecommandationPresenter {
  @Expose()
  @Type(() => AuteurPresenter)
  auteur!: AuteurPresenter;

  @Expose()
  commentaire!: string;
}

export class ResumeAdressePresenter
  extends AdressePresenterBase
  implements ResumeAdresseDto
{
  @Expose()
  nombreAvis!: number;

  @Expose()
  osmId!: string | null;

  @Expose()
  noteMoyenne!: number | null;

  @Expose()
  @Type(() => AuteurPresenter)
  auteurs!: UtilisateurPublicDto[];

  @Expose()
  @Type(() => RecommandationPresenter)
  recommandation!: RecommandationPresenter | null;
}

export class DetailAdressePresenter
  extends AdressePresenterBase
  implements DetailAdresseDto
{
  @Expose()
  groupeId!: string;

  @Expose()
  rue!: string;

  @Expose()
  specialite!: string;

  @Expose()
  @Type(() => AvisPresenter)
  avis!: AvisPresenter[];
}
