import { IsIn, IsString, Matches, MaxLength } from 'class-validator';
import {
  NOTES,
  type EnregistrerAvisDto,
  type Note,
} from '@carte-des-potes/shared';

export class EnregistrerAvisInput implements EnregistrerAvisDto {
  @IsIn([...NOTES])
  note!: Note;

  @IsString()
  @Matches(/\S/)
  @MaxLength(280)
  commentaire!: string;
}