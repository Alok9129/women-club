import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Marketplace } from '../marketplace.mjs';
import { createServer } from '../server.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
function removeTestDirectory(dir) {
  const target = resolve(dir);
  assert.equal(dirname(target), resolve(tmpdir()));
  assert.ok(basename(target).startsWith('wc-'));
  rmSync(target, { recursive: true, force: true });
}
import { Worker } from 'node:worker_threads';
import { paymentProvider } from '../payments.mjs';
const NOW = Date.parse('2030-06-01T00:00:00+05:30');
let sequence = 0;
function account(m, role = 'customer') {
  const n = ++sequence;
  return m.register(
    {
      name: 'Test ' + role + ' ' + n,
      email: `test${n}@example.test`,
      phone: '9876543210',
      password: 'test-password-123',
      role,
    },
    role === 'admin',
  );
}
function fixture(file = ':memory:') {
  let time = NOW;
  const m = new Marketplace(file, { now: () => time }),
    admin = account(m, 'admin'),
    customer = account(m),
    owner = account(m, 'owner');
  const address = m.address(customer, {
    label: 'Home',
    zoneId: 'naini',
    address: 'Private flat 3, Example Street',
    pincode: '211008',
  });
  const config = {
    days: [0, 1, 2, 3, 4, 5, 6],
    start: '09:00',
    end: '19:00',
    notice: 60,
    maxDaily: 5,
    travelBuffer: 30,
    leave: [],
    breaks: [],
  };
  const addArtist = (service = 'bridal-makeup', zones = ['naini']) => {
    const user = account(m, 'artist');
    m.saveArtist(user, { accepting: true, experience: 4, zones, config });
    m.saveOffering(user, { serviceId: service, price: 5000, duration: 120 });
    m.admin(admin, 'verify', { kind: 'artist', id: user.id, status: 'Verified' });
    m.admin(admin, 'skill', { artistId: user.id, serviceId: service, approved: true });
    return user;
  };
  const artist = addArtist();
  const request = {
    services: ['bridal-makeup'],
    addressId: address.id,
    zoneId: 'naini',
    date: '2030-06-03',
    time: '10:00',
    people: 1,
    payment: 'cash',
    idempotency: 'test-request-' + ++sequence,
  };
  const create = (data = {}) => {
    const r = { ...request, ...data };
    const match = m.match(customer, r);
    return m.createBooking(customer, {
      ...r,
      acceptedTotal: Math.max(...match.candidates.map((c) => c.quote.total)),
    });
  };
  return {
    m,
    admin,
    customer,
    owner,
    address,
    artist,
    config,
    addArtist,
    request,
    create,
    setTime: (t) => (time = t),
  };
}
test('server account login, hashed passwords, session logout and role escalation protection', () => {
  const f = fixture();
  try {
    const { m, customer } = f;
    assert.throws(
      () =>
        m.register({
          name: 'Attacker',
          email: 'evil@example.test',
          phone: '9876543210',
          password: 'long-enough-password',
          role: 'admin',
        }),
      /role/,
    );
    assert.notEqual(
      m.get('SELECT password FROM users WHERE id=?', customer.id).password,
      'test-password-123',
    );
    assert.throws(() => m.login(customer.email, 'wrong'), /Invalid/);
    const login = m.login(customer.email, 'test-password-123');
    assert.equal(m.session(login.token).id, customer.id);
    m.logout(login.token);
    assert.equal(m.session(login.token), undefined);
    assert.throws(() => m.admin(customer, 'settings', {}), /Permission/);
  } finally {
    f.m.close();
  }
});
test('exact approved skills, active profiles, zones and all selected services control matching', () => {
  const f = fixture();
  try {
    const { m, admin, artist, customer, request, addArtist } = f;
    addArtist('normal-basic-makeup');
    addArtist('bridal-makeup', ['katra']);
    assert.deepEqual(
      m.match(customer, request).candidates.map((a) => a.artistId),
      [artist.id],
    );
    assert.equal(
      m.match(customer, { ...request, services: ['bridal-makeup', 'touch-up-makeup'] }).candidates
        .length,
      0,
    );
    m.admin(admin, 'skill', { artistId: artist.id, serviceId: 'bridal-makeup', approved: false });
    assert.equal(m.match(customer, request).candidates.length, 0);
    m.admin(admin, 'skill', { artistId: artist.id, serviceId: 'bridal-makeup', approved: true });
    m.admin(admin, 'verify', { kind: 'artist', id: artist.id, status: 'Suspended' });
    assert.equal(m.match(customer, request).candidates.length, 0);
  } finally {
    f.m.close();
  }
});
test('hours, leave, breaks, travel buffer, group duration and notice exclude unavailable artists', () => {
  const f = fixture();
  try {
    const { m, artist, customer, request, config } = f;
    const save = (c) =>
      m.saveArtist(artist, { accepting: true, zones: ['naini'], config: { ...config, ...c } });
    assert.equal(m.match(customer, { ...request, time: '18:00' }).candidates.length, 0);
    assert.equal(m.match(customer, { ...request, people: 5 }).candidates.length, 0);
    save({ leave: ['2030-06-03'] });
    assert.equal(m.match(customer, request).candidates.length, 0);
    save({ breaks: [{ start: '11:00', end: '12:00' }] });
    assert.equal(m.match(customer, request).candidates.length, 0);
    save({ notice: 10000 });
    assert.equal(m.match(customer, request).candidates.length, 0);
    save({});
    const b = f.create();
    const offer = m.dashboard(artist).offers[0];
    m.accept(artist, offer.id);
    assert.equal(m.match(customer, { ...request, time: '12:00' }).candidates.length, 0);
    assert.equal(m.match(customer, { ...request, time: '12:30' }).candidates.length, 1);
    assert.equal(
      m.slots(customer, { ...request, date: '2030-06-03' }).slots.some((s) => s.time === '10:00'),
      false,
    );
    m.transition(customer, b.id, 'Cancelled');
    assert.equal(m.match(customer, request).candidates.length, 1);
  } finally {
    f.m.close();
  }
});
test('actual coordinates enforce maximum distance and exact enabled zones are required', () => {
  const f = fixture();
  try {
    const { m, artist, customer, request, config, admin } = f;
    m.saveArtist(artist, {
      accepting: true,
      zones: ['naini'],
      config: { ...config, lat: 25.4, lng: 81.8, maxDistance: 5 },
    });
    const far = m.address(customer, {
      label: 'Work',
      zoneId: 'naini',
      address: 'Far coordinate test address',
      lat: 28.6,
      lng: 77.2,
    });
    assert.equal(m.match(customer, { ...request, addressId: far.id }).candidates.length, 0);
    m.admin(admin, 'zone', { id: 'naini', name: 'Naini', cityId: 'prayagraj', active: false });
    assert.throws(() => m.match(customer, request), /outside/);
  } finally {
    f.m.close();
  }
});
test('specific parlour respects own staff, catalogue, pricing and owner isolation', () => {
  const f = fixture();
  try {
    const { m, admin, owner, artist, customer, request, config } = f;
    const p = m.saveParlour(owner, {
      name: 'Test Naini parlour',
      zoneId: 'naini',
      address: 'Business address test street',
      phone: '9876543210',
      config: { ...config, zones: ['naini'] },
    });
    m.admin(admin, 'verify', { kind: 'parlour', id: p.id, status: 'Verified' });
    m.joinParlour(artist, { parlourId: p.id });
    m.admin(admin, 'verify', { kind: 'artist', id: artist.id, status: 'Verified' });
    f.addArtist();
    assert.equal(m.match(customer, { ...request, parlourId: p.id }).candidates.length, 0);
    m.saveParlourService(owner, {
      parlourId: p.id,
      serviceId: 'bridal-makeup',
      price: 6200,
      duration: 150,
    });
    const result = m.match(customer, { ...request, parlourId: p.id });
    assert.equal(result.candidates.length, 1);
    assert.equal(result.candidates[0].artistId, artist.id);
    assert.equal(result.candidates[0].quote.total, 620000);
    assert.equal(result.candidates[0].quote.duration, 150);
    const another = account(m, 'owner');
    assert.throws(
      () =>
        m.saveParlour(another, {
          id: p.id,
          name: 'Stolen',
          zoneId: 'naini',
          address: 'Stolen owner address',
          phone: '9876543210',
          config,
        }),
      /not found/,
    );
    assert.throws(
      () => m.saveArtist(another, { id: artist.id, config, zones: ['naini'] }),
      /not found/,
    );
    assert.equal(m.parlour(p.id).artists.length, 1);
  } finally {
    f.m.close();
  }
});
test('dispatch declines and expires sequentially, group acceptance stops other offers', () => {
  const f = fixture();
  try {
    const { m, admin, customer, artist } = f;
    const second = f.addArtist();
    m.admin(admin, 'settings', { dispatch: 'group', groupSize: 2, responseSeconds: 30 });
    const b = f.create();
    const offers = m.all('SELECT * FROM offers WHERE booking_id=?', b.id);
    assert.equal(offers.length, 2);
    const winner = offers.find((o) => o.artist_id === artist.id);
    m.accept(artist, winner.id);
    assert.throws(
      () => m.accept(second, offers.find((o) => o.artist_id === second.id).id),
      /expired|assigned/,
    );
    assert.equal(
      m.get('SELECT COUNT(*) count FROM offers WHERE booking_id=? AND status=?', b.id, 'Accepted')
        .count,
      1,
    );
    assert.equal(
      m.get('SELECT status FROM offers WHERE booking_id=? AND artist_id=?', b.id, second.id).status,
      'Closed',
    );
    m.transition(customer, b.id, 'Cancelled');
    m.admin(admin, 'settings', { dispatch: 'sequential' });
    const b2 = f.create({ idempotency: 'second-dispatch-unique', date: '2030-06-04' });
    let first = m.get('SELECT * FROM offers WHERE booking_id=?', b2.id);
    m.decline(m.user(first.artist_id), first.id);
    assert.equal(m.all('SELECT * FROM offers WHERE booking_id=?', b2.id).length, 2);
    f.setTime(NOW + 31000);
    m.tick();
    assert.equal(
      m.get('SELECT status FROM bookings WHERE id=?', b2.id).status,
      'No Artist Available',
    );
    assert.equal(
      m.dashboard(customer).bookings.find((b) => b.id === b2.id).alternatives.length > 0,
      true,
    );
  } finally {
    f.m.close();
  }
});
test('idempotency, price tampering, repricing and admin assignment enforce backend values', () => {
  const f = fixture();
  try {
    const { m, customer, artist, request, admin } = f;
    assert.throws(
      () => m.createBooking(customer, { ...request, acceptedTotal: 1 }),
      /Prices changed/,
    );
    const b = f.create();
    assert.equal(f.create().id, b.id);
    const offer = m.dashboard(artist).offers[0];
    m.saveOffering(artist, { serviceId: 'bridal-makeup', price: 6000, duration: 120 });
    assert.throws(() => m.accept(artist, offer.id), /price changed/);
    assert.throws(
      () => m.admin(admin, 'assign', { bookingId: b.id, artistId: artist.id }),
      /eligible|price/,
    );
    assert.throws(
      () => m.admin(customer, 'assign', { bookingId: b.id, artistId: artist.id }),
      /Permission/,
    );
  } finally {
    f.m.close();
  }
});
test('offers hide exact address/contact/notes and unrelated users cannot read booking', () => {
  const f = fixture();
  try {
    const { m, customer, artist } = f;
    const b = f.create({ notes: 'Private sensitive instructions' });
    const offer = m.dashboard(artist).offers[0];
    const publicOffer = JSON.stringify(offer);
    assert.doesNotMatch(publicOffer, /Private flat|9876543210|sensitive instructions/);
    const other = account(m);
    assert.throws(
      () => m.bookingView(other, m.get('SELECT * FROM bookings WHERE id=?', b.id)),
      /not found/,
    );
    assert.equal(m.dashboard(other).bookings.length, 0);
    m.accept(artist, offer.id);
    const own = m.dashboard(artist).bookings[0];
    assert.equal(own.address.address, 'Private flat 3, Example Street');
    assert.equal(own.notes, 'Private sensitive instructions');
    assert.equal(m.dashboard(customer).bookings[0].customer.phone, '9876543210');
  } finally {
    f.m.close();
  }
});
test('lifecycle, cash receipt, unique completed reviews and cancellation release appointments', () => {
  const f = fixture();
  try {
    const { m, artist, customer, admin } = f;
    const b = f.create();
    m.accept(artist, m.dashboard(artist).offers[0].id);
    assert.throws(() => m.transition(customer, b.id, 'Confirmed'), /only cancel/);
    assert.throws(() => m.transition(artist, b.id, 'Completed'), /Invalid/);
    assert.throws(
      () => m.review(customer, { bookingId: b.id, rating: 5, body: 'Too soon' }),
      /completed/,
    );
    m.transition(artist, b.id, 'Confirmed');
    m.transition(artist, b.id, 'Artist En Route');
    m.transition(artist, b.id, 'Arrived');
    assert.throws(() => m.transition(artist, b.id, 'Service Started'), /early/);
    f.setTime(Date.parse('2030-06-03T10:00:00+05:30'));
    m.transition(artist, b.id, 'Service Started');
    m.transition(artist, b.id, 'Completed');
    m.cashPaid(artist, b.id);
    assert.equal(m.dashboard(customer).bookings[0].payment.status, 'Cash received');
    m.review(customer, { bookingId: b.id, rating: 4, body: 'Real completed service' });
    assert.equal(m.artist(artist.id).rating, 4);
    assert.throws(() => m.review(customer, { bookingId: b.id, rating: 5, body: '' }), /already/);
    const review = m.get('SELECT id FROM reviews WHERE booking_id=?', b.id);
    m.admin(admin, 'review', { id: review.id, visible: false });
    assert.equal(m.artist(artist.id).reviewCount, 0);
  } finally {
    f.m.close();
  }
});
test('pricing taxes, coupons, peak charges, duration and cash-disabled states are server validated', () => {
  const f = fixture();
  try {
    const { m, admin, customer, request } = f;
    m.admin(admin, 'settings', {
      travelFee: 10000,
      peakFee: 20000,
      peakStart: 9,
      peakEnd: 12,
      taxPercent: 10,
      commissionPercent: 15,
    });
    m.admin(admin, 'coupon', {
      code: 'SAVE10',
      percent: 10,
      expires: NOW + 86400000 * 10,
      active: true,
    });
    const q = m.match(customer, { ...request, coupon: 'SAVE10' }).candidates[0].quote;
    assert.equal(q.base, 500000);
    assert.equal(q.discount, 50000);
    assert.equal(q.tax, 48000);
    assert.equal(q.total, 528000);
    assert.equal(q.commission, 67500);
    assert.equal(m.match(customer, { ...request, budget: 1000 }).candidates.length, 0);
    assert.throws(() => m.match(customer, { ...request, payment: 'online' }), /not configured/);
    m.admin(admin, 'settings', { cashEnabled: false });
    assert.throws(() => m.match(customer, request), /Cash/);
  } finally {
    f.m.close();
  }
});
test('reschedule atomically releases old artist and requires renewed eligibility and price consent', () => {
  const f = fixture();
  try {
    const { m, customer, artist, request } = f;
    const b = f.create();
    m.accept(artist, m.dashboard(artist).offers[0].id);
    assert.throws(
      () => m.reschedule(customer, b.id, { date: '2030-06-04', time: '10:00', acceptedTotal: 0 }),
      /price/,
    );
    const changed = m.reschedule(customer, b.id, {
      date: '2030-06-04',
      time: '10:00',
      acceptedTotal: 500000,
    });
    assert.equal(changed.artistId, null);
    assert.equal(changed.status, 'Offered to Artist');
    assert.equal(m.match(customer, request).candidates.length, 1);
    assert.equal(m.all('SELECT * FROM payments WHERE booking_id=?', b.id).length, 0);
  } finally {
    f.m.close();
  }
});
test('database persists across reopen and SQL trigger blocks conflicting assignments', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wc-market-'));
  const f = fixture(join(dir, 'db.sqlite'));
  try {
    const { m, artist } = f;
    const b = f.create();
    m.accept(artist, m.dashboard(artist).offers[0].id);
    const b2 = f.create({ date: '2030-06-04', idempotency: 'another-persist-booking' });
    assert.throws(
      () =>
        m.run(
          'UPDATE bookings SET artist_id=?,starts=?,ends=? WHERE id=?',
          artist.id,
          b.starts,
          b.ends,
          b2.id,
        ),
      /overlap/,
    );
    m.close();
    const reopened = new Marketplace(join(dir, 'db.sqlite'));
    assert.equal(
      reopened.get('SELECT artist_id FROM bookings WHERE id=?', b.id).artist_id,
      artist.id,
    );
    assert.deepEqual(
      reopened.all('SELECT version FROM migrations ORDER BY version').map((r) => r.version),
      [1, 2, 3, 4, 5, 6, 7],
    );
    reopened.close();
  } finally {
    try {
      f.m.close();
    } catch {}
    removeTestDirectory(dir);
  }
});
test('HTTP concurrent acceptance has one winner; API blocks forged roles, cross-origin writes and private files', async () => {
  const f = fixture();
  const { m, artist, admin } = f;
  const second = f.addArtist();
  m.admin(admin, 'settings', { dispatch: 'group' });
  const b = f.create();
  const offers = m.all('SELECT * FROM offers WHERE booking_id=?', b.id);
  const sessions = [artist, second].map((u) => m.login(u.email, 'test-password-123').token);
  const server = createServer('test-owner-password', { market: m });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (route, data, token, origin = base) =>
    fetch(base + '/api/' + route, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
        ...(token ? { Cookie: 'wc_session=' + token } : {}),
      },
      body: JSON.stringify(data),
    });
  try {
    const result = await Promise.all(
      [artist, second].map((u, i) =>
        post('accept', { offerId: offers.find((o) => o.artist_id === u.id).id }, sessions[i]),
      ),
    );
    assert.deepEqual(result.map((r) => r.status).sort(), [200, 409]);
    assert.equal((await post('artist', {}, sessions[0], 'https://attacker.test')).status, 403);
    assert.equal((await post('admin/settings', {}, sessions[0])).status, 403);
    assert.equal((await fetch(base + '/api/dashboard')).status, 403);
    assert.equal((await fetch(base + '/data/marketplace.sqlite')).status, 404);
    assert.equal((await fetch(base + '/marketplace.mjs')).status, 404);
    assert.equal((await fetch(base + '/marketplace.js')).status, 200);
    assert.equal((await fetch(base + '/dashboard')).status, 200);
    assert.equal((await fetch(base + '/parlours/not-real')).status, 200);
    assert.equal((await fetch(base + '/services/makeup')).status, 200);
    assert.equal((await fetch(base + '/services/all')).status, 200);
    assert.equal((await fetch(base + '/designs/facial')).status, 200);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    m.close();
  }
});

