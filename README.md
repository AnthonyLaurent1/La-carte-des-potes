# La Carte des potes

Une carte privée pour partager en groupe les restaurants, cafés et bars que vous avez testés. Chaque adresse peut recevoir une note, un avis et un budget par personne. Les groupes se rejoignent avec un code d’invitation.

## Prérequis

Node.js 24 et npm 11. Les commandes ci-dessous s’exécutent depuis la racine du dépôt.

## Installation

```sh
npm install
npm run build:shared
```

Le serveur a besoin d’un `JWT_SECRET` d’au moins 32 caractères. Si `back/.env` existe déjà, conserve-le et vérifie que cette variable est renseignée. Sinon, cette commande crée le fichier avec une valeur aléatoire.

```sh
node -e "require('node:fs').writeFileSync('back/.env', 'JWT_SECRET=' + require('node:crypto').randomBytes(32).toString('hex') + '\n', { flag: 'wx' })"
```

| Variable du serveur | Usage |
| --- | --- |
| `JWT_SECRET` | Obligatoire pour signer les sessions. Le fichier `back/.env` est ignoré par Git. |
| `PORT` | Port du back, `3000` par défaut. Si tu le changes, adapte la cible dans [la configuration du proxy Angular](front/proxy.conf.json). |
| `FRONTEND_ORIGIN` | Origine autorisée par le back, `http://localhost:4200` par défaut. |

## Démarrage

Dans un premier terminal, lance le serveur.

```sh
npm run start:dev --workspace back
```

Dans un second terminal, lance le front.

```sh
npm start --workspace front
```

Ouvre [la carte](http://localhost:4200). Le proxy Angular redirige les requêtes `/api` vers NestJS, sur le port 3000. En développement, SQLite utilise `back/carte-des-potes.sqlite`. Après une modification de `shared`, relance `npm run build:shared` pour reconstruire le package commun.

## Parcours de démo

1. Crée un compte, puis un groupe.
2. Sur la carte du groupe, cherche une ville et clique sur le nom d’un établissement. Ajoute une note, un avis et, si tu le connais, le budget par personne. Tu peux aussi saisir une adresse à la main.
3. Applique un filtre de budget, de quartier ou de type. Le filtre budget retient les adresses du groupe dont le montant est renseigné et inférieur ou égal au plafond.
4. Clique sur **Inviter** pour générer un code. Dans un autre navigateur ou en navigation privée, crée un autre compte et rejoins le groupe avec ce code.
5. Clique sur le nombre de potes sous le nom du groupe pour consulter la liste des membres.

La carte utilise Leaflet et OpenStreetMap. Overpass recherche les lieux, Photon sert à la recherche de villes et prend le relais si la recherche de lieux échoue, et la Géoplateforme fournit le géocodage d’adresses. Ces recherches nécessitent une connexion Internet.

## Organisation du code

| Dossier | Rôle |
| --- | --- |
| [`front/`](front/) | Application Angular, carte, formulaires et appels HTTP. |
| [`back/`](back/) | API NestJS, validation des entrées, authentification, TypeORM et SQLite. |
| [`shared/`](shared/) | DTO, presenters et fonctions TypeScript utilisés par les deux applications. |

### Exemples TypeScript pour le barème

- [Types de lieux et DTO d’adresse](shared/src/dto/adresse.dto.ts) avec des littéraux, des interfaces et les types utilitaires `Pick`, `Omit` et `Partial`.
- [`estSessionDto`](shared/src/guards/session.guard.ts) part d’une valeur `unknown` et vérifie le jeton et le profil public avant de les utiliser. Le front applique ce garde au stockage de session et à la réponse de connexion.
- [`grouperPar<Element, Cle>`](shared/src/utils/grouper-par.ts) produit une `Map<Cle, Element[]>`. Le back s’en sert pour regrouper les [avis par adresse](back/src/adresses/adresses.service.ts) et les [membres par groupe](back/src/groupes/groupes.service.ts).
- Les TSDoc documentent le garde, le générique et les principaux [presenters](shared/src/presenters/), notamment les données d’entrée et les champs publics renvoyés.

## Vérification

```sh
npm run build:shared
npm run build --workspace back
npm run build --workspace front
npm test --workspace shared
npm test --workspace front -- --watch=false
npm run test:e2e --workspace back
```

Les tests couvrent notamment les sessions invalides, le regroupement des données, la navigation et la route de base du serveur. Les tests de l’API utilisent une base SQLite en mémoire.
