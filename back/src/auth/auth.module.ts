import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UtilisateurEntity } from '../utilisateurs/entities/utilisateur.entity.js';
import { UtilisateursRepository } from '../utilisateurs/utilisateurs.repository.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([UtilisateurEntity]),
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;

        if (!secret || secret.length < 32) {
          throw new Error('Configure JWT_SECRET avec au moins 32 caractères.');
        }

        return {
          secret,
          signOptions: { algorithm: 'HS256' as const, expiresIn: 3600 },
          verifyOptions: { algorithms: ['HS256' as const] },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, UtilisateursRepository],
  exports: [AuthGuard, JwtModule],
})
export class AuthModule {}