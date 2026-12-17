import { PartialType, PickType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsIn,
  IsNumber,
  IsObject,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  TYPES_LIEU,
  type CoordonneesDto,
  type CreerAdresseDto,
  type FiltresAdresseDto,
  type ModifierAdresseDto,
  type TypeLieu,
} from '@carte-des-potes/shared';
import { EnregistrerAvisInput } from '../avis/enregistrer-avis.input.js';

class CoordonneesInput implements CoordonneesDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;
}

export class CreerAdresseInput implements CreerAdresseDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  nom!: string;

  @IsIn([...TYPES_LIEU])
  type!: TypeLieu;

  @IsString()
  @Matches(/\S/)
  @MaxLength(200)
  rue!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(80)
  quartier!: string;

  @ValidateIf((_objet, valeur) => valeur !== null)
  @IsNumber()
  @Min(0)
  budgetParPersonne!: number | null;

  @ValidateIf((_objet, valeur) => valeur !== undefined)
  @IsString()
  @Matches(/^[NWR][1-9]\d{0,19}$/)
  osmId?: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(160)
  specialite!: string;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => CoordonneesInput)
  coordonnees!: CoordonneesInput;

  @ValidateIf((_objet, valeur) => valeur !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => EnregistrerAvisInput)
  premierAvis?: EnregistrerAvisInput;
}

export class ModifierAdresseInput
  extends PartialType(
    PickType(CreerAdresseInput, [
      'nom',
      'budgetParPersonne',
      'specialite',
    ] as const),
    { skipNullProperties: false },
  )
  implements ModifierAdresseDto {}

export class FiltrerAdressesInput implements FiltresAdresseDto {
  @ValidateIf((_objet, valeur) => valeur !== undefined)
  @IsString()
  @Matches(/^[NWR][1-9]\d{0,19}$/)
  osmId?: string;

  @ValidateIf((_objet, valeur) => valeur !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(80)
  quartier?: string;

  @ValidateIf((_objet, valeur) => valeur !== undefined)
  @Transform(({ value }) => {
    if (typeof value !== 'string' || value.trim() === '') {
      return value;
    }

    return Number(value);
  })
  @IsNumber()
  @Min(0)
  budgetMax?: number;

  @ValidateIf((_objet, valeur) => valeur !== undefined)
  @IsIn([...TYPES_LIEU])
  type?: TypeLieu;
}
