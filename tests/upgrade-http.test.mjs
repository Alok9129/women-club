import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { Marketplace } from '../marketplace.mjs';
import { createServer } from '../server.mjs';
import { fixture } from './marketplace-fixture.mjs';
test('upgrade from schema v2 preserves existing rows and repeated startup preserves admin edits', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wc-upgrade-')),
    file = join(dir, 'db.sqlite');
  let db, m;
  try {
    db = new DatabaseSync(file);
    for (const file of ['001-marketplace.sql', '002-integrity.sql'])
      db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
    db.exec(
      "INSERT INTO cities VALUES('old-city','Existing city',1);INSERT INTO zones VALUES('old-zone','old-city','Existing locality','old-keyword',1);INSERT INTO services VALUES('old-service','Existing service','Existing category',1,1,180,120,0)",
    );
    db.close();
    db = null;
    m = new Marketplace(file);
    assert.equal(m.get("SELECT name FROM zones WHERE id='old-zone'").name, 'Existing locality');
    assert.equal(
      m.get("SELECT verification FROM geographic_places WHERE id='legacy-old-zone'").verification,
      'Unverified',
    );
    assert.equal(m.get('SELECT count(*) n FROM migrations').n, 7);
    m.run("UPDATE services SET category='Makeup & beauty' WHERE id='old-service'");
    m.close();
    m = new Marketplace(file);
    assert.equal(
      m.get("SELECT category FROM services WHERE id='old-service'").category,
      'Makeup & beauty',
    );
    assert.equal(m.get("SELECT keywords FROM zones WHERE id='old-zone'").keywords, 'old-keyword');
  } finally {
    db?.close();
    m?.close();
    const target = resolve(dir);
    assert.equal(dirname(target), resolve(tmpdir()));
    assert.ok(basename(target).startsWith('wc-upgrade-'));
    rmSync(target, { recursive: true, force: true });
  }
});
test('new API boundaries enforce roles, missing integrations and recovery rate limits', async () => {
  const f = fixture(),
    server = createServer('test-http-owner-password', { market: f.m });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const login = f.m.login(f.customer.email, 'fixture-password');
    const headers = {
      'Content-Type': 'application/json',
      Origin: base,
      Cookie: 'wc_session=' + login.token,
    };
    const post = (path, body = {}) =>
      fetch(base + '/api/' + path, { method: 'POST', headers, body: JSON.stringify(body) });
    assert.equal((await post('admin/geography-import', { records: [] })).status, 403);
    assert.equal(
      (await post('provider/evidence', { statement: 'Private qualifications' })).status,
      403,
    );
    assert.equal((await fetch(base + '/api/integrations', { headers })).status, 403);
    assert.equal(
      (await post('payments/order', { bookingId: 'missing', idempotency: 'http-test' })).status,
      503,
    );
    assert.equal((await post('payments/webhook', {})).status, 503);
    assert.equal((await post('account/request', { email: 'not-known@example.test' })).status, 503);
    for (let i = 0; i < 11; i++) await post('account/request', { email: 'not-known@example.test' });
    assert.equal((await post('account/request', { email: 'not-known@example.test' })).status, 429);
    for (const path of [
      'account-recovery.mjs',
      'geography.mjs',
      'tracking.mjs',
      'payment-service.mjs',
      'data/marketplace.sqlite',
      '.env',
    ])
      assert.equal((await fetch(base + '/' + path)).status, 404);
    const dashboard = await (await fetch(base + '/dashboard?tab=addresses')).text();
    assert.match(dashboard, /<body class="dashboard-page">/);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    f.m.close();
  }
});
