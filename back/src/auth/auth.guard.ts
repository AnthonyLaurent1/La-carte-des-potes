import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

type RequeteAuthentifiee = Request & { utilisateurId?: string };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(contexte: ExecutionContext): Promise<boolean> {
    const requete = contexte.switchToHttp().getRequest<RequeteAuthentifiee>();
    const jeton = /^Bearer\s+(\S+)$/i.exec(
      requete.headers.authorization ?? '',
    )?.[1];

    if (!jeton) {
      throw new UnauthorizedException('Connexion requise.');
    }

    try {
      const contenu = await this.jwt.verifyAsync<{ sub?: unknown }>(jeton);

      if (typeof contenu.sub !== 'string' || !contenu.sub) {
        throw new UnauthorizedException();
      }

      requete.utilisateurId = contenu.sub;
      return true;
    } catch {
      throw new UnauthorizedException('Jeton invalide ou expiré.');
    }
  }
}

export const UtilisateurId = createParamDecorator(
  (_data: unknown, contexte: ExecutionContext): string => {
    const requete = contexte.switchToHttp().getRequest<RequeteAuthentifiee>();

    if (!requete.utilisateurId) {
      throw new UnauthorizedException('Connexion requise.');
    }

    return requete.utilisateurId;
  },
);