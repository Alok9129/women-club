import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const files = [
  'index.html',
  'legacy-preview.html',
  'admin.html',
  'style.css',
  'marketplace.css',
  'beauty-home.js',
  'marketplace.js',
  'app.js',
  'admin.js',
  'beauty-menu.json',
  'server.mjs',
  'marketplace.mjs',
  'payment-service.mjs',
  'payments.mjs',
  'owner-auth.mjs',
  'account-recovery.mjs',
  'geography.mjs',
  'tracking.mjs',
  'routing.mjs',
  'notifications.mjs',
  'package.json',
  '.env.example',
  'owner-mail.example.json',
  'README.md',
  'DEPLOYMENT.md',
];
const scripts = [
  'migrate.mjs',
  'check.mjs',
  'check-service-images.mjs',
  'build.mjs',
  'import-locations.mjs',
];

await mkdir(output, { recursive: true });
for (const file of files) {
  await cp(new URL(file, root), new URL(file, output));
}

// The legacy preview uses images that are not in the live catalogue.
await cp(new URL('assets/', root), new URL('assets/', output), { recursive: true });
await mkdir(new URL('migrations/', output), { recursive: true });
for (const file of await readdir(new URL('migrations/', root))) {
  if (file.endsWith('.sql')) {
    await cp(new URL(`migrations/${file}`, root), new URL(`migrations/${file}`, output));
  }
}
await mkdir(new URL('scripts/', output), { recursive: true });
for (const file of scripts) {
  await cp(new URL(`scripts/${file}`, root), new URL(`scripts/${file}`, output));
}
await writeFile(
  new URL('DEPLOYMENT.txt', output),
  'Run node server.mjs using Node 24+. Configure OWNER_PASSWORD or copy your existing protected owner credential file, and use durable DATABASE_PATH storage. Serve through HTTPS in production. This is a Node server application, not a static-only deployment. Never publish the entire dist directory through a static file server. Credentials, live database and customer records are not included in this build.\n',
);
console.log(
  'Built Node application in dist/. Run node dist/server.mjs with deployment environment configured.',
);