test('independent database connections racing for a group offer produce exactly one winner', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wc-concurrency-')),
    file = join(dir, 'race.sqlite'),
    f = fixture(file),
    workers = [];
  try {
    const second = f.addArtist();
    f.m.admin(f.admin, 'settings', { dispatch: 'group' });
    const b = f.create();
    const offers = f.m.all('SELECT * FROM offers WHERE booking_id=?', b.id);
    for (const artist of [f.artist, second])
      workers.push(
        new Worker(new URL('../scripts/concurrency-worker.mjs', import.meta.url), {
          workerData: {
            file,
            now: NOW,
            artistId: artist.id,
            offerId: offers.find((o) => o.artist_id === artist.id).id,
          },
        }),
      );
    await Promise.all(
      workers.map(
        (worker) =>
          new Promise((resolve, reject) => {
            worker.once('message', resolve);
            worker.once('error', reject);
          }),
      ),
    );
    const responses = workers.map(
      (worker) =>
        new Promise((resolve, reject) => {
          worker.once('message', resolve);
          worker.once('error', reject);
          worker.postMessage('accept');
        }),
    );
    const result = await Promise.all(responses);
    assert.deepEqual(result.map((r) => r.status).sort(), [200, 409]);
    assert.equal(
      f.m.get("SELECT COUNT(*) n FROM offers WHERE booking_id=? AND status='Accepted'", b.id).n,
      1,
    );
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
    f.m.close();
    removeTestDirectory(dir);
  }
});

