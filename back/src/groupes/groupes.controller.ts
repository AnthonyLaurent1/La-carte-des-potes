import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, UtilisateurId } from '../auth/auth.guard.js';
import { GroupesService } from './groupes.service.js';
import { CreerGroupeInput, RejoindreGroupeInput } from './groupes.input.js';

@UseGuards(AuthGuard)
@Controller('groups')
export class GroupesController {
  constructor(private readonly groupes: GroupesService) {}

  @Get()
  lister(@UtilisateurId() utilisateurId: string) {
    return this.groupes.lister(utilisateurId);
  }

  @Post()
  creer(
    @UtilisateurId() utilisateurId: string,
    @Body() input: CreerGroupeInput,
  ) {
    return this.groupes.creer(utilisateurId, input.nom);
  }

  @Post(':groupId/invitations')
  inviter(
    @UtilisateurId() utilisateurId: string,
    @Param('groupId', ParseUUIDPipe) groupeId: string,
  ) {
    return this.groupes.inviter(groupeId, utilisateurId);
  }

  @Post('join')
  rejoindre(
    @UtilisateurId() utilisateurId: string,
    @Body() input: RejoindreGroupeInput,
  ) {
    return this.groupes.rejoindre(utilisateurId, input.code);
  }
}