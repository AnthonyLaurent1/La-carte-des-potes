import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { QueryFailedError } from 'typeorm';
import {
  presenterUtilisateurPublic,
  type ConnexionDto,
  type InscriptionDto,
  type SessionDto,
  type UtilisateurPublicDto,
} from '@carte-des-potes/shared';
import { contrainteUniquePostgres } from '../database/contrainte-unique.js';
import { UtilisateursRepository } from '../utilisateurs/utilisateurs.repository.js';

function deriverCle(motDePasse: string, sel: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      motDePasse,
      sel,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (erreur, cle) => {
        if (erreur) reject(erreur);
        else resolve(cle);
      },
    );
  });
}

@Injectable()
export class AuthService {
  constructor(
    private readonly utilisateurs: UtilisateursRepository,
    private readonly jwt: JwtService,
  ) {}

  async inscrire(input: InscriptionDto) {
    const email = input.email.trim().toLowerCase();
    const sel = randomBytes(16).toString('hex');
    const cle = await deriverCle(input.motDePasse, sel);

    try {
      const utilisateur = await this.utilisateurs.creer(
        input.pseudo.trim(),
        email,
        `${sel}:${cle.toString('hex')}`,
      );

      return this.ouvrirSession(utilisateur);
    } catch (erreur) {
      if (
        contrainteUniquePostgres(erreur) === 'uq_utilisateur_email' ||
        (erreur instanceof QueryFailedError &&
          erreur.message.includes('UNIQUE constraint failed: utilisateurs.email'))
      ) {
        throw new ConflictException('Cette adresse e-mail est déjà utilisée.');
      }

      throw erreur;
    }
  }

  async connecter(input: ConnexionDto) {
    const utilisateur = await this.utilisateurs.trouverPourConnexion(
      input.email.trim().toLowerCase(),
    );

    const hashStocke = utilisateur?.motDePasseHash;
    const [sel, hash] = (
      hashStocke ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`
    ).split(':');

    const cle = await deriverCle(input.motDePasse, sel);
    const correspond = timingSafeEqual(cle, Buffer.from(hash, 'hex'));

    if (!utilisateur || !hashStocke || !correspond) {
      throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    }

    return this.ouvrirSession(utilisateur);
  }

  private async ouvrirSession(utilisateur: UtilisateurPublicDto): Promise<SessionDto> {
    return {
      accessToken: await this.jwt.signAsync({ sub: utilisateur.id }),
      utilisateur: presenterUtilisateurPublic(utilisateur),
    };
  }
}