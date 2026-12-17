import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, UtilisateurId } from '../auth/auth.guard.js';
import { EnregistrerAvisInput } from '../avis/enregistrer-avis.input.js';
import { AdressesService } from './adresses.service.js';
import {
  CreerAdresseInput,
  FiltrerAdressesInput,
  ModifierAdresseInput,
} from './adresse.input.js';

@UseGuards(AuthGuard)
@Controller('groups/:groupId/places')
export class AdressesController {
  constructor(private readonly adresses: AdressesService) {}

  @Get()
  lister(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Query() filtres: FiltrerAdressesInput,
  ) {
    return this.adresses.lister(groupeId, utilisateurId, filtres);
  }

  @Get(':placeId')
  lire(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Param('placeId', ParseUUIDPipe) adresseId: string,
  ) {
    return this.adresses.lire(groupeId, utilisateurId, adresseId);
  }

  @Post()
  creer(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Body() input: CreerAdresseInput,
  ) {
    return this.adresses.creer(groupeId, utilisateurId, input);
  }

  @Patch(':placeId')
  modifier(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Param('placeId', ParseUUIDPipe) adresseId: string,
    @Body() input: ModifierAdresseInput,
  ) {
    return this.adresses.modifier(groupeId, utilisateurId, adresseId, input);
  }

  @Put(':placeId/reviews/me')
  enregistrerMonAvis(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Param('placeId', ParseUUIDPipe) adresseId: string,
    @Body() input: EnregistrerAvisInput,
  ) {
    return this.adresses.enregistrerMonAvis(groupeId, utilisateurId, adresseId, input);
  }
}
