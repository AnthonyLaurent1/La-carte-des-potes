import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { InvitationEntity } from './entities/invitation.entity.js';
import { MembreGroupeEntity } from './entities/membre-groupe.entity.js';
import { GroupesController } from './groupes.controller.js';
import { GroupesRepository } from './groupes.repository.js';
import { GroupesService } from './groupes.service.js';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([MembreGroupeEntity, InvitationEntity]),
  ],
  controllers: [GroupesController],
  providers: [GroupesService, GroupesRepository],
  exports: [GroupesRepository],
})
export class GroupesModule {}