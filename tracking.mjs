import { routingProvider } from './routing.mjs';
const active = new Set(['Confirmed', 'Artist En Route']);
function fail(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
function booking(m, user, id) {
  m.require(user);
  const b = m.get('SELECT * FROM bookings WHERE id=?', id);
  fail(
    b && (b.customer_id === user.id || b.artist_id === user.id || user.role === 'admin'),
    'Booking not found',
    404,
  );
  return b;
}
function canShare(b) {
  return active.has(b.status) && (JSON.parse(b.request).serviceMode || 'home') === 'home';
}
export function pruneTracking(m) {
  m.run(
    "DELETE FROM booking_tracking WHERE received_at<? OR booking_id IN (SELECT id FROM bookings WHERE status NOT IN ('Confirmed','Artist En Route'))",
    m.now() - 120000,
  );
}
export function trackingConsent(m, user, { bookingId, enabled }) {
  const b = booking(m, user, bookingId);
  fail(b.artist_id === user.id, 'Only the assigned artist can share location', 403);
  fail(typeof enabled === 'boolean', 'Consent must be explicit');
  if (!enabled) {
    m.run('DELETE FROM booking_tracking WHERE booking_id=?', bookingId);
    m.audit(user, 'tracking.stopped', bookingId);
    return { sharing: false };
  }
  fail(canShare(b), 'Tracking is available only for a confirmed home visit');
  m.run(
    'INSERT INTO booking_tracking(booking_id,artist_id,consent,received_at) VALUES(?,?,1,?) ON CONFLICT(booking_id) DO UPDATE SET consent=1,lat=NULL,lng=NULL,captured_at=NULL,received_at=excluded.received_at',
    bookingId,
    user.id,
    m.now(),
  );
  m.audit(user, 'tracking.started', bookingId);
  return { sharing: true };
}
export function updateTracking(m, user, data) {
  return m.transaction(() => {
    const b = booking(m, user, data.bookingId);
    fail(b.artist_id === user.id, 'Assigned artist required', 403);
    fail(canShare(b), 'Tracking is not active for this appointment', 409);
    const row = m.get('SELECT * FROM booking_tracking WHERE booking_id=? AND consent=1', b.id);
    fail(row, 'Enable location sharing first', 409);
    for (const [key, min, max] of [
      ['lat', -90, 90],
      ['lng', -180, 180],
      ['accuracy', 0, 10000],
    ])
      fail(
        typeof data[key] === 'number' &&
          Number.isFinite(data[key]) &&
          data[key] >= min &&
          data[key] <= max,
        'Invalid coordinates or accuracy',
      );
    fail(
      Number.isSafeInteger(data.timestamp) &&
        data.timestamp >= m.now() - 120000 &&
        data.timestamp <= m.now() + 30000,
      'Location is stale or has an invalid timestamp',
    );
    fail(!row.captured_at || data.timestamp > row.captured_at, 'Location is out of order');
    fail(
      !row.captured_at || m.now() - row.received_at >= 10000,
      'Location updates are limited to once per 10 seconds',
      429,
    );
    m.run(
      'UPDATE booking_tracking SET lat=?,lng=?,accuracy=?,captured_at=?,received_at=? WHERE booking_id=?',
      data.lat,
      data.lng,
      data.accuracy,
      data.timestamp,
      m.now(),
      b.id,
    );
    return { updated: true };
  });
}
export function getTracking(m, user, id) {
  const b = booking(m, user, id);
  pruneTracking(m);
  const row = canShare(b)
    ? m.get('SELECT * FROM booking_tracking WHERE booking_id=? AND consent=1', id)
    : null;
  return {
    bookingId: id,
    status: b.status,
    appointment: b.starts,
    sharing: !!row,
    location:
      row?.lat != null
        ? { lat: row.lat, lng: row.lng, accuracy: row.accuracy, timestamp: row.captured_at }
        : null,
    eta: null,
    etaMessage:
      'Live road ETA is unavailable. Please use the appointment time and provider status.',
    mapAvailable: false,
  };
}
export async function trackingWithEta(m, user, id, router = routingProvider()) {
  const result = getTracking(m, user, id);
  if (!result.location || !router.capabilities.roadEta) return result;
  const destination = JSON.parse(
    m.get('SELECT request FROM bookings WHERE id=?', id).request,
  ).address;
  if (destination.lat == null || destination.lng == null) return result;
  try {
    const eta = await router.estimate({
      origin: result.location,
      destination: { lat: destination.lat, lng: destination.lng },
    });
    if (
      Number.isFinite(eta.seconds) &&
      eta.seconds >= 0 &&
      typeof eta.source === 'string' &&
      eta.source
    ) {
      result.eta = { seconds: eta.seconds, source: eta.source, calculatedAt: m.now() };
      result.etaMessage = `Road travel estimate: approximately ${Math.ceil(eta.seconds / 60)} minutes (${eta.source}). Traffic and conditions may change.`;
    }
  } catch {
    /* Provider errors do not fabricate an arrival time or expose credentials. */
  }
  return result;
}
