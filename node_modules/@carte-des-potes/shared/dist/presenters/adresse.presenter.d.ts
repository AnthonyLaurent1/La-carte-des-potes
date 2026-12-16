import type { AdresseDto, CoordonneesDto, DetailAdresseDto, ResumeAdresseDto } from '../dto/adresse.dto.js';
import { presenterAvis } from './avis.presenter.js';
type SourceAdresse = Omit<AdresseDto, 'coordonnees'> & CoordonneesDto;
type SourceAvis = Parameters<typeof presenterAvis>[0];
type StatistiquesAvis = Pick<ResumeAdresseDto, 'nombreAvis' | 'noteMoyenne'>;
export declare function presenterResumeAdresse(adresse: SourceAdresse, statistiques: StatistiquesAvis): ResumeAdresseDto;
export declare function presenterDetailAdresse(adresse: SourceAdresse, avis: readonly SourceAvis[]): DetailAdresseDto;
export {};
