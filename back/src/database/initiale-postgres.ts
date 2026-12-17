import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialePostgres1797540000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner) {
    await queryRunner.query(`
      CREATE TABLE "utilisateurs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "pseudo" text NOT NULL,
        "email" text CONSTRAINT "uq_utilisateur_email" UNIQUE,
        "motDePasseHash" text
      );

      CREATE TABLE "groupes" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "nom" text NOT NULL
      );

      CREATE TABLE "membres_groupes" (
        "groupeId" uuid NOT NULL REFERENCES "groupes" ("id") ON DELETE CASCADE,
        "utilisateurId" uuid NOT NULL REFERENCES "utilisateurs" ("id") ON DELETE CASCADE,
        "role" text NOT NULL DEFAULT 'membre',
        PRIMARY KEY ("groupeId", "utilisateurId")
      );

      CREATE TABLE "invitations_groupes" (
        "empreinte" text PRIMARY KEY,
        "groupeId" uuid NOT NULL REFERENCES "groupes" ("id") ON DELETE CASCADE,
        "expireLe" timestamp NOT NULL,
        "utiliseeLe" timestamp
      );

      CREATE TABLE "adresses" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "groupeId" uuid NOT NULL REFERENCES "groupes" ("id") ON DELETE CASCADE,
        "nom" text NOT NULL,
        "type" text NOT NULL,
        "rue" text NOT NULL,
        "quartier" text NOT NULL,
        "budgetParPersonne" double precision,
        "osmId" text,
        "specialite" text NOT NULL,
        "latitude" double precision NOT NULL,
        "longitude" double precision NOT NULL
      );
      CREATE INDEX "ix_adresses_groupe_quartier" ON "adresses" ("groupeId", "quartier");
      CREATE UNIQUE INDEX "uq_adresse_groupe_osm" ON "adresses" ("groupeId", "osmId");
      CREATE UNIQUE INDEX "uq_adresse_groupe_nom_rue"
        ON "adresses" ("groupeId", lower("nom"), lower("rue"));

      CREATE TABLE "avis" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "adresseId" uuid NOT NULL REFERENCES "adresses" ("id") ON DELETE CASCADE,
        "auteurId" uuid NOT NULL REFERENCES "utilisateurs" ("id") ON DELETE CASCADE,
        "note" integer NOT NULL,
        "commentaire" text NOT NULL,
        "creeLe" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "uq_avis_adresse_auteur" UNIQUE ("adresseId", "auteurId"),
        CONSTRAINT "ck_avis_note" CHECK ("note" IN (1, 2, 3, 4, 5))
      );
    `);
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.query(`
      DROP TABLE "avis";
      DROP TABLE "adresses";
      DROP TABLE "invitations_groupes";
      DROP TABLE "membres_groupes";
      DROP TABLE "groupes";
      DROP TABLE "utilisateurs";
    `);
  }
}
