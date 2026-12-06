import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Marketplace } from '../marketplace.mjs';
function setup() {
  const m = new Marketplace(':memory:', { now: () => Date.parse('2030-06-01T00:00:00+05:30') });
  let n = 0;
  const account = (role) =>
    m.register(
      {
        name: 'Test ' + role,
        email: `modes${++n}@example.test`,
        phone: '9876543210',
        password: 'test-password',
        role,
      },
      role === 'admin',
    );
  const admin = account('admin'),
    customer = account('customer'),
    owner = account('owner'),
    artist = account('artist');
  const config = {
    days: [0, 1, 2, 3, 4, 5, 6],
    start: '09:00',
    end: '19:00',
    homeService: true,
    parlourVisit: true,
    zones: ['naini'],
  };
  const p = m.saveParlour(owner, {
    name: 'Test venue',
    zoneId: 'naini',
    address: 'Test venue business address',
    phone: '9876543210',
    config,
  });
  m.admin(admin, 'verify', { kind: 'parlour', id: p.id, status: 'Verified' });
  m.saveArtist(artist, { accepting: true, zones: ['naini'], config });
  m.joinParlour(artist, { parlourId: p.id });
  m.admin(admin, 'verify', { kind: 'artist', id: artist.id, status: 'Verified' });
  m.saveOffering(artist, { serviceId: 'party-makeup', price: 1000, duration: 60 });
  m.admin(admin, 'skill', { artistId: artist.id, serviceId: 'party-makeup', approved: true });
  m.saveParlourService(owner, {
    parlourId: p.id,
    serviceId: 'party-makeup',
    price: 1200,
    duration: 90,
  });
  m.admin(admin, 'settings', { travelFee: 5000 });
  const address = m.address(customer, { address: 'Test customer home address', zoneId: 'naini' });
  const request = {
    parlourId: p.id,
    services: ['party-makeup'],
    zoneId: 'naini',
    date: '2030-06-03',
    time: '10:00',
    addressId: address.id,
  };
  return { m, admin, customer, owner, artist, config, p, request };
}
test('venue visits use venue address and price, omit travel fee and require opted-in staff', () => {
  const { m, customer, artist, config, request, p } = setup();
  try {
    const home = m.match(customer, request).candidates[0];
    assert.equal(home.quote.travel, 5000);
    const visit = m.match(customer, { ...request, serviceMode: 'parlour', addressId: null })
      .candidates[0];
    assert.equal(visit.quote.total, 120000);
    assert.equal(visit.quote.travel, 0);
    const b = m.createBooking(customer, {
      ...request,
      serviceMode: 'parlour',
      addressId: null,
      acceptedTotal: visit.quote.total,
      idempotency: 'venue-test-booking',
    });
    assert.equal(b.address.address, p.address);
    assert.equal(b.serviceMode, 'parlour');
    m.saveArtist(artist, {
      accepting: true,
      zones: ['naini'],
      config: { ...config, parlourVisit: false },
    });
    assert.equal(m.match(customer, { ...request, serviceMode: 'parlour' }).candidates.length, 0);
  } finally {
    m.close();
  }
});
test('venue modes reject missing venue and disabled services; price filter uses selected service', () => {
  const { m, customer, admin, artist, request } = setup();
  try {
    assert.throws(() => m.match(customer, { ...request, serviceMode: 'parlour', parlourId: null }));
    assert.throws(() => m.match(customer, { ...request, serviceMode: 'unknown' }));
    m.saveOffering(artist, { serviceId: 'touch-up-makeup', price: 100, duration: 30 });
    m.admin(admin, 'skill', { artistId: artist.id, serviceId: 'touch-up-makeup', approved: true });
    assert.equal(m.directory({ service: 'party-makeup', maxPrice: 500 }).artistCount, 0);
    m.admin(admin, 'service-details', {
      serviceId: 'party-makeup',
      homeService: true,
      parlourVisit: false,
    });
    assert.equal(m.match(customer, { ...request, serviceMode: 'parlour' }).candidates.length, 0);
  } finally {
    m.close();
  }
});
