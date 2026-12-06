import { Marketplace } from '../marketplace.mjs';
const market = new Marketplace(process.env.DATABASE_PATH || 'data/marketplace.sqlite');
console.log(
  'Database migrations applied:',
  market.all('SELECT version,applied_at FROM migrations'),
);
market.close();
