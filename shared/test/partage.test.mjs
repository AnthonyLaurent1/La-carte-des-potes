import assert from 'node:assert/strict';
import test from 'node:test';
import { estSessionDto, grouperPar } from '../dist/index.js';

test('estSessionDto reconnaît une session complète', () => {
  assert.equal(
    estSessionDto({ accessToken: 'jeton-de-test', utilisateur: { id: 'm1', pseudo: 'Camille' } }),
    true,
  );
});

test('estSessionDto rejette les formes incomplètes ou incorrectes', () => {
  for (const valeur of [
    null,
    [],
    'session',
    { accessToken: 123 },
    { accessToken: '   ', utilisateur: { id: 'm1', pseudo: 'Camille' } },
    { accessToken: 'jeton-de-test', utilisateur: null },
    { accessToken: 'jeton-de-test', utilisateur: { id: 'm1' } },
    { accessToken: 'jeton-de-test', utilisateur: { id: 1, pseudo: 'Camille' } },
  ]) {
    assert.equal(estSessionDto(valeur), false);
  }
});

test('grouperPar conserve les types de clés à l’exécution et l’ordre des éléments', () => {
  const avis = Object.freeze([
    { adresseId: 2, commentaire: 'Premier avis' },
    { adresseId: 1, commentaire: 'Autre adresse' },
    { adresseId: 2, commentaire: 'Deuxième avis' },
  ]);
  const groupes = grouperPar(avis, (contribution) => contribution.adresseId);

  assert.deepEqual([...groupes.keys()], [2, 1]);
  assert.deepEqual(groupes.get(2), [avis[0], avis[2]]);
  assert.equal(groupes.get('2'), undefined);
  assert.deepEqual(grouperPar([], (element) => element), new Map());
});
