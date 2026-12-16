import type {
  AdresseDto,
  CoordonneesDto,
  DetailAdresseDto,
  ResumeAdresseDto,
} from '../dto/adresse.dto.js';
import { presenterAvis } from './avis.presenter.js';

type SourceAdresse = Omit<AdresseDto, 'coordonnees'> & CoordonneesDto;
type SourceAvis = Parameters<typeof presenterAvis>[0];
type StatistiquesAvis = Pick<ResumeAdresseDto, 'nombreAvis' | 'noteMoyenne'>;

function presenterChampsCommuns(adresse: SourceAdresse) {
  return {
    id: adresse.id,
    nom: adresse.nom,
    type: adresse.type,
    quartier: adresse.quartier,
    budgetParPersonne: adresse.budgetParPersonne,
    coordonnees: {
      latitude: adresse.latitude,
      longitude: adresse.longitude,
    },
  };
}

export function presenterResumeAdresse(adresse: SourceAdresse, statistiques: StatistiquesAvis): ResumeAdresseDto {
  return {
    ...presenterChampsCommuns(adresse),
    nombreAvis: statistiques.nombreAvis,
    noteMoyenne: statistiques.noteMoyenne,
  };
}

export function presenterDetailAdresse(adresse: SourceAdresse, avis: readonly SourceAvis[]): DetailAdresseDto {
  return {
    ...presenterChampsCommuns(adresse),
    groupeId: adresse.groupeId,
    rue: adresse.rue,
    specialite: adresse.specialite,
    avis: avis.map(presenterAvis),
  };
}
