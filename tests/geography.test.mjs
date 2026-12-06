import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Marketplace } from '../marketplace.mjs';
import {
  importPlaces,
  validatePlaces,
  linkZone,
  validateAddressPin,
  searchPlaces,
} from '../geography.mjs';
// Test-only fictional data; not shipped as a geographic reference dataset.
const records = [
  {
    id: 'test-district',
    name: 'Test district',
    kind: 'district',
    source: 'https://example.test/reference',
    verification: 'Verified',
    pins: [],
  },
  {
    id: 'test-town',
    name: 'Test town',
    kind: 'town',
    parent_id: 'test-district',
    source: 'https://example.test/reference',
    verification: 'Verified',
    pins: ['211001', '211002'],
  },
];
test('geography validates hierarchy, duplicates, provenance and PIN mappings', () => {
  assert.equal(validatePlaces(records).length, 2);
  for (const bad of [
    [...records, records[1]],
    records.map((r) => ({ ...r, pins: ['abc'] })),
    records.map((r) => ({ ...r, source: '' })),
    [records[1]],
    records.map((r) => (r.kind === 'town' ? { ...r, parent_id: 'test-town' } : r)),
  ])
    assert.throws(() => validatePlaces(bad));
  assert.equal(
    validatePlaces([...records, { ...records[1], id: 'test-second', name: 'Second town' }]).length,
    3,
  );
});
test('import preserves zones, does not enable coverage and requires admin', () => {
  const m = new Marketplace();
  try {
    const admin = m.register(
        {
          name: 'Admin user',
          email: 'geo@example.test',
          phone: '9876543210',
          password: 'test-password',
          role: 'admin',
        },
        true,
      ),
      count = m.get('SELECT count(*) n FROM zones').n;
    assert.throws(() => importPlaces(m, { ...admin, role: 'customer' }, records), /Permission/);
    importPlaces(m, admin, records);
    assert.equal(m.get('SELECT count(*) n FROM zones').n, count);
    assert.equal(searchPlaces(m, '211001')[0].serviceable, 0);
    linkZone(m, admin, { zoneId: 'naini', placeId: 'test-town' });
    validateAddressPin(m, 'naini', '211001');
    assert.throws(() => validateAddressPin(m, 'naini', '110001'), /PIN/);
    assert.equal(searchPlaces(m, '211001')[0].zone_id, 'naini');
    assert.equal(
      m.get("SELECT verification FROM geographic_places WHERE id='legacy-naini'").verification,
      'Unverified',
    );
  } finally {
    m.close();
  }
});
