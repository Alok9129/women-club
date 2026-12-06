import { readFile } from 'node:fs/promises';
import { validatePlaces, importPlaces } from '../geography.mjs';
import { Marketplace } from '../marketplace.mjs';
const file = process.argv[2];
if (!file)
  throw Error('Usage: node scripts/import-locations.mjs dataset.json [--apply --admin-id ID]');
const records = JSON.parse(await readFile(file, 'utf8'));
if (!process.argv.includes('--apply')) {
  validatePlaces(records);
  console.log(
    'Dataset validated. No database opened or modified. Supply complete ancestry for standalone validation.',
  );
} else {
  const index = process.argv.indexOf('--admin-id');
  if (index < 0 || !process.argv[index + 1]) throw Error('Supply an existing administrator ID');
  const market = new Marketplace(process.env.DATABASE_PATH || 'data/marketplace.sqlite');
  try {
    console.log(importPlaces(market, market.user(process.argv[index + 1]), records));
  } finally {
    market.close();
  }
}