test('drafts persist only minimal booking selections and duplicate active starts are rejected', () => {
  const f = fixture();
  try {
    f.m.saveDraft(f.customer, {
      ...f.request,
      notes: 'Sensitive details are not persisted in drafts',
    });
    const draft = f.m.dashboard(f.customer).draft;
    assert.equal(draft.status, 'Draft');
    assert.equal(draft.services[0], 'bridal-makeup');
    assert.doesNotMatch(JSON.stringify(draft), /Sensitive/);
    f.create();
    assert.equal(f.m.dashboard(f.customer).draft, null);
    assert.throws(
      () => f.create({ idempotency: 'different-request-same-time' }),
      /already have a booking/,
    );
  } finally {
    f.m.close();
  }
});

test('Basic Makeup and Touch-up requests match only their own enabled approved skill offerings', () => {
  const f = fixture();
  try {
    const basic = f.addArtist('normal-basic-makeup'),
      touch = f.addArtist('touch-up-makeup');
    assert.deepEqual(
      f.m
        .match(f.customer, { ...f.request, services: ['normal-basic-makeup'] })
        .candidates.map((c) => c.artistId),
      [basic.id],
    );
    assert.deepEqual(
      f.m
        .match(f.customer, { ...f.request, services: ['touch-up-makeup'] })
        .candidates.map((c) => c.artistId),
      [touch.id],
    );
    f.m.saveOffering(touch, {
      serviceId: 'touch-up-makeup',
      price: 5000,
      duration: 120,
      enabled: false,
    });
    assert.equal(
      f.m.match(f.customer, { ...f.request, services: ['touch-up-makeup'] }).candidates.length,
      0,
    );
  } finally {
    f.m.close();
  }
});

