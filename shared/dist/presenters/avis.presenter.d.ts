import type { AvisAvecAuteurDto } from '../dto/avis.dto.js';
type SourceAvis = Omit<AvisAvecAuteurDto, 'creeLe'> & {
    creeLe: Date | string;
};
export declare function presenterAvis(avis: SourceAvis): AvisAvecAuteurDto;
export {};
