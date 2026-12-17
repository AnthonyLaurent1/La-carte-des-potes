import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { AvisRepository } from '../avis/avis.repository.js';
import { AvisEntity } from '../avis/entities/avis.entity.js';
import { AdressesController } from './adresses.controller.js';
import { AdressesRepository } from './adresses.repository.js';
import { AdressesService } from './adresses.service.js';
import { AdresseEntity } from './entities/adresse.entity.js';
import { GroupesModule } from '../groupes/groupes.module.js';

@Module({
  imports: [
    AuthModule,
    GroupesModule,
    TypeOrmModule.forFeature([AdresseEntity, AvisEntity]),
  ],
  controllers: [AdressesController],
  providers: [AdressesService, AdressesRepository, AvisRepository],
})
export class AdressesModule {}