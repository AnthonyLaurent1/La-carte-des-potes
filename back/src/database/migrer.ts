import { DataSource } from 'typeorm';
import { InitialePostgres1797540000000 } from './initiale-postgres.js';

const url = process.env.DIRECT_DATABASE_URL?.trim();
if (!url) {
  throw new Error('Configure DIRECT_DATABASE_URL avec la connexion PostgreSQL directe de Neon.');
}

const base = new DataSource({
  type: 'postgres',
  url,
  migrations: [InitialePostgres1797540000000],
  installExtensions: false,
});

try {
  await base.initialize();
  const migrations = await base.runMigrations();
  console.log(migrations.length ? 'Migration PostgreSQL appliquée.' : 'PostgreSQL est à jour.');
} finally {
  if (base.isInitialized) await base.destroy();
}
