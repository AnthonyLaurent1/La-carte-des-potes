import { randomBytes } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('enregistre une adresse à tester puis ajoute son premier avis depuis la même fiche', async () => {
    const server = request(app.getHttpServer());
    const compte = await server.post('/auth/register').send({
      pseudo: 'Camille',
      email: 'verification@example.test',
      motDePasse: 'Mot-de-passe-de-test-2026',
    }).expect(201);
    const autorisation = 'Bearer ' + compte.body.accessToken;
    const groupe = await server.post('/groups')
      .set('Authorization', autorisation)
      .send({ nom: 'Les Affamés' })
      .expect(201);
    const chemin = '/groups/' + groupe.body.id + '/places';
    const adresse = {
      nom: 'Café des Platanes',
      type: 'cafe',
      rue: '12 rue des Lilas',
      quartier: 'Centre',
      specialite: 'Café',
      budgetParPersonne: 15,
      coordonnees: { latitude: 48.867, longitude: 2.371 },
      osmId: 'N42',
    };

    await server.post(chemin).set('Authorization', autorisation)
      .send({ ...adresse, premierAvis: null }).expect(400);
    const aTester = await server.post(chemin).set('Authorization', autorisation)
      .send(adresse).expect(201);
    expect(aTester.body.avis).toEqual([]);

    const fiche = chemin + '/' + aTester.body.id;
    await server.get(fiche).set('Authorization', autorisation).expect(200);
    const listeAvant = await server.get(chemin).set('Authorization', autorisation).expect(200);
    expect(listeAvant.body).toMatchObject([
      { id: aTester.body.id, nombreAvis: 0, noteMoyenne: null },
    ]);

    await server.put(fiche + '/reviews/me').set('Authorization', autorisation)
      .send({ note: 4, commentaire: 'Très bon café.' }).expect(200);

    const listeApres = await server.get(chemin).set('Authorization', autorisation).expect(200);
    expect(listeApres.body).toMatchObject([
      { id: aTester.body.id, nombreAvis: 1, noteMoyenne: 4 },
    ]);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });
});
