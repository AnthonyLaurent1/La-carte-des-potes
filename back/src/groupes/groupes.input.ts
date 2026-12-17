import { IsString, Matches, MaxLength } from 'class-validator';

export class CreerGroupeInput {
  @IsString()
  @Matches(/\S/)
  @MaxLength(80)
  nom!: string;
}

export class RejoindreGroupeInput {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  code!: string;
}