test('verification, daily booking limits and maximum advance-policy changes remain authoritative', () => {
  const f = fixture();
  try {
    f.m.saveArtist(f.artist, {
      accepting: true,
      zones: ['naini'],
      config: { ...f.config, maxDaily: 1 },
    });
    f.create();
    f.m.accept(f.artist, f.m.dashboard(f.artist).offers[0].id);
    assert.equal(f.m.match(f.customer, { ...f.request, time: '15:00' }).candidates.length, 0);
    f.m.admin(f.admin, 'user', { id: f.artist.id, active: false });
    assert.equal(f.m.directory().artists.length, 0);
    f.m.admin(f.admin, 'settings', { maxAdvanceDays: 1 });
    assert.throws(() => f.m.match(f.customer, f.request), /advance-booking policy/);
  } finally {
    f.m.close();
  }
});

test('cash cancellation fee uses published booking policy and refund records require actual recorded cash receipt', () => {
  const f = fixture();
  try {
    const { m, admin, artist, customer } = f;
    m.admin(admin, 'settings', { cancellationFee: 10000 });
    const cancelled = f.create();
    m.accept(artist, m.dashboard(artist).offers[0].id);
    m.admin(admin, 'settings', { cancellationFee: 90000 });
    m.transition(customer, cancelled.id, 'Cancelled');
    assert.equal(
      m.get('SELECT amount FROM payments WHERE booking_id=?', cancelled.id).amount,
      10000,
    );
    assert.throws(
      () =>
        m.admin(admin, 'refund', {
          bookingId: cancelled.id,
          amount: 10000,
          status: 'Refunded',
          reference: 'no payment',
        }),
      /recorded cash/,
    );
    const b = f.create({ date: '2030-06-04', idempotency: 'cash-refund-test' });
    m.accept(artist, m.dashboard(artist).offers[0].id);
    m.transition(artist, b.id, 'Confirmed');
    m.transition(artist, b.id, 'Artist En Route');
    m.transition(artist, b.id, 'Arrived');
    f.setTime(Date.parse('2030-06-04T10:00:00+05:30'));
    m.transition(artist, b.id, 'Service Started');
    m.transition(artist, b.id, 'Completed');
    m.cashPaid(artist, b.id);
    assert.throws(
      () =>
        m.admin(customer, 'refund', {
          bookingId: b.id,
          amount: 10000,
          status: 'Refunded',
          reference: 'bad actor',
        }),
      /Permission/,
    );
    m.admin(admin, 'refund', { bookingId: b.id, amount: 10000, status: 'Refund Pending' });
    assert.equal(
      m.dashboard(customer).bookings.find((x) => x.id === b.id).status,
      'Refund Pending',
    );
    assert.throws(
      () =>
        m.admin(admin, 'refund', {
          bookingId: b.id,
          amount: 10000,
          status: 'Refunded',
          reference: '',
        }),
      /text/,
    );
    m.admin(admin, 'refund', {
      bookingId: b.id,
      amount: 10000,
      status: 'Refunded',
      reference: 'Cash return receipt 123',
    });
    assert.equal(m.dashboard(customer).bookings.find((x) => x.id === b.id).refund.amount, 10000);
    assert.throws(
      () =>
        m.admin(admin, 'refund', {
          bookingId: b.id,
          amount: 10000,
          status: 'Refunded',
          reference: 'second return',
        }),
      /recorded cash|already/,
    );
  } finally {
    f.m.close();
  }
});

