import { IsString, Matches, MaxLength } from 'class-validator';

import type { CreerGroupeDto, RejoindreGroupeDto } from '@carte-des-potes/shared';

export class CreerGroupeInput implements CreerGroupeDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(80)
  nom!: string;
}

export class RejoindreGroupeInput implements RejoindreGroupeDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  code!: string;
}