import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ConnexionInput, InscriptionInput } from './auth.input.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  inscrire(@Body() input: InscriptionInput) {
    return this.auth.inscrire(input);
  }

  @Post('login')
  @HttpCode(200)
  connecter(@Body() input: ConnexionInput) {
    return this.auth.connecter(input);
  }
}