test('unconfigured payment provider cannot create, verify, or refund online transactions', async () => {
  const provider = paymentProvider();
  assert.equal(provider.capabilities.onlinePayments, false);
  await assert.rejects(() => provider.createOrder({ amount: 1 }), /not configured/);
  await assert.rejects(() => provider.verifyPayment({ success: true }), /not configured/);
  await assert.rejects(() => provider.refund({ amount: 1 }), /not configured/);
});

test('admin-assisted offers still require eligibility and unanswered requests expire at appointment time', () => {
  const f = fixture();
  try {
    f.m.admin(f.admin, 'settings', { dispatch: 'admin' });
    const b = f.create();
    assert.equal(b.status, 'Pending');
    assert.equal(f.m.dashboard(f.artist).offers.length, 0);
    const wrong = f.addArtist('normal-basic-makeup');
    assert.throws(
      () => f.m.admin(f.admin, 'assign', { bookingId: b.id, artistId: wrong.id }),
      /not eligible/,
    );
    const offered = f.m.admin(f.admin, 'assign', { bookingId: b.id, artistId: f.artist.id });
    assert.ok(offered.offerId);
    f.setTime(b.starts + 1);
    f.m.tick();
    assert.equal(f.m.dashboard(f.customer).bookings[0].status, 'Expired');
  } finally {
    f.m.close();
  }
});

test('owner login bridges to live admin permissions without changing old owner credentials', async () => {
  const f = fixture();
  const server = createServer('test-owner-password', { market: f.m });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const login = await fetch(base + '/owner/login', {
      method: 'POST',
      body: 'password=test-owner-password',
      redirect: 'manual',
    });
    const cookies = login.headers.getSetCookie();
    assert.equal(cookies.length, 2);
    const sessionCookie = cookies.find((c) => c.startsWith('wc_session=')).split(';')[0];
    const data = await (
      await fetch(base + '/api/me', { headers: { Cookie: sessionCookie } })
    ).json();
    assert.equal(data.user.role, 'admin');
    assert.equal(
      (await fetch(base + '/api/admin', { headers: { Cookie: sessionCookie } })).status,
      200,
    );
    await fetch(base + '/owner/logout', {
      method: 'POST',
      headers: { Cookie: cookies.find((c) => c.startsWith('wc_owner=')).split(';')[0] },
    });
    assert.equal(
      (await fetch(base + '/api/admin', { headers: { Cookie: sessionCookie } })).status,
      403,
    );
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    f.m.close();
  }
});
