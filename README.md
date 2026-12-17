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

## Déploiement gratuit sur Vercel et Neon

La production utilise PostgreSQL sur Neon. Les commandes locales et les tests continuent d’utiliser SQLite par défaut. Le déploiement démarre avec une base Neon neuve.

### 1. Créer et initialiser la base Neon

1. Dans la [console Neon](https://console.neon.tech), crée un projet **Free**. Choisis une région proche de tes utilisateurs.
2. Ouvre **Connect**. Désactive **Connection pooling** pour copier l’URL **directe**, à utiliser une fois pour la migration. Garde aussi la version **pooled**, qui servira au back Vercel. Conserve les paramètres TLS inclus dans les deux URL.
3. Depuis la racine du dépôt, exécute les commandes ci-dessous dans PowerShell. Colle l’URL directe quand elle est demandée.

```powershell
npm install
npm run build:shared
npm run build --workspace back

$env:DIRECT_DATABASE_URL = Read-Host 'URL Neon directe' -MaskInput
try {
  npm run migration:deploy --workspace back
} finally {
  Remove-Item Env:DIRECT_DATABASE_URL
}
```

Le script doit afficher `Migration PostgreSQL appliquée.` ou `PostgreSQL est à jour.`. Le schéma est géré par les [migrations PostgreSQL](back/src/database/) et s’applique à Neon uniquement.

### 2. Déployer l’API NestJS

1. Envoie la version avec la configuration de déploiement sur ton dépôt GitHub.
2. Sur [Vercel](https://vercel.com/new), crée un projet **Hobby** à partir de ce dépôt, avec **Root Directory** réglé sur `back` et le preset **NestJS**. Laisse activée l’option **Include source files outside of the Root Directory** pour qu’il puisse compiler `shared`.
3. Ajoute les variables de production suivantes dans le projet du back.

| Variable | Valeur |
| --- | --- |
| `DATABASE_URL` | URL **pooled** de Neon. Enregistre-la comme secret. |
| `JWT_SECRET` | Secret aléatoire d’au moins 32 caractères, différent de celui utilisé en local. |
| `FRONTEND_ORIGIN` | URL du site Angular dès qu’elle est connue, sans barre oblique finale. |

Pour générer le secret JWT, exécute cette commande localement, puis colle le résultat dans Vercel.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Déploie le back. Ouvre son domaine dans le navigateur et vérifie que la route `/` renvoie `Hello World!`.

### 3. Déployer le front Angular

1. Crée un second projet **Hobby** avec le même dépôt GitHub, avec **Root Directory** réglé sur `front`, le preset **Angular** et la même option d’accès aux fichiers hors du dossier racine.
2. Ajoute `API_ORIGIN` dans les variables de production du front. Utilise le domaine HTTPS du back, sans `/api` à la fin.
3. Déploie le front. [Sa configuration Vercel](front/vercel.mjs) redirige ses appels `/api` vers NestJS et permet d’ouvrir directement les liens vers un groupe.
4. Si `FRONTEND_ORIGIN` n’était pas encore connu, renseigne-le dans le projet back et redéploie ce dernier. Si tu fais aussi des déploiements Preview, configure leurs variables séparément.

Vérifie le site en créant un compte et un groupe, puis recharge le lien du groupe. Les URL Neon et le secret JWT restent réservés au back.

## Organisation du code

| Dossier | Rôle |
| --- | --- |
| [`front/`](front/) | Application Angular, carte, formulaires et appels HTTP. |
| [`back/`](back/) | API NestJS, validation des entrées, authentification et TypeORM avec SQLite en local et PostgreSQL en production. |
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
