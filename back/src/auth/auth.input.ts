import {
  IsEmail,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class ConnexionInput {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(12, 128)
  motDePasse!: string;
}

export class InscriptionInput extends ConnexionInput {
  @IsString()
  @Matches(/\S/)
  @MaxLength(60)
  pseudo!: string;
}