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
import { plainToInstance } from 'class-transformer';
import { AuthGuard, UtilisateurId } from '../auth/auth.guard.js';
import { EnregistrerAvisInput } from '../avis/inputs/enregistrer-avis.input.js';
import { AvisPresenter } from '../avis/presenters/avis.presenter.js';
import { AdressesService } from './adresses.service.js';
import {
  CreerAdresseInput,
  FiltrerAdressesInput,
  ModifierAdresseInput,
} from './inputs/adresse.input.js';
import {
  DetailAdressePresenter,
  ResumeAdressePresenter,
} from './presenters/adresse.presenter.js';

const optionsPresenter = { excludeExtraneousValues: true };

@UseGuards(AuthGuard)
@Controller('groups/:groupId/places')
export class AdressesController {
  constructor(private readonly adresses: AdressesService) {}

  @Get()
  async lister(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Query() filtres: FiltrerAdressesInput,
  ) {
    const adresses = await this.adresses.lister(groupeId, utilisateurId, filtres);

    return plainToInstance(ResumeAdressePresenter, adresses, optionsPresenter);
  }

  @Get(':placeId')
  async lire(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Param('placeId', ParseUUIDPipe) adresseId: string,
  ) {
    const adresse = await this.adresses.lire(groupeId, utilisateurId, adresseId);

    return plainToInstance(DetailAdressePresenter, adresse, optionsPresenter);
  }

  @Post()
  async creer(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Body() input: CreerAdresseInput,
  ) {
    const adresse = await this.adresses.creer(groupeId, utilisateurId, input);

    return plainToInstance(DetailAdressePresenter, adresse, optionsPresenter);
  }

  @Patch(':placeId')
  async modifier(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Param('placeId', ParseUUIDPipe) adresseId: string,
    @Body() input: ModifierAdresseInput,
  ) {
    const adresse = await this.adresses.modifier(groupeId, utilisateurId, adresseId, input);

    return plainToInstance(DetailAdressePresenter, adresse, optionsPresenter);
  }

  @Put(':placeId/reviews/me')
  async enregistrerMonAvis(
    @Param('groupId', ParseUUIDPipe) groupeId: string,
    @UtilisateurId() utilisateurId: string,
    @Param('placeId', ParseUUIDPipe) adresseId: string,
    @Body() input: EnregistrerAvisInput,
  ) {
    const avis = await this.adresses.enregistrerMonAvis(groupeId, utilisateurId, adresseId, input);

    return plainToInstance(AvisPresenter, avis, optionsPresenter);
  }
}