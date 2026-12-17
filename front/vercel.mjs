const origineApi = process.env.API_ORIGIN?.trim();

if (!origineApi) {
  throw new Error('Configure API_ORIGIN avec le domaine HTTPS du back Vercel.');
}

const api = new URL(origineApi);
if (api.protocol !== 'https:' || api.origin !== origineApi.replace(/\/$/, '')) {
  throw new Error('API_ORIGIN doit être un domaine HTTPS sans chemin ni identifiants.');
}

export const config = {
  framework: 'angular',
  installCommand: 'npm ci --prefix .. && npm run build:shared --prefix ..',
  buildCommand: 'npm run build',
  outputDirectory: 'dist/front/browser',
  rewrites: [
    { source: '/api/:path*', destination: `${api.origin}/:path*` },
    { source: '/connexion', destination: '/index.html' },
    { source: '/groupes/:path*', destination: '/index.html' },
  ],
};
