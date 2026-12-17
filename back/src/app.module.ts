import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdresseEntity } from './adresses/entities/adresse.entity.js';
import { AvisEntity } from './avis/entities/avis.entity.js';
import { GroupeEntity } from './groupes/entities/groupe.entity.js';
import { InvitationEntity } from './groupes/entities/invitation.entity.js';
import { MembreGroupeEntity } from './groupes/entities/membre-groupe.entity.js';
import { UtilisateurEntity } from './utilisateurs/entities/utilisateur.entity.js';
import { AdressesModule } from './adresses/adresses.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'back',
    }),
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
        database: process.env.NODE_ENV === 'test'
        ? ':memory:'
        : 'carte-des-potes.sqlite',
      entities: [
        UtilisateurEntity,
        GroupeEntity,
        MembreGroupeEntity,
        InvitationEntity,
        AdresseEntity,
        AvisEntity,
      ],
      synchronize: process.env.NODE_ENV !== 'production',
    }),
    AdressesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
