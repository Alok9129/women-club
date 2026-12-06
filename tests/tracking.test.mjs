import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './marketplace-fixture.mjs';
import { trackingConsent, updateTracking, getTracking, pruneTracking } from '../tracking.mjs';
test('tracking requires explicit assigned-provider consent and blocks unrelated accounts', () => {
  const f = fixture();
  const { m, artist, customer } = f;
  try {
    const b = f.create();
    m.accept(artist, m.dashboard(artist).offers[0].id);
    m.transition(artist, b.id, 'Confirmed');
    const sample = { bookingId: b.id, lat: 25.4, lng: 81.8, accuracy: 15, timestamp: m.now() };
    assert.throws(() => updateTracking(m, artist, sample), /Enable/);
    assert.throws(
      () => trackingConsent(m, customer, { bookingId: b.id, enabled: true }),
      /assigned/,
    );
    trackingConsent(m, artist, { bookingId: b.id, enabled: true });
    assert.throws(() => updateTracking(m, artist, { ...sample, lat: 91 }), /coordinates/);
    assert.throws(
      () => updateTracking(m, artist, { ...sample, timestamp: m.now() - 180000 }),
      /stale/,
    );
    updateTracking(m, artist, sample);
    assert.throws(() => getTracking(m, f.account('customer'), b.id), /not found/);
    assert.equal(getTracking(m, customer, b.id).location.lat, 25.4);
    assert.equal(getTracking(m, customer, b.id).eta, null);
    assert.throws(
      () => updateTracking(m, artist, { ...sample, timestamp: m.now() + 1 }),
      /10 seconds/,
    );
    trackingConsent(m, artist, { bookingId: b.id, enabled: false });
    assert.equal(getTracking(m, customer, b.id).location, null);
  } finally {
    m.close();
  }
});
test('tracking expires and is deleted when appointment lifecycle ends', () => {
  const f = fixture();
  const { m, artist, customer } = f;
  try {
    const b = f.create();
    m.accept(artist, m.dashboard(artist).offers[0].id);
    m.transition(artist, b.id, 'Confirmed');
    trackingConsent(m, artist, { bookingId: b.id, enabled: true });
    updateTracking(m, artist, {
      bookingId: b.id,
      lat: 25,
      lng: 81,
      accuracy: 10,
      timestamp: m.now(),
    });
    f.advance(121000);
    pruneTracking(m);
    assert.equal(getTracking(m, customer, b.id).location, null);
    trackingConsent(m, artist, { bookingId: b.id, enabled: true });
    m.transition(artist, b.id, 'Cancelled');
    assert.equal(m.get('SELECT count(*) n FROM booking_tracking').n, 0);
    assert.throws(
      () => trackingConsent(m, artist, { bookingId: b.id, enabled: true }),
      /confirmed/,
    );
  } finally {
    m.close();
  }
});
test('provider cancellation requires customer consent before bounded replacement dispatch', () => {
  const f = fixture();
  const { m, artist, customer } = f;
  try {
    const b = f.create();
    m.accept(artist, m.dashboard(artist).offers[0].id);
    const replacement = f.addArtist();
    m.transition(artist, b.id, 'Cancelled');
    assert.throws(() => m.reassign(artist, b.id), /customer/);
    const retried = m.reassign(customer, b.id);
    assert.equal(retried.artistId, null);
    const offer = m.dashboard(replacement).offers[0];
    assert.ok(offer);
    m.accept(replacement, offer.id);
    assert.equal(
      m.get('SELECT artist_id FROM bookings WHERE id=?', b.id).artist_id,
      replacement.id,
    );
    assert.throws(() => m.reassign(customer, b.id), /eligible/);
  } finally {
    m.close();
  }
});
