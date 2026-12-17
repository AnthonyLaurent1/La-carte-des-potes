import {
  IsEmail,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

import type { ConnexionDto, InscriptionDto } from '@carte-des-potes/shared';

export class ConnexionInput implements ConnexionDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(12, 128)
  motDePasse!: string;
}

export class InscriptionInput extends ConnexionInput implements InscriptionDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(60)
  pseudo!: string;
}