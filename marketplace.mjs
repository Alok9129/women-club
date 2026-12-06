import { integrationStatus } from './notifications.mjs';
import { PaymentService } from './payment-service.mjs';
import { trackingConsent, updateTracking, pruneTracking, trackingWithEta } from './tracking.mjs';
import { importPlaces, linkZone, searchPlaces, validateAddressPin } from './geography.mjs';
import { accountMailer, requestAccountToken, consumeAccountToken } from './account-recovery.mjs';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { paymentProvider } from './payments.mjs';
import { randomUUID, randomBytes, createHash, scryptSync, timingSafeEqual } from 'node:crypto';
const json = (s) => JSON.parse(s || '{}');
const hash = (s) => createHash('sha256').update(s).digest('hex');
export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const safeUrl = (value) => {
  try {
    const url = new URL(text(value, 8, 500));
    fail(url.protocol === 'https:', 'Use an HTTPS URL');
    return url.href;
  } catch {
    throw new Problem(400, 'Use a valid HTTPS photograph or portfolio URL');
  }
};
const publicConfig = (c) => {
  const { lat, lng, ...safe } = c;
  return safe;
};
const fail = (ok, message, status = 400) => {
  if (!ok) throw new Problem(status, message);
};
const text = (v, min = 0, max = 500) => {
  fail(
    typeof v === 'string' && v.trim().length >= min && v.length <= max,
    'Invalid or missing text field',
  );
  return v.trim();
};
const num = (v, min, max) => {
  const n = Number(v);
  fail(Number.isFinite(n) && n >= min && n <= max, 'Number is outside its permitted range');
  return n;
};
const integer = (v, min, max) => {
  const n = num(v, min, max);
  fail(Number.isInteger(n), 'Whole number required');
  return n;
};
const minute = (s) => {
  fail(/^([01]\d|2[0-3]):[0-5]\d$/.test(s), 'Invalid time');
  return Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
};
const terminal = [
  'Cancelled',
  'Expired',
  'No Artist Available',
  'Completed',
  'Refund Pending',
  'Refunded',
];
const saltPassword = (p) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(p, salt, 32).toString('hex')}`;
};
const validPassword = (p, record) => {
  const [salt, digest] = record.split(':');
  return timingSafeEqual(Buffer.from(digest, 'hex'), scryptSync(p, salt, 32));
};
const dayOf = (t) => new Date(t + 330 * 60000).toISOString().slice(0, 10);
const clockOf = (t) => {
  const d = new Date(t + 330 * 60000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};
const distance = (a, b) => {
  const r = Math.PI / 180,
    dlat = (b.lat - a.lat) * r,
    dlng = (b.lng - a.lng) * r;
  return (
    6371 *
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin(dlat / 2) ** 2 +
          Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dlng / 2) ** 2,
      ),
    )
  );
};
const defaults = {
  dispatch: 'sequential',
  groupSize: 3,
  responseSeconds: 120,
  maxAdvanceDays: 180,
  minNotice: 60,
  travelBuffer: 30,
  travelSpeed: 20,
  travelFee: 0,
  peakFee: 0,
  peakStart: 17,
  peakEnd: 21,
  taxPercent: 0,
  commissionPercent: 10,
  cancellationHours: 24,
  cancellationFee: 0,
  cashEnabled: true,
  weights: { distance: 2, rating: 10, price: 0.01, experience: 1, fairness: 2 },
};
const serviceNames = [
  'Bridal Makeup',
  'HD Bridal Makeup',
  'Airbrush Makeup',
  'Engagement Makeup',
  'Party Makeup',
  'Reception Makeup',
  'Normal/Basic Makeup',
  'Touch-up Makeup',
  'Eye Makeup',
  'Hairstyling',
  'Saree Draping',
  'Pre-bridal Services',
  'Facial and Skincare',
];
export class Marketplace {
  constructor(file = ':memory:', { now = Date.now } = {}) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file, { timeout: 5000 });
    this.now = now;
    this.db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    for (const migration of [
      '001-marketplace.sql',
      '002-integrity.sql',
      '003-account-recovery.sql',
      '004-geography.sql',
      '005-service-modes.sql',
      '006-tracking.sql',
      '007-payment-ledger.sql',
    ]) {
      const version = Number(migration.slice(0, 3));
      if (version <= 2 || !this.get('SELECT version FROM migrations WHERE version=?', version))
        this.transaction(() =>
          this.db.exec(readFileSync(new URL('./migrations/' + migration, import.meta.url), 'utf8')),
        );
    }
    this.paymentProvider = paymentProvider();
    this.run('INSERT OR IGNORE INTO settings VALUES(?,?)', 'platform', JSON.stringify(defaults));
    this.run('INSERT OR IGNORE INTO cities VALUES(?,?,1)', 'prayagraj', 'Prayagraj');
    for (const name of [
      'Naini',
      'Civil Lines',
      'Katra',
      'Jhunsi',
      'Allahpur',
      'Alopibagh',
      'Daraganj',
      'George Town',
      'Phaphamau',
      'Bamrauli',
    ])
      this.run(
        'INSERT OR IGNORE INTO zones VALUES(?,?,?,?,1)',
        name.toLowerCase().replaceAll(' ', '-'),
        'prayagraj',
        name,
        name,
      );
    for (const service of JSON.parse(
      readFileSync(new URL('./beauty-menu.json', import.meta.url), 'utf8'),
    ).services)
      this.run(
        'INSERT OR IGNORE INTO services(id,name,category) VALUES(?,?,?)',
        service.id,
        service.name,
        service.category,
      );
    for (const name of serviceNames)
      this.run(
        'INSERT OR IGNORE INTO services(id,name,category) VALUES(?,?,?)',
        name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name,
        name.includes('Bridal') || name.includes('bridal')
          ? 'Bridal'
          : name === 'Hairstyling'
            ? 'Hair care'
            : name === 'Facial and Skincare'
              ? 'Facials & skin'
              : 'Makeup',
      );
    this.db.exec(
      "INSERT OR IGNORE INTO geographic_places(id,name,kind,source,verification) SELECT 'legacy-'||id,name,'locality','Existing operator-defined zone; geographic provenance not supplied','Unverified' FROM zones; INSERT OR IGNORE INTO zone_places SELECT id,'legacy-'||id FROM zones;",
    );
  }
  run(sql, ...a) {
    return this.db.prepare(sql).run(...a);
  }
  get(sql, ...a) {
    return this.db.prepare(sql).get(...a);
  }
  all(sql, ...a) {
    return this.db.prepare(sql).all(...a);
  }
  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
  settings() {
    const stored = json(this.get('SELECT value FROM settings WHERE id=?', 'platform').value);
    return { ...defaults, ...stored, weights: { ...defaults.weights, ...stored.weights } };
  }
  audit(actor, action, target) {
    this.run(
      'INSERT INTO audit(id,actor_id,action,target) VALUES(?,?,?,?)',
      randomUUID(),
      actor?.id || null,
      action,
      target,
    );
  }
  notify(user, booking, message) {
    this.run(
      'INSERT INTO notifications(id,user_id,booking_id,message) VALUES(?,?,?,?)',
      randomUUID(),
      user,
      booking,
      message,
    );
  }
  require(user, ...roles) {
    fail(
      user && user.active && (!roles.length || roles.includes(user.role)),
      'Permission denied',
      403,
    );
  }
  register(data, admin = false) {
    const name = text(data.name, 2, 80),
      email = text(data.email, 5, 160).toLowerCase(),
      phone = text(data.phone, 10, 15),
      password = data.password,
      role = data.role || 'customer';
    fail(
      typeof password === 'string' && password.length >= 10 && password.length <= 256,
      'Use a password with 10?256 characters',
    );
    fail(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && /^[6-9]\d{9}$/.test(phone),
      'Valid email and Indian mobile number required',
    );
    fail(
      ['customer', 'artist', 'owner', ...(admin ? ['admin'] : [])].includes(role),
      'Invalid role',
    );
    fail(!email.endsWith('@internal.invalid'), 'Reserved email domain');
    fail(!this.get('SELECT id FROM users WHERE email=?', email), 'Email already registered', 409);
    const id = randomUUID();
    this.transaction(() => {
      this.run(
        'INSERT INTO users(id,name,email,phone,password,role) VALUES(?,?,?,?,?,?)',
        id,
        name,
        email,
        phone,
        saltPassword(password),
        role,
      );
      if (role === 'artist') this.run('INSERT INTO artists(id) VALUES(?)', id);
      this.audit({ id }, 'account.register', id);
    });
    return this.user(id);
  }
  user(id) {
    return this.get('SELECT id,name,email,phone,role,active FROM users WHERE id=?', id);
  }
  login(email, password) {
    fail(typeof password === 'string' && password.length <= 256, 'Invalid email or password', 401);
    const u = this.get('SELECT * FROM users WHERE email=?', String(email).trim().toLowerCase());
    const dummy = '00000000000000000000000000000000:' + '00'.repeat(32);
    fail(
      validPassword(password, u?.password || dummy) && u?.active,
      'Invalid email or password',
      401,
    );
    const token = randomBytes(32).toString('hex');
    this.run('DELETE FROM sessions WHERE expires<?', this.now());
    this.run('INSERT INTO sessions VALUES(?,?,?)', hash(token), u.id, this.now() + 86400000);
    return { token, user: this.user(u.id) };
  }
  session(token) {
    return token
      ? this.get(
          'SELECT u.id,u.name,u.email,u.phone,u.role,u.active FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>? AND u.active=1',
          hash(token),
          this.now(),
        )
      : null;
  }
  logout(token) {
    if (token) this.run('DELETE FROM sessions WHERE token=?', hash(token));
  }
  zone(id) {
    const z = this.get(
      'SELECT z.*,c.name city FROM zones z JOIN cities c ON c.id=z.city_id WHERE z.id=? AND z.active=1 AND c.active=1',
      id,
    );
    fail(z, 'This location is outside our current service area. Choose an enabled locality.', 422);
    return z;
  }
  catalogue() {
    return {
      cities: this.all('SELECT * FROM cities WHERE active=1'),
      zones: this.all(
        'SELECT z.* FROM zones z JOIN cities c ON c.id=z.city_id WHERE z.active=1 AND c.active=1',
      ),
      services: this.all('SELECT * FROM services WHERE active=1').map((s) => ({
        ...s,
        ...this.get(
          'SELECT description,preparation,duration,home_service,parlour_visit,cancellation_hours,cancellation_fee FROM service_details WHERE service_id=?',
          s.id,
        ),
      })),
      policy: this.settings(),
      payments: {
        cash: this.settings().cashEnabled,
        online: this.paymentProvider.capabilities.onlinePayments,
      },
    };
  }
  address(user, data) {
    this.require(user, 'customer');
    this.zone(data.zoneId);
    const lat = data.lat == null || data.lat === '' ? null : num(data.lat, -90, 90),
      lng = data.lng == null || data.lng === '' ? null : num(data.lng, -180, 180);
    fail((lat === null) === (lng === null), 'Both coordinates are required');
    const record = {
      id: randomUUID(),
      user_id: user.id,
      label: text(data.label || 'Home', 1, 40),
      zone_id: data.zoneId,
      address: text(data.address, 10, 300),
      landmark: text(data.landmark || '', 0, 100),
      pincode: text(data.pincode || '', 0, 6),
      lat,
      lng,
    };
    fail(!record.pincode || /^\d{6}$/.test(record.pincode), 'Use a six-digit pincode');
    validateAddressPin(this, record.zone_id, record.pincode);
    this.run('INSERT INTO addresses VALUES(?,?,?,?,?,?,?,?,?)', ...Object.values(record));
    return record;
  }
  ownsParlour(user, id) {
    this.require(user, 'owner', 'admin');
    const p = this.get('SELECT * FROM parlours WHERE id=?', id);
    fail(p && (user.role === 'admin' || p.owner_id === user.id), 'Parlour not found', 404);
    return p;
  }
  saveParlour(user, data) {
    this.require(user, 'owner', 'admin');
    this.zone(data.zoneId);
    const previous = data.id ? this.ownsParlour(user, data.id) : null;
    const id = previous?.id || randomUUID();
    const config = this.validateConfig(data.config || {}, true);
    this.run(
      'INSERT INTO parlours(id,owner_id,name,zone_id,address,phone,config) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,zone_id=excluded.zone_id,address=excluded.address,phone=excluded.phone,config=excluded.config',
      id,
      previous?.owner_id || user.id,
      text(data.name, 2, 120),
      data.zoneId,
      text(data.address, 10, 300),
      text(data.phone, 10, 15),
      JSON.stringify(config),
    );
    this.audit(user, 'parlour.save', id);
    return this.get('SELECT * FROM parlours WHERE id=?', id);
  }
  validateConfig(c, parlour = false) {
    const cfg = {
      homeService: c.homeService !== false,
      parlourVisit: c.parlourVisit === true,
      cancellationHours: integer(c.cancellationHours ?? 24, 0, 720),
      cancellationFee: integer(c.cancellationFee ?? 0, 0, 1000000),
      days: Array.isArray(c.days)
        ? [...new Set(c.days.map((d) => integer(d, 0, 6)))]
        : [1, 2, 3, 4, 5, 6],
      start: c.start || '09:00',
      end: c.end || '18:00',
      breaks: c.breaks || [],
      leave: c.leave || [],
      maxDaily: integer(c.maxDaily ?? 5, 1, 30),
      notice: integer(c.notice ?? 120, 0, 43200),
      maxDistance: num(c.maxDistance ?? 15, 0, 200),
      travelBuffer: integer(c.travelBuffer ?? 30, 0, 240),
      gender: ['Female', 'Male', 'Other'].includes(c.gender) ? c.gender : '',
      bio: text(c.bio || '', 0, 1500),
      policy: text(c.policy || '', 0, 1500),
      cancellation: text(c.cancellation || '', 0, 1500),
      portfolio: [],
      notifications: c.notifications !== false,
    };
    fail(minute(cfg.start) < minute(cfg.end), 'Closing time must follow opening time');
    fail(Array.isArray(cfg.breaks) && cfg.breaks.length <= 10, 'Invalid breaks');
    cfg.breaks = cfg.breaks.map((b) => {
      fail(minute(b.start) < minute(b.end), 'Invalid break');
      return { start: b.start, end: b.end };
    });
    fail(
      Array.isArray(cfg.leave) &&
        cfg.leave.length <= 366 &&
        cfg.leave.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
      'Invalid leave dates',
    );
    if (c.lat != null && c.lat !== '' && c.lng != null && c.lng !== '') {
      cfg.lat = num(c.lat, -90, 90);
      cfg.lng = num(c.lng, -180, 180);
    }
    // Remote portfolios are links, never uploaded or fetched by the server.
    for (const entry of (Array.isArray(c.portfolio) ? c.portfolio : []).slice(0, 12)) {
      cfg.portfolio.push(safeUrl(entry));
    }
    if (c.photo) {
      cfg.photo = safeUrl(c.photo);
    }
    if (parlour) {
      cfg.zones = (c.zones || []).map((z) => this.zone(z).id);
    }
    return cfg;
  }
  saveArtist(user, data) {
    this.require(user, 'artist', 'owner', 'admin');
    const id = data.id || user.id;
    const a = this.get('SELECT * FROM artists WHERE id=?', id);
    fail(a, 'Artist not found', 404);
    if (user.role === 'owner') this.ownsParlour(user, a.parlour_id);
    else fail(user.role === 'admin' || id === user.id, 'Permission denied', 403);
    const cfg = this.validateConfig(data.config || {});
    const zones = [...new Set(data.zones || [])];
    zones.forEach((z) => this.zone(z));
    this.transaction(() => {
      this.run(
        'UPDATE artists SET accepting=?,experience=?,config=? WHERE id=?',
        data.accepting ? 1 : 0,
        integer(data.experience || 0, 0, 70),
        JSON.stringify(cfg),
        id,
      );
      this.run('DELETE FROM artist_zones WHERE artist_id=?', id);
      zones.forEach((z) => this.run('INSERT INTO artist_zones VALUES(?,?)', id, z));
      this.audit(user, 'artist.save', id);
    });
    return this.artist(id);
  }
  artist(id) {
    const a = this.get(
      'SELECT a.*,u.name,u.active FROM artists a JOIN users u ON u.id=a.id WHERE a.id=?',
      id,
    );
    if (!a) return null;
    return {
      ...a,
      config: json(a.config),
      zones: this.all('SELECT zone_id FROM artist_zones WHERE artist_id=?', id).map(
        (z) => z.zone_id,
      ),
      services: this.all(
        'SELECT o.*,s.name,s.category,s.approval_required FROM offerings o JOIN services s ON s.id=o.service_id WHERE o.artist_id=? AND s.active=1',
        id,
      ),
      ...this.rating('artist_id', id),
    };
  }
  rating(column, id) {
    const r = this.get(
      `SELECT AVG(rating) rating,COUNT(*) reviewCount FROM reviews WHERE ${column}=? AND visible=1`,
      id,
    );
    return r;
  }
  saveOffering(user, data) {
    this.require(user, 'artist', 'owner', 'admin');
    const id = data.artistId || user.id;
    const a = this.artist(id);
    fail(a, 'Artist not found', 404);
    if (user.role === 'owner') this.ownsParlour(user, a.parlour_id);
    else fail(user.role === 'admin' || id === user.id, 'Permission denied', 403);
    fail(
      this.get('SELECT id FROM services WHERE id=? AND active=1', data.serviceId),
      'Unknown service',
    );
    const previous = this.get(
      'SELECT * FROM offerings WHERE artist_id=? AND service_id=?',
      id,
      data.serviceId,
    );
    this.run(
      'INSERT INTO offerings VALUES(?,?,?,?,?,?) ON CONFLICT(artist_id,service_id) DO UPDATE SET price=excluded.price,duration=excluded.duration,enabled=excluded.enabled',
      id,
      data.serviceId,
      integer(Math.round(num(data.price, 0, 1000000) * 100), 0, 100000000),
      integer(data.duration, 15, 720),
      data.enabled === false ? 0 : 1,
      previous?.approved || 0,
    );
    this.audit(user, 'offering.save', id);
    return this.artist(id);
  }
  saveParlourService(user, data) {
    this.ownsParlour(user, data.parlourId);
    fail(this.get('SELECT id FROM services WHERE id=?', data.serviceId), 'Unknown service');
    this.run(
      'INSERT INTO parlour_services VALUES(?,?,?,?) ON CONFLICT(parlour_id,service_id) DO UPDATE SET price=excluded.price,duration=excluded.duration',
      data.parlourId,
      data.serviceId,
      Math.round(num(data.price, 0, 1000000) * 100),
      integer(data.duration, 15, 720),
    );
    this.audit(user, 'parlour.service', data.parlourId);
    return { ok: true };
  }
  joinParlour(user, data) {
    this.require(user, 'artist');
    fail(
      !this.get(
        "SELECT id FROM bookings WHERE artist_id=? AND status NOT IN ('Completed','Cancelled','Expired','Refunded','Refund Pending')",
        user.id,
      ),
      'Resolve assigned appointments before changing parlour membership',
    );
    if (data.parlourId) {
      const p = this.get(
        'SELECT id FROM parlours WHERE id=? AND verification=?',
        data.parlourId,
        'Verified',
      );
      fail(p, 'Approved parlour required');
    }
    this.run(
      'UPDATE artists SET parlour_id=?,verification=? WHERE id=?',
      data.parlourId || null,
      'Pending',
      user.id,
    );
    this.audit(user, 'staff.membership', user.id);
    return { ok: true };
  }
  validateRequest(user, data, preview = false) {
    this.require(user, 'customer');
    const serviceMode = data.serviceMode || 'home';
    fail(['home', 'parlour'].includes(serviceMode), 'Unsupported service mode');
    let venue = null;
    if (serviceMode === 'parlour') {
      venue = this.get(
        "SELECT p.* FROM parlours p JOIN users u ON u.id=p.owner_id WHERE p.id=? AND p.verification='Verified' AND u.active=1",
        data.parlourId,
      );
      fail(
        venue && json(venue.config).parlourVisit === true,
        'Select an approved parlour accepting venue visits',
      );
    }
    const address = venue
      ? {
          zone_id: venue.zone_id,
          address: venue.address,
          venueId: venue.id,
          label: venue.name,
          lat: json(venue.config).lat ?? null,
          lng: json(venue.config).lng ?? null,
        }
      : preview
        ? { zone_id: this.zone(data.zoneId).id, lat: null, lng: null }
        : this.get('SELECT * FROM addresses WHERE id=? AND user_id=?', data.addressId, user.id);
    fail(address, 'Select your saved service address');
    this.zone(address.zone_id);
    fail(
      Array.isArray(data.services) && data.services.length > 0 && data.services.length <= 15,
      'Choose at least one service',
    );
    const services = [...new Set(data.services)];
    services.forEach((id) =>
      fail(
        this.get('SELECT id FROM services WHERE id=? AND active=1', id),
        'Unknown or disabled service',
      ),
    );
    fail(
      /^\d{4}-\d{2}-\d{2}$/.test(data.date) && /^\d{2}:\d{2}$/.test(data.time),
      'Choose date and time',
    );
    minute(data.time);
    const starts = Date.parse(`${data.date}T${data.time}:00+05:30`);
    fail(Number.isFinite(starts) && dayOf(starts) === data.date, 'Invalid appointment date');
    const settings = this.settings();
    fail(
      starts >= this.now() + settings.minNotice * 60000 &&
        starts <= this.now() + settings.maxAdvanceDays * 86400000,
      'Appointment outside advance-booking policy',
    );
    const request = {
      serviceMode,
      address,
      services,
      starts,
      people: integer(data.people || 1, 1, 20),
      budget: data.budget ? Math.round(num(data.budget, 1, 1000000) * 100) : null,
      maxDuration: data.maxDuration ? integer(data.maxDuration, 15, 1440) : null,
      notes: text(data.notes || '', 0, 1500),
      occasion: text(data.occasion || '', 0, 120),
      style: text(data.style || '', 0, 120),
      sensitivities: text(data.sensitivities || '', 0, 500),
      gender: ['Female', 'Male', 'Other'].includes(data.gender) ? data.gender : '',
      parlourId: data.parlourId || null,
      artistId: data.artistId || null,
      coupon: text(data.coupon || '', 0, 30).toUpperCase(),
      payment: data.payment || 'cash',
      mode: data.mode === 'instant' ? 'instant' : 'scheduled',
    };
    if (request.coupon)
      fail(
        this.get(
          'SELECT code FROM coupons WHERE code=? AND active=1 AND expires>?',
          request.coupon,
          this.now(),
        ),
        'Coupon is invalid or expired',
      );
    fail(
      request.payment === 'cash' && settings.cashEnabled,
      'Online payments are not configured. Cash at Service must be enabled.',
      422,
    );
    if (request.parlourId)
      fail(
        this.get(
          'SELECT id FROM parlours WHERE id=? AND verification=?',
          request.parlourId,
          'Verified',
        ),
        'Parlour is not approved',
      );
    return request;
  }
  quote(a, r) {
    const settings = { ...this.settings() };
    if (r.parlourId) {
      const pc = json(this.get('SELECT config FROM parlours WHERE id=?', r.parlourId)?.config);
      if (pc.cancellationHours != null) settings.cancellationHours = pc.cancellationHours;
      if (pc.cancellationFee != null) settings.cancellationFee = pc.cancellationFee;
    }
    let base = 0,
      duration = 0;
    const lines = [];
    for (const id of r.services) {
      const s = this.get('SELECT * FROM services WHERE id=? AND active=1', id),
        o = a.services.find((o) => o.service_id === id && o.enabled);
      if (!s || !o || (s.approval_required && !o.approved)) return null;
      const detail = this.get('SELECT * FROM service_details WHERE service_id=?', id);
      if (detail?.cancellation_hours != null)
        settings.cancellationHours = Math.max(
          settings.cancellationHours,
          detail.cancellation_hours,
        );
      if (detail?.cancellation_fee != null)
        settings.cancellationFee = Math.max(settings.cancellationFee, detail.cancellation_fee);
      if (detail && (r.serviceMode === 'parlour' ? !detail.parlour_visit : !detail.home_service))
        return null;
      if (s.advance_percent > 0) return null;
      if (
        r.starts < this.now() + s.minimum_notice * 60000 ||
        r.starts > this.now() + s.advance_days * 86400000
      )
        return null;
      let rate = o;
      if (r.parlourId) {
        rate = this.get(
          'SELECT * FROM parlour_services WHERE parlour_id=? AND service_id=?',
          r.parlourId,
          id,
        );
        if (!rate) return null;
      }
      base += rate.price * r.people;
      duration += rate.duration * r.people;
      lines.push({
        serviceId: id,
        name: s.name,
        price: rate.price,
        quantity: r.people,
        duration: rate.duration,
      });
    }
    const travel = r.serviceMode === 'parlour' ? 0 : settings.travelFee,
      peak =
        clockOf(r.starts) >= settings.peakStart * 60 && clockOf(r.starts) < settings.peakEnd * 60
          ? settings.peakFee
          : 0;
    const coupon = r.coupon
      ? this.get(
          'SELECT * FROM coupons WHERE code=? AND active=1 AND expires>?',
          r.coupon,
          this.now(),
        )
      : null;
    if (r.coupon && !coupon) return null;
    const discount = Math.round((base * (coupon?.percent || 0)) / 100),
      tax = Math.round(((base + travel + peak - discount) * settings.taxPercent) / 100),
      total = base + travel + peak - discount + tax;
    return {
      lines,
      base,
      travel,
      peak,
      discount,
      tax,
      total,
      duration,
      commission: Math.round(((base - discount) * settings.commissionPercent) / 100),
      currency: 'INR',
      payment: 'cash',
      cancellationHours: settings.cancellationHours,
      cancellationFee: settings.cancellationFee,
    };
  }
  eligible(a, r, exclude = '') {
    if (
      !a ||
      !a.active ||
      a.verification !== 'Verified' ||
      !a.accepting ||
      (r.serviceMode !== 'parlour' && !a.zones.includes(r.address.zone_id))
    )
      return null;
    try {
      this.zone(r.address.zone_id);
    } catch {
      return null;
    }
    if (
      (r.artistId && r.artistId !== a.id) ||
      (r.parlourId && r.parlourId !== a.parlour_id) ||
      (r.gender && r.gender !== a.config.gender)
    )
      return null;
    if (
      a.parlour_id &&
      !this.get(
        "SELECT p.id FROM parlours p JOIN users u ON u.id=p.owner_id WHERE p.id=? AND p.verification='Verified' AND u.active=1",
        a.parlour_id,
      )
    )
      return null;
    const cfg = a.config;
    if (r.serviceMode === 'parlour' ? !cfg.parlourVisit : cfg.homeService === false) return null;
    const s = this.settings(),
      quote = this.quote(a, r);
    if (
      !quote ||
      (r.budget && quote.total > r.budget) ||
      (r.maxDuration && quote.duration > r.maxDuration)
    )
      return null;
    const duration = quote.duration,
      ends = r.starts + duration * 60000,
      date = dayOf(r.starts),
      day = new Date(r.starts + 330 * 60000).getUTCDay();
    if (
      !cfg.days?.includes(day) ||
      cfg.leave?.includes(date) ||
      dayOf(ends) !== date ||
      clockOf(r.starts) < minute(cfg.start) ||
      clockOf(ends) > minute(cfg.end) ||
      r.starts < this.now() + Math.max(cfg.notice || 0, s.minNotice) * 60000
    )
      return null;
    if (
      cfg.breaks?.some((b) => clockOf(r.starts) < minute(b.end) && clockOf(ends) > minute(b.start))
    )
      return null;
    if (r.parlourId) {
      const p = this.get(
        'SELECT * FROM parlours WHERE id=? AND verification=?',
        r.parlourId,
        'Verified',
      );
      if (!p) return null;
      const pc = json(p.config);
      if (
        (r.serviceMode === 'parlour'
          ? pc.parlourVisit !== true
          : pc.homeService === false || !pc.zones?.includes(r.address.zone_id)) ||
        !pc.days?.includes(day) ||
        clockOf(r.starts) < minute(pc.start) ||
        clockOf(ends) > minute(pc.end) ||
        pc.leave?.includes(date) ||
        pc.breaks?.some((b) => clockOf(r.starts) < minute(b.end) && clockOf(ends) > minute(b.start))
      )
        return null;
    }
    let km = null;
    if (r.serviceMode !== 'parlour' && cfg.lat != null && r.address.lat != null) {
      km = distance(cfg, r.address);
      if (km > cfg.maxDistance) return null;
    }
    const buffer = Math.max(
      s.travelBuffer,
      cfg.travelBuffer || 0,
      km == null ? 0 : Math.ceil((km / s.travelSpeed) * 60),
    );
    if (r.starts < this.now() + buffer * 60000) return null;
    const busy = this.all(
      "SELECT * FROM bookings WHERE artist_id=? AND id<>? AND status NOT IN ('Cancelled','Expired','No Artist Available','Refunded','Refund Pending')",
      a.id,
      exclude,
    );
    if (busy.filter((b) => dayOf(b.starts) === date).length >= cfg.maxDaily) return null;
    for (const b of busy) {
      const other = json(b.request).address;
      const between =
        other?.lat != null && r.address.lat != null
          ? Math.ceil((distance(other, r.address) / s.travelSpeed) * 60)
          : 0;
      const padding = Math.max(buffer, between) * 60000;
      if (b.starts < ends + padding && b.ends > r.starts - padding) return null;
    }
    return {
      artistId: a.id,
      name: a.name,
      parlourId: a.parlour_id,
      experience: a.experience,
      rating: a.rating,
      reviewCount: a.reviewCount,
      distance: km,
      quote,
      ends,
      score:
        (a.rating || 0) * s.weights.rating +
        a.experience * s.weights.experience -
        (km || 0) * s.weights.distance -
        (quote.total / 100) * s.weights.price -
        busy.filter((b) => dayOf(b.starts) === date).length * (s.weights.fairness ?? 2),
    };
  }
  candidates(r, exclude = '') {
    return this.all('SELECT id FROM artists WHERE verification=? AND accepting=1', 'Verified')
      .map((a) => this.eligible(this.artist(a.id), r, exclude))
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.artistId.localeCompare(b.artistId));
  }
  alternatives(r) {
    const slots = [];
    for (let day = 0; day < 7 && slots.length < 6; day++)
      for (let hour = 9; hour < 19 && slots.length < 6; hour++) {
        const date = dayOf(r.starts + day * 86400000),
          starts = Date.parse(`${date}T${String(hour).padStart(2, '0')}:00:00+05:30`);
        if (starts === r.starts || starts < this.now()) continue;
        const found = this.candidates({ ...r, starts });
        if (found.length)
          slots.push({
            date,
            time: `${String(hour).padStart(2, '0')}:00`,
            from: Math.min(...found.map((c) => c.quote.total)),
          });
      }
    return slots;
  }
  earliest(user, data) {
    this.zone(data.zoneId);
    for (let d = 0; d < 14; d++) {
      const date = dayOf(Date.parse(data.date + 'T12:00:00+05:30') + d * 86400000);
      const result = this.slots(user, { ...data, date });
      if (result.slots.length) return { ...result, date };
    }
    return { slots: [], date: data.date };
  }
  slots(user, data) {
    this.require(user, 'customer');
    this.zone(data.zoneId);
    const slots = [];
    for (let m = 0; m < 1440; m += 30) {
      const time =
        String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
      try {
        const r = this.validateRequest(user, { ...data, time }, true),
          c = this.candidates(r);
        if (c.length)
          slots.push({ time, count: c.length, from: Math.min(...c.map((a) => a.quote.total)) });
      } catch (e) {
        if (!e.status) throw e;
      }
    }
    return { slots };
  }
  match(user, data) {
    const r = this.validateRequest(user, data),
      candidates = this.candidates(r);
    return {
      candidates,
      alternatives: candidates.length ? [] : this.alternatives(r),
      message: candidates.length
        ? 'Eligible artists found'
        : 'No eligible artist for these requirements. Try another time, service or budget. Advance-payment services need a configured payment provider.',
    };
  }
  createBooking(user, data) {
    const key = text(data.idempotency, 8, 100);
    return this.transaction(() => {
      const prior = this.get(
        'SELECT * FROM bookings WHERE customer_id=? AND idempotency=?',
        user.id,
        key,
      );
      if (prior) return this.bookingView(user, prior);
      const r = this.validateRequest(user, data);
      fail(
        !this.get(
          "SELECT id FROM bookings WHERE customer_id=? AND starts=? AND status NOT IN ('Cancelled','Expired','No Artist Available','Completed','Refund Pending','Refunded')",
          user.id,
          r.starts,
        ),
        'You already have a booking at this time. Open your dashboard.',
        409,
      );
      const candidates = this.candidates(r);
      fail(
        candidates.length,
        'No artist is available. Refresh availability or choose another slot.',
        409,
      );
      const ceiling = Math.max(...candidates.map((c) => c.quote.total));
      fail(
        data.acceptedTotal === ceiling,
        'Prices changed. Review the current maximum payable amount.',
        409,
      );
      r.priceCeiling = ceiling;
      r.policy = {
        cancellationHours: Math.max(...candidates.map((c) => c.quote.cancellationHours)),
        cancellationFee: Math.max(...candidates.map((c) => c.quote.cancellationFee)),
      };
      const id = 'WC-' + randomUUID().slice(0, 18).toUpperCase();
      this.run(
        'INSERT INTO bookings(id,customer_id,parlour_id,zone_id,status,starts,ends,total,request,idempotency) VALUES(?,?,?,?,?,?,?,?,?,?)',
        id,
        user.id,
        r.parlourId,
        r.address.zone_id,
        'Pending',
        r.starts,
        r.starts + Math.max(...candidates.map((c) => c.quote.duration)) * 60000,
        ceiling,
        JSON.stringify(r),
        key,
      );
      this.notify(user.id, id, 'Booking request created. Waiting for an eligible artist.');
      this.audit(user, 'booking.create', id);
      this.event(id, user, 'Pending');
      this.run('DELETE FROM drafts WHERE customer_id=?', user.id);
      this.dispatch(id);
      return this.bookingView(user, this.get('SELECT * FROM bookings WHERE id=?', id));
    });
  }
  dispatch(id) {
    const b = this.get('SELECT * FROM bookings WHERE id=?', id);
    if (!b || b.artist_id || terminal.includes(b.status)) return;
    const r = json(b.request),
      s = this.settings();
    if (b.starts <= this.now()) {
      this.run("UPDATE bookings SET status='Expired' WHERE id=?", id);
      this.run("UPDATE offers SET status='Expired' WHERE booking_id=? AND status='Offered'", id);
      this.notify(b.customer_id, id, 'Booking request expired. Please choose another appointment.');
      this.event(id, null, 'Expired');
      return;
    }
    this.run(
      "UPDATE offers SET status='Expired' WHERE booking_id=? AND status='Offered' AND expires<=?",
      id,
      this.now(),
    );
    if (this.get("SELECT id FROM offers WHERE booking_id=? AND status='Offered'", id)) return;
    if (s.dispatch === 'admin') {
      this.run("UPDATE bookings SET status='Pending' WHERE id=?", id);
      return;
    }
    this.run("UPDATE bookings SET status='Searching for Artist' WHERE id=?", id);
    this.event(id, null, 'Searching for Artist');
    const tried = new Set(
      this.all('SELECT artist_id FROM offers WHERE booking_id=?', id).map((o) => o.artist_id),
    );
    const candidates = this.candidates(r, id).filter(
      (c) => !tried.has(c.artistId) && c.quote.total <= r.priceCeiling,
    );
    if (!candidates.length) {
      this.run("UPDATE bookings SET status='No Artist Available' WHERE id=?", id);
      this.event(id, null, 'No Artist Available');
      this.notify(
        b.customer_id,
        id,
        'No artist accepted. Choose an alternative time or contact support.',
      );
      return;
    }
    for (const c of candidates.slice(0, s.dispatch === 'group' ? s.groupSize : 1)) {
      this.run(
        'INSERT INTO offers VALUES(?,?,?,?,?,?)',
        randomUUID(),
        id,
        c.artistId,
        'Offered',
        Math.min(this.now() + s.responseSeconds * 1000, b.starts),
        JSON.stringify(c.quote),
      );
      this.notify(c.artistId, id, 'New eligible booking offer. Open your dashboard to respond.');
    }
    this.run("UPDATE bookings SET status='Offered to Artist' WHERE id=?", id);
    this.event(id, null, 'Offered to Artist');
  }
  tick() {
    this.transaction(() => {
      pruneTracking(this);
      for (const b of this.all(
        "SELECT id FROM bookings WHERE artist_id IS NULL AND status IN ('Pending','Searching for Artist','Offered to Artist')",
      ))
        this.dispatch(b.id);
      this.run(
        "UPDATE offers SET status='Expired' WHERE status='Offered' AND expires<=?",
        this.now(),
      );
    });
  }
  accept(user, offerId) {
    this.require(user, 'artist', 'owner', 'admin');
    return this.transaction(() => {
      const offer = this.get('SELECT * FROM offers WHERE id=?', offerId);
      fail(offer, 'Offer not found', 404);
      if (user.role === 'owner') {
        this.ownsParlour(user, this.artist(offer.artist_id)?.parlour_id);
      } else fail(user.role === 'admin' || offer.artist_id === user.id, 'Offer not found', 404);
      const b = this.get('SELECT * FROM bookings WHERE id=?', offer.booking_id);
      fail(
        offer.status === 'Offered' &&
          offer.expires > this.now() &&
          !b.artist_id &&
          !terminal.includes(b.status),
        'Offer expired or already assigned',
        409,
      );
      const c = this.eligible(this.artist(offer.artist_id), json(b.request), b.id);
      fail(
        c &&
          c.quote.total === json(offer.quote).total &&
          c.quote.duration === json(offer.quote).duration &&
          c.quote.total <= json(b.request).priceCeiling,
        'Availability or price changed; request a new offer',
        409,
      );
      this.run(
        "UPDATE bookings SET artist_id=?,status='Accepted',ends=?,total=?,quote=? WHERE id=? AND artist_id IS NULL",
        offer.artist_id,
        c.ends,
        c.quote.total,
        JSON.stringify(c.quote),
        b.id,
      );
      this.run(
        "UPDATE offers SET status=CASE WHEN id=? THEN 'Accepted' ELSE 'Closed' END WHERE booking_id=? AND status='Offered'",
        offerId,
        b.id,
      );
      this.run(
        'INSERT INTO payments VALUES(?,?,?,?,?,NULL)',
        randomUUID(),
        b.id,
        'cash',
        'Unpaid',
        c.quote.total,
      );
      this.notify(
        b.customer_id,
        b.id,
        'Artist accepted your booking. Confirmation is the next step.',
      );
      this.audit(user, 'booking.accept', b.id);
      this.event(b.id, user, 'Accepted');
      return this.bookingView(user, this.get('SELECT * FROM bookings WHERE id=?', b.id));
    });
  }
  decline(user, id) {
    this.require(user, 'artist', 'owner', 'admin');
    return this.transaction(() => {
      const o = this.get('SELECT * FROM offers WHERE id=?', id);
      fail(o, 'Offer not found', 404);
      if (user.role === 'owner') this.ownsParlour(user, this.artist(o.artist_id)?.parlour_id);
      else fail(user.role === 'admin' || o.artist_id === user.id, 'Offer not found', 404);
      fail(o.status === 'Offered', 'Offer is no longer open', 409);
      this.run("UPDATE offers SET status='Declined' WHERE id=?", id);
      this.audit(user, 'offer.decline', id);
      this.dispatch(o.booking_id);
      return { ok: true };
    });
  }
  accessBooking(user, b) {
    this.require(user);
    fail(
      b &&
        (user.role === 'admin' ||
          b.customer_id === user.id ||
          b.artist_id === user.id ||
          (user.role === 'owner' &&
            b.parlour_id &&
            this.get('SELECT id FROM parlours WHERE id=? AND owner_id=?', b.parlour_id, user.id))),
      'Booking not found',
      404,
    );
  }
  bookingView(user, b) {
    this.accessBooking(user, b);
    const r = json(b.request),
      full = user.role === 'admin' || b.customer_id === user.id || b.artist_id === user.id;
    const q = json(b.quote);
    const result = {
      serviceMode: r.serviceMode || 'home',
      providerCancelled: !!r.providerCancelled,
      id: b.id,
      status: b.status,
      starts: b.starts,
      ends: b.ends,
      total: b.total,
      zoneId: b.zone_id,
      parlourId: b.parlour_id,
      artistId: b.artist_id,
      artistName: b.artist_id ? this.user(b.artist_id)?.name : null,
      quote: q,
      services: r.services,
      people: r.people,
      occasion: r.occasion,
      createdAt: b.created_at,
      events: this.all(
        'SELECT status,created_at FROM booking_events WHERE booking_id=? ORDER BY rowid',
        b.id,
      ),
      refund:
        this.get(
          'SELECT r.status,r.amount,r.reference FROM refunds r JOIN payments p ON p.id=r.payment_id WHERE p.booking_id=?',
          b.id,
        ) || null,
      payment:
        this.get('SELECT method,status,amount FROM payments WHERE booking_id=?', b.id) || null,
    };
    if (full) {
      if (b.artist_id) {
        const provider = this.artist(b.artist_id);
        result.provider = provider
          ? {
              id: provider.id,
              name: provider.name,
              phone: this.user(provider.id)?.phone,
              verification: provider.verification,
              photo: provider.config.photo || null,
            }
          : null;
      }
      result.address = r.address;
      result.notes = r.notes;
      result.style = r.style;
      result.sensitivities = r.sensitivities;
      result.customer = this.get('SELECT name,phone FROM users WHERE id=?', b.customer_id);
      result.requirements = {
        serviceMode: r.serviceMode || 'home',
        occasion: r.occasion,
        style: r.style,
        gender: r.gender,
        budget: r.budget,
        maxDuration: r.maxDuration,
        coupon: r.coupon,
        notes: r.notes,
        sensitivities: r.sensitivities,
        artistId: r.artistId,
      };
    }
    if (b.status === 'No Artist Available' && b.customer_id === user.id)
      result.alternatives = this.alternatives(r);
    return result;
  }
  transition(user, id, status) {
    return this.transaction(() => {
      const b = this.get('SELECT * FROM bookings WHERE id=?', id);
      this.accessBooking(user, b);
      const next = {
        Accepted: ['Confirmed', 'Cancelled'],
        Confirmed: ['Artist En Route', 'Cancelled'],
        'Artist En Route': ['Arrived', 'Cancelled'],
        Arrived: ['Service Started', 'Cancelled'],
        'Service Started': ['Completed'],
        Draft: ['Pending', 'Cancelled'],
        Pending: ['Cancelled'],
        'Searching for Artist': ['Cancelled'],
        'Offered to Artist': ['Cancelled'],
        'No Artist Available': ['Cancelled'],
      };
      fail(next[b.status]?.includes(status), 'Invalid booking status transition', 409);
      if (user.role === 'customer') fail(status === 'Cancelled', 'Customers can only cancel', 403);
      const policy =
        json(b.quote).cancellationHours != null
          ? json(b.quote)
          : json(b.request).policy || this.settings();
      if (status === 'Cancelled' && user.role === 'customer')
        fail(
          b.starts - this.now() >= policy.cancellationHours * 3600000,
          'Cancellation window has closed. Contact support.',
          409,
        );
      if (['Artist En Route', 'Arrived', 'Service Started', 'Completed'].includes(status))
        fail(
          user.role === 'admin' || user.id === b.artist_id || user.role === 'owner',
          'Assigned provider required',
          403,
        );
      if (status === 'Service Started')
        fail(this.now() >= b.starts - 15 * 60000, 'Service cannot start this early', 409);
      if (status === 'Completed') fail(this.now() >= b.starts, 'Appointment has not started', 409);
      this.run('UPDATE bookings SET status=? WHERE id=?', status, id);
      if (!['Confirmed', 'Artist En Route'].includes(status))
        this.run('DELETE FROM booking_tracking WHERE booking_id=?', id);
      if (status === 'Cancelled') {
        if (user.id !== b.customer_id) {
          const request = json(b.request);
          request.providerCancelled = true;
          this.run('UPDATE bookings SET request=? WHERE id=?', JSON.stringify(request), id);
        }
        this.run("UPDATE offers SET status='Closed' WHERE booking_id=? AND status='Offered'", id);
        const fee =
          user.role === 'customer' && b.artist_id
            ? Math.min(policy.cancellationFee || 0, b.total)
            : 0;
        if (
          !this.get(
            "SELECT id FROM payments WHERE booking_id=? AND status IN ('Paid','Partially refunded','Refunded','Cash received')",
            id,
          )
        )
          this.run(
            'INSERT INTO payments VALUES(?,?,?,?,?,NULL) ON CONFLICT(booking_id) DO UPDATE SET status=excluded.status,amount=excluded.amount',
            randomUUID(),
            id,
            'cash',
            fee ? 'Cancellation fee due' : 'Cancelled ? no payment due',
            fee,
          );
      }
      this.notify(b.customer_id, id, `Booking ${status.toLowerCase()}.`);
      if (b.artist_id) this.notify(b.artist_id, id, `Booking ${status.toLowerCase()}.`);
      this.audit(user, 'booking.' + status, id);
      this.event(id, user, status);
      return this.bookingView(user, this.get('SELECT * FROM bookings WHERE id=?', id));
    });
  }
  reschedule(user, id, data) {
    return this.transaction(() => {
      const b = this.get('SELECT * FROM bookings WHERE id=?', id);
      this.accessBooking(user, b);
      fail(
        user.id === b.customer_id &&
          ['Pending', 'Offered to Artist', 'Accepted', 'Confirmed', 'No Artist Available'].includes(
            b.status,
          ),
        'Cannot reschedule this booking',
        409,
      );
      fail(
        b.starts - this.now() >=
          (json(b.request).policy?.cancellationHours ?? this.settings().cancellationHours) *
            3600000,
        'Rescheduling window has closed',
      );
      const old = json(b.request),
        r = this.validateRequest(user, {
          ...old,
          budget: old.budget ? old.budget / 100 : null,
          ...data,
          addressId: old.address.id,
          services: old.services,
          parlourId: old.parlourId,
          artistId: old.artistId,
        });
      const candidates = this.candidates(r, id);
      fail(candidates.length, 'No eligible artist at the new time', 409);
      r.policy = old.policy;
      r.priceCeiling = Math.max(...candidates.map((c) => c.quote.total));
      fail(data.acceptedTotal === r.priceCeiling, 'Review the new price before rescheduling', 409);
      this.run('DELETE FROM offers WHERE booking_id=?', id);
      this.run("DELETE FROM payments WHERE booking_id=? AND status='Unpaid'", id);
      this.run(
        "UPDATE bookings SET artist_id=NULL,status='Pending',starts=?,ends=?,request=?,quote='{}',total=? WHERE id=?",
        r.starts,
        r.starts + Math.max(...candidates.map((c) => c.quote.duration)) * 60000,
        JSON.stringify(r),
        r.priceCeiling,
        id,
      );
      this.dispatch(id);
      this.notify(user.id, id, 'Booking rescheduled; awaiting artist acceptance.');
      if (b.artist_id) this.notify(b.artist_id, id, 'Customer rescheduled the appointment.');
      this.audit(user, 'booking.reschedule', id);
      this.event(id, user, 'Pending');
      return this.bookingView(user, this.get('SELECT * FROM bookings WHERE id=?', id));
    });
  }
  reassign(user, id) {
    return this.transaction(() => {
      const b = this.get('SELECT * FROM bookings WHERE id=?', id);
      this.accessBooking(user, b);
      fail(user.id === b.customer_id, 'Only the customer can request another artist', 403);
      const r = json(b.request);
      fail(
        b.status === 'Cancelled' && r.providerCancelled,
        'This booking is not eligible for reassignment',
        409,
      );
      fail(
        !this.get(
          "SELECT id FROM payments WHERE booking_id=? AND status IN ('Paid','Partially refunded','Refunded','Cash received')",
          id,
        ),
        'Resolve recorded payments before reassignment',
        409,
      );
      r.artistId = null;
      r.providerCancelled = false;
      const candidates = this.candidates(r, id).filter(
        (c) => c.artistId !== b.artist_id && c.quote.total <= r.priceCeiling,
      );
      fail(
        candidates.length,
        'No replacement artist within the reviewed price. Create a new booking to review other options.',
        409,
      );
      this.run("UPDATE offers SET status='Declined' WHERE booking_id=?", id);
      this.run("DELETE FROM payments WHERE booking_id=? AND status<>'Cash received'", id);
      this.run(
        "UPDATE bookings SET artist_id=NULL,status='Pending',request=?,quote='{}' WHERE id=?",
        JSON.stringify(r),
        id,
      );
      this.event(id, user, 'Searching for Artist');
      this.audit(user, 'booking.reassign', id);
      this.dispatch(id);
      this.notify(
        user.id,
        id,
        'Replacement requested within your previously reviewed maximum price.',
      );
      return this.bookingView(user, this.get('SELECT * FROM bookings WHERE id=?', id));
    });
  }
  review(user, data) {
    this.require(user, 'customer');
    const b = this.get(
      'SELECT * FROM bookings WHERE id=? AND customer_id=? AND status=?',
      data.bookingId,
      user.id,
      'Completed',
    );
    fail(b, 'Only your completed bookings can be reviewed');
    fail(
      !this.get('SELECT id FROM reviews WHERE booking_id=?', b.id),
      'Booking already reviewed',
      409,
    );
    this.run(
      'INSERT INTO reviews(id,booking_id,customer_id,artist_id,parlour_id,rating,body) VALUES(?,?,?,?,?,?,?)',
      randomUUID(),
      b.id,
      user.id,
      b.artist_id,
      b.parlour_id,
      integer(data.rating, 1, 5),
      text(data.body, 0, 1500),
    );
    return { ok: true };
  }
  directory(query = {}) {
    let artists = this.all(
      "SELECT a.id FROM artists a JOIN users u ON u.id=a.id WHERE a.verification='Verified' AND u.active=1",
    ).map((a) => this.artist(a.id));
    artists = artists.filter(
      (a) =>
        ((a.parlour_id && a.config.parlourVisit) ||
          a.zones.some((id) => {
            try {
              this.zone(id);
              return true;
            } catch {
              return false;
            }
          })) &&
        (!a.parlour_id ||
          this.get(
            "SELECT p.id FROM parlours p JOIN users u ON u.id=p.owner_id WHERE p.id=? AND p.verification='Verified' AND u.active=1",
            a.parlour_id,
          )),
    );
    if (query.zone) artists = artists.filter((a) => a.zones.includes(query.zone));
    if (query.service)
      artists = artists.filter((a) =>
        a.services.some(
          (s) =>
            s.service_id === query.service && s.enabled && (!s.approval_required || s.approved),
        ),
      );
    if (query.q)
      artists = artists.filter((a) => a.name.toLowerCase().includes(query.q.toLowerCase()));
    artists = artists.filter(
      (a) =>
        a.experience >= Number(query.experience || 0) &&
        (a.rating || 0) >= Number(query.rating || 0),
    );
    artists = artists.map((a) => ({
      ...a,
      services: a.services.filter((s) => s.enabled && (!s.approval_required || s.approved)),
      accepting: !!a.accepting,
    }));
    if (query.date || query.time) {
      fail(
        query.zone &&
          query.service &&
          /^\d{4}-\d{2}-\d{2}$/.test(query.date || '') &&
          /^\d{2}:\d{2}$/.test(query.time || ''),
        'Select locality, exact service, date and time for availability filtering',
      );
      minute(query.time);
      const starts = Date.parse(query.date + 'T' + query.time + ':00+05:30');
      fail(Number.isFinite(starts) && dayOf(starts) === query.date, 'Invalid search date');
      const r = {
        address: { zone_id: query.zone, lat: null, lng: null },
        services: [query.service],
        starts,
        people: 1,
        coupon: '',
      };
      artists = artists.filter((a) => this.eligible(a, r));
    }
    if (query.maxPrice)
      artists = artists.filter((a) =>
        a.services.some(
          (s) =>
            (!query.service || s.service_id === query.service) &&
            s.price <= Number(query.maxPrice) * 100,
        ),
      );
    if (query.sort === 'rating') artists.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (query.sort === 'price')
      artists.sort(
        (a, b) =>
          Math.min(
            ...a.services
              .filter((s) => !query.service || s.service_id === query.service)
              .map((s) => s.price),
          ) -
          Math.min(
            ...b.services
              .filter((s) => !query.service || s.service_id === query.service)
              .map((s) => s.price),
          ),
      );
    let parlours = this.all(
      "SELECT p.* FROM parlours p JOIN users u ON u.id=p.owner_id WHERE p.verification='Verified' AND u.active=1",
    ).map((p) => ({
      ...p,
      config: json(p.config),
      ...this.rating('parlour_id', p.id),
      services: this.all(
        'SELECT ps.*,s.name FROM parlour_services ps JOIN services s ON s.id=ps.service_id WHERE parlour_id=? AND s.active=1',
        p.id,
      ),
    }));
    if (query.zone)
      parlours = parlours.filter(
        (p) => p.zone_id === query.zone || p.config.zones?.includes(query.zone),
      );
    if (query.q)
      parlours = parlours.filter((p) => p.name.toLowerCase().includes(query.q.toLowerCase()));
    if (query.service)
      parlours = parlours.filter((p) => p.services.some((s) => s.service_id === query.service));
    if (query.maxPrice)
      parlours = parlours.filter((p) =>
        p.services.some(
          (s) =>
            (!query.service || s.service_id === query.service) &&
            s.price <= Number(query.maxPrice) * 100,
        ),
      );
    if (query.rating) parlours = parlours.filter((p) => (p.rating || 0) >= Number(query.rating));
    if (query.date && query.time)
      parlours = parlours.filter((p) =>
        artists.some(
          (a) =>
            a.parlour_id === p.id &&
            this.eligible(a, {
              address: { zone_id: query.zone, lat: null, lng: null },
              services: [query.service],
              starts: Date.parse(query.date + 'T' + query.time + ':00+05:30'),
              people: 1,
              coupon: '',
              parlourId: p.id,
            }),
        ),
      );
    if (query.sort === 'rating') parlours.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (query.sort === 'price')
      parlours.sort(
        (a, b) =>
          Math.min(
            ...a.services
              .filter((s) => !query.service || s.service_id === query.service)
              .map((s) => s.price),
          ) -
          Math.min(
            ...b.services
              .filter((s) => !query.service || s.service_id === query.service)
              .map((s) => s.price),
          ),
      );
    const page = Math.max(1, Number(query.page) || 1),
      offset = (page - 1) * 12;
    return {
      artists: artists.slice(offset, offset + 12).map((a) => {
        const { lat, lng, ...config } = a.config;
        return { ...a, config };
      }),
      parlours: parlours.slice(offset, offset + 12),
      artistCount: artists.length,
      parlourCount: parlours.length,
      page,
    };
  }
  parlour(id) {
    const p =
      this.directory().parlours.find((p) => p.id === id) ||
      this.get("SELECT * FROM parlours WHERE id=? AND verification='Verified'", id);
    fail(p && this.user(p.owner_id)?.active, 'Parlour not found', 404);
    return {
      ...p,
      config: typeof p.config === 'string' ? json(p.config) : p.config,
      services: this.all(
        'SELECT ps.*,s.name FROM parlour_services ps JOIN services s ON s.id=ps.service_id WHERE parlour_id=? AND s.active=1',
        id,
      ),
      artists: this.all(
        "SELECT a.id FROM artists a JOIN users u ON u.id=a.id WHERE a.parlour_id=? AND a.verification='Verified' AND u.active=1",
        id,
      )
        .map((row) => this.artist(row.id))
        .map((a) => ({
          ...a,
          config: publicConfig(a.config),
          services: a.services.filter((s) => s.enabled && (!s.approval_required || s.approved)),
        })),
      reviews: this.all(
        'SELECT rating,body,created_at FROM reviews WHERE parlour_id=? AND visible=1 ORDER BY created_at DESC LIMIT 50',
        id,
      ),
      ...this.rating('parlour_id', id),
    };
  }
  dashboard(user, query = {}) {
    this.require(user);
    this.tick();
    const page = Math.max(1, Number(query.page) || 1);
    let rows = this.all('SELECT * FROM bookings ORDER BY starts DESC').filter(
      (b) =>
        user.role === 'admin' ||
        b.customer_id === user.id ||
        b.artist_id === user.id ||
        (user.role === 'owner' &&
          this.get('SELECT id FROM parlours WHERE id=? AND owner_id=?', b.parlour_id, user.id)),
    );
    if (query.status) rows = rows.filter((b) => b.status === query.status);
    if (query.q) rows = rows.filter((b) => b.id.toLowerCase().includes(query.q.toLowerCase()));
    const offers = this.all(
      "SELECT o.*,b.zone_id,b.starts,b.ends,b.request FROM offers o JOIN bookings b ON b.id=o.booking_id WHERE o.status='Offered' AND o.expires>?",
      this.now(),
    )
      .filter(
        (o) =>
          o.artist_id === user.id ||
          (user.role === 'owner' &&
            this.get(
              'SELECT p.id FROM parlours p JOIN artists a ON a.parlour_id=p.id WHERE p.owner_id=? AND a.id=?',
              user.id,
              o.artist_id,
            )),
      )
      .map((o) => ({
        id: o.id,
        bookingId: o.booking_id,
        artistId: o.artist_id,
        zoneId: o.zone_id,
        starts: o.starts,
        expires: o.expires,
        quote: json(o.quote),
        services: json(o.request).services,
        people: json(o.request).people,
      }));
    const completed = rows.filter((b) => b.status === 'Completed');
    const received = completed.filter((b) =>
      this.get(
        "SELECT id FROM payments WHERE booking_id=? AND status IN ('Cash received','Paid')",
        b.id,
      ),
    );
    return {
      user,
      draft: (() => {
        const d = this.get('SELECT * FROM drafts WHERE customer_id=?', user.id);
        return d ? { id: d.id, status: 'Draft', ...json(d.data) } : null;
      })(),
      bookings: rows.slice((page - 1) * 20, page * 20).map((b) => this.bookingView(user, b)),
      count: rows.length,
      page,
      offers,
      addresses: this.all('SELECT * FROM addresses WHERE user_id=?', user.id),
      artist: user.role === 'artist' ? this.artist(user.id) : null,
      parlours: this.all('SELECT * FROM parlours WHERE owner_id=?', user.id).map((p) => ({
        ...p,
        config: json(p.config),
        staff: this.all('SELECT a.id FROM artists a WHERE parlour_id=?', p.id).map((a) =>
          this.artist(a.id),
        ),
      })),
      notifications: this.all(
        'SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50',
        user.id,
      ),
      tickets: this.all(
        'SELECT * FROM tickets WHERE user_id=? ORDER BY created_at DESC LIMIT 50',
        user.id,
      ),
      summary: {
        cashReceived: rows.reduce(
          (sum, b) =>
            sum +
            (this.get(
              "SELECT amount FROM payments WHERE booking_id=? AND status='Cash received'",
              b.id,
            )?.amount || 0),
          0,
        ),
        completed: completed.length,
        value: received.reduce((sum, b) => sum + b.total, 0),
        commission: received.reduce((sum, b) => sum + (json(b.quote).commission || 0), 0),
      },
      reviews:
        user.role === 'artist'
          ? this.all(
              'SELECT rating,body,created_at FROM reviews WHERE artist_id=? AND visible=1',
              user.id,
            )
          : [],
    };
  }
  admin(user, action, data) {
    this.require(user, 'admin');
    return this.transaction(() => {
      let result = { ok: true };
      switch (action) {
        case 'settings': {
          const s = { ...this.settings(), ...data };
          fail(['sequential', 'group', 'admin'].includes(s.dispatch), 'Invalid dispatch mode');
          for (const [key, min, max] of [
            ['groupSize', 1, 10],
            ['responseSeconds', 15, 900],
            ['maxAdvanceDays', 1, 730],
            ['minNotice', 0, 43200],
            ['travelBuffer', 0, 240],
            ['travelSpeed', 1, 100],
            ['travelFee', 0, 1000000],
            ['peakFee', 0, 1000000],
            ['peakStart', 0, 23],
            ['peakEnd', 1, 24],
            ['taxPercent', 0, 100],
            ['commissionPercent', 0, 100],
            ['cancellationHours', 0, 720],
            ['cancellationFee', 0, 1000000],
          ])
            s[key] = num(s[key], min, max);
          fail(s.peakEnd > s.peakStart, 'Invalid peak hours');
          s.cashEnabled = !!s.cashEnabled;
          s.weights = { ...defaults.weights, ...s.weights };
          for (const k of Object.keys(defaults.weights)) s.weights[k] = num(s.weights[k], 0, 100);
          this.run('UPDATE settings SET value=? WHERE id=?', JSON.stringify(s), 'platform');
          break;
        }
        case 'verify': {
          fail(
            ['Pending', 'Verified', 'Rejected', 'Suspended'].includes(data.status),
            'Invalid verification',
          );
          fail(['artist', 'parlour'].includes(data.kind), 'Invalid profile kind');
          const table = data.kind === 'artist' ? 'artists' : 'parlours';
          fail(this.get(`SELECT id FROM ${table} WHERE id=?`, data.id), 'Profile not found', 404);
          this.run(`UPDATE ${table} SET verification=? WHERE id=?`, data.status, data.id);
          this.run(
            'INSERT INTO provider_decisions(id,actor_id,kind,provider_id,status,note) VALUES(?,?,?,?,?,?)',
            randomUUID(),
            user.id,
            data.kind,
            data.id,
            data.status,
            text(data.note || '', 0, 1500),
          );
          if (data.status !== 'Verified' && data.kind === 'artist')
            this.run('UPDATE artists SET accepting=0 WHERE id=?', data.id);
          break;
        }
        case 'skill':
          this.run(
            'UPDATE offerings SET approved=? WHERE artist_id=? AND service_id=?',
            data.approved ? 1 : 0,
            data.artistId,
            data.serviceId,
          );
          break;
        case 'user':
          fail(data.id !== user.id, 'Cannot suspend your own admin account');
          this.run('UPDATE users SET active=? WHERE id=?', data.active ? 1 : 0, data.id);
          this.run('DELETE FROM sessions WHERE user_id=?', data.id);
          break;
        case 'city':
          this.run(
            'INSERT INTO cities VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,active=excluded.active',
            text(data.id, 2, 80),
            text(data.name, 2, 80),
            data.active ? 1 : 0,
          );
          break;
        case 'zone':
          fail(this.get('SELECT id FROM cities WHERE id=?', data.cityId), 'Unknown city');
          this.run(
            'INSERT INTO zones VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET city_id=excluded.city_id,name=excluded.name,keywords=excluded.keywords,active=excluded.active',
            text(data.id, 2, 80),
            data.cityId,
            text(data.name, 2, 80),
            text(data.keywords || '', 0, 1000),
            data.active ? 1 : 0,
          );
          break;
        case 'service':
          this.run(
            'INSERT INTO services VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,approval_required=excluded.approval_required,active=excluded.active,advance_days=excluded.advance_days,minimum_notice=excluded.minimum_notice,advance_percent=excluded.advance_percent',
            text(data.id, 2, 100),
            text(data.name, 2, 120),
            text(data.category, 2, 120),
            data.approvalRequired ? 1 : 0,
            data.active ? 1 : 0,
            integer(data.advanceDays || 180, 1, 730),
            integer(data.minimumNotice ?? 120, 0, 43200),
            integer(data.advancePercent || 0, 0, 100),
          );
          break;
        case 'service-details': {
          fail(this.get('SELECT id FROM services WHERE id=?', data.serviceId), 'Unknown service');
          this.run(
            'INSERT INTO service_details VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(service_id) DO UPDATE SET description=excluded.description,preparation=excluded.preparation,duration=excluded.duration,home_service=excluded.home_service,parlour_visit=excluded.parlour_visit,cancellation_hours=excluded.cancellation_hours,cancellation_fee=excluded.cancellation_fee',
            data.serviceId,
            text(data.description || '', 0, 1500),
            text(data.preparation || '', 0, 1500),
            integer(data.duration || 60, 15, 720),
            data.homeService ? 1 : 0,
            data.parlourVisit ? 1 : 0,
            data.cancellationHours === '' ? null : integer(data.cancellationHours ?? 24, 0, 720),
            data.cancellationFee === '' ? null : integer(data.cancellationFee ?? 0, 0, 1000000),
          );
          break;
        }
        case 'coupon':
          this.run(
            'INSERT INTO coupons VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET percent=excluded.percent,expires=excluded.expires,active=excluded.active',
            text(data.code, 2, 30).toUpperCase(),
            integer(data.percent, 0, 100),
            num(data.expires, this.now(), this.now() + 730 * 86400000),
            data.active ? 1 : 0,
          );
          break;
        case 'review':
          this.run('UPDATE reviews SET visible=? WHERE id=?', data.visible ? 1 : 0, data.id);
          break;
        case 'ticket':
          this.run(
            'UPDATE tickets SET status=?,reply=? WHERE id=?',
            data.status === 'Closed' ? 'Closed' : 'Open',
            text(data.reply || '', 0, 1500),
            data.id,
          );
          break;
        case 'assign': {
          const b = this.get('SELECT * FROM bookings WHERE id=?', data.bookingId);
          fail(
            b &&
              !b.artist_id &&
              ['Pending', 'Offered to Artist', 'No Artist Available'].includes(b.status),
            'Booking cannot be assigned',
          );
          const r = json(b.request),
            c = this.eligible(this.artist(data.artistId), r, b.id);
          fail(
            c && c.quote.total <= r.priceCeiling,
            'Artist not eligible or exceeds accepted price',
          );
          this.run("UPDATE bookings SET status='Offered to Artist' WHERE id=?", b.id);
          this.run(
            "UPDATE offers SET status='Closed' WHERE booking_id=? AND status='Offered'",
            b.id,
          );
          const offerId =
            this.get(
              'SELECT id FROM offers WHERE booking_id=? AND artist_id=?',
              b.id,
              data.artistId,
            )?.id || randomUUID();
          this.run(
            "INSERT INTO offers VALUES(?,?,?,'Offered',?,?) ON CONFLICT(booking_id,artist_id) DO UPDATE SET status='Offered',expires=excluded.expires,quote=excluded.quote",
            offerId,
            b.id,
            data.artistId,
            this.now() + this.settings().responseSeconds * 1000,
            JSON.stringify(c.quote),
          );
          this.notify(data.artistId, b.id, 'Administrator offered you an eligible appointment.');
          result = { offerId };
          break;
        }
        case 'refund': {
          const p = this.get('SELECT * FROM payments WHERE booking_id=?', data.bookingId),
            b = this.get('SELECT * FROM bookings WHERE id=?', data.bookingId);
          fail(
            p &&
              p.status === 'Cash received' &&
              ['Completed', 'Cancelled', 'Refund Pending'].includes(b?.status),
            'Only recorded cash receipts can use manual cash refunds',
          );
          const amount = integer(data.amount, 1, p.amount);
          const previous = this.get('SELECT * FROM refunds WHERE payment_id=?', p.id);
          fail(previous?.status !== 'Refunded', 'Refund already recorded', 409);
          const status = data.status === 'Refunded' ? 'Refunded' : 'Refund Pending';
          const reference = status === 'Refunded' ? text(data.reference, 5, 200) : null;
          this.run(
            'INSERT INTO refunds VALUES(?,?,?,?,?) ON CONFLICT(payment_id) DO UPDATE SET status=excluded.status,amount=excluded.amount,reference=excluded.reference',
            previous?.id || randomUUID(),
            p.id,
            status,
            amount,
            reference,
          );
          this.run('UPDATE bookings SET status=? WHERE id=?', status, b.id);
          this.notify(
            b.customer_id,
            b.id,
            status === 'Refunded'
              ? 'Administrator recorded a manual cash refund. Contact support if not received.'
              : 'Cash refund pending administrator resolution.',
          );
          this.event(b.id, user, status);
          break;
        }
        default:
          throw new Problem(404, 'Unknown administrative action');
      }
      this.audit(
        user,
        'admin.' + action,
        String(data.id || data.bookingId || data.artistId || data.code || 'platform'),
      );
      return result;
    });
  }
  adminData(user, q = {}) {
    this.require(user, 'admin');
    const allowed = {
      evidence: 'SELECT * FROM provider_evidence',
      decisions: 'SELECT * FROM provider_decisions',
      paymentOrders: 'SELECT * FROM payment_orders',
      paymentEvents: 'SELECT * FROM payment_events',
      refundRequests: 'SELECT * FROM payment_refund_requests',
      users: 'SELECT id,name,email,role,active,created_at FROM users',
      artists: 'SELECT a.*,u.name FROM artists a JOIN users u ON u.id=a.id',
      parlours: 'SELECT * FROM parlours',
      services: 'SELECT * FROM services',
      zones: 'SELECT * FROM zones',
      cities: 'SELECT * FROM cities',
      coupons: 'SELECT * FROM coupons',
      reviews: 'SELECT * FROM reviews',
      tickets: 'SELECT * FROM tickets',
      audit: 'SELECT * FROM audit',
      refunds: 'SELECT * FROM refunds',
      payments: 'SELECT * FROM payments',
      offerings:
        'SELECT o.*,u.name,s.name service FROM offerings o JOIN users u ON u.id=o.artist_id JOIN services s ON s.id=o.service_id',
    };
    const type = q.type || 'artists';
    fail(allowed[type], 'Unknown resource');
    let rows = this.all(allowed[type]);
    if (q.q) rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.q.toLowerCase()));
    const page = Math.max(1, Number(q.page) || 1);
    return {
      rows: rows.slice((page - 1) * 20, page * 20),
      count: rows.length,
      page,
      settings: this.settings(),
    };
  }
  support(user, data) {
    this.require(user);
    if (data.bookingId)
      this.accessBooking(user, this.get('SELECT * FROM bookings WHERE id=?', data.bookingId));
    const id = randomUUID();
    this.run(
      'INSERT INTO tickets(id,user_id,booking_id,message) VALUES(?,?,?,?)',
      id,
      user.id,
      data.bookingId || null,
      text(data.message, 10, 2000),
    );
    return { id };
  }
  cashPaid(user, id) {
    return this.transaction(() => {
      const b = this.get('SELECT * FROM bookings WHERE id=?', id);
      this.accessBooking(user, b);
      fail(
        user.role === 'admin' || user.id === b.artist_id || user.role === 'owner',
        'Provider required',
        403,
      );
      fail(b.status === 'Completed', 'Complete the service before recording cash receipt');
      this.run(
        "UPDATE payments SET status='Cash received' WHERE booking_id=? AND method='cash'",
        id,
      );
      this.audit(user, 'payment.cash-received', id);
      this.notify(
        b.customer_id,
        id,
        'Provider recorded cash received. Contact support if incorrect.',
      );
      return { ok: true };
    });
  }
  event(bookingId, user, status) {
    this.run(
      'INSERT INTO booking_events(id,booking_id,actor_id,status) VALUES(?,?,?,?)',
      randomUUID(),
      bookingId,
      user?.id || null,
      status,
    );
  }
  staffSkill(user, data) {
    this.require(user, 'owner', 'admin');
    const artist = this.artist(data.artistId);
    fail(artist, 'Staff member not found', 404);
    this.ownsParlour(user, artist.parlour_id);
    fail(artist.verification === 'Verified', 'Platform identity verification is required first');
    this.run(
      'UPDATE offerings SET approved=? WHERE artist_id=? AND service_id=?',
      data.approved ? 1 : 0,
      artist.id,
      data.serviceId,
    );
    this.audit(user, 'staff.skill-verification', artist.id + ':' + data.serviceId);
    return { ok: true };
  }
  releaseStaff(user, data) {
    this.require(user, 'owner', 'admin');
    const artist = this.artist(data.artistId);
    fail(artist, 'Staff member not found', 404);
    this.ownsParlour(user, artist.parlour_id);
    fail(
      !this.get(
        "SELECT id FROM bookings WHERE artist_id=? AND status NOT IN ('Completed','Cancelled','Expired','Refunded','Refund Pending')",
        artist.id,
      ),
      'Resolve assigned appointments before changing staff membership',
    );
    this.run(
      "UPDATE artists SET parlour_id=NULL,verification='Pending',accepting=0 WHERE id=?",
      artist.id,
    );
    this.audit(user, 'staff.release', artist.id);
    return { ok: true };
  }
  saveDraft(user, data) {
    this.require(user, 'customer');
    const draft = {
      serviceMode: data.serviceMode === 'parlour' ? 'parlour' : 'home',
      mode: ['parlour', 'artist', 'scheduled', 'instant'].includes(data.mode)
        ? data.mode
        : 'artist',
      services: Array.isArray(data.services)
        ? data.services
            .filter((id) => this.get('SELECT id FROM services WHERE id=?', id))
            .slice(0, 15)
        : [],
      people: integer(data.people || 1, 1, 20),
      zoneId: typeof data.zoneId === 'string' ? data.zoneId : '',
      date: text(data.date || '', 0, 10),
      time: text(data.time || '', 0, 5),
      parlourId: typeof data.parlourId === 'string' ? data.parlourId : null,
      artistId: typeof data.artistId === 'string' ? data.artistId : null,
    };
    const id = this.get('SELECT id FROM drafts WHERE customer_id=?', user.id)?.id || randomUUID();
    this.run(
      'INSERT INTO drafts(id,customer_id,data) VALUES(?,?,?) ON CONFLICT(customer_id) DO UPDATE SET data=excluded.data,updated_at=CURRENT_TIMESTAMP',
      id,
      user.id,
      JSON.stringify(draft),
    );
    return { id, status: 'Draft' };
  }
  updateProfile(user, data) {
    this.require(user);
    const name = text(data.name, 2, 80),
      phone = text(data.phone, 10, 10);
    fail(/^[6-9]\d{9}$/.test(phone), 'Valid mobile number required');
    this.run('UPDATE users SET name=?,phone=? WHERE id=?', name, phone, user.id);
    this.audit(user, 'profile.update', user.id);
    return this.user(user.id);
  }
  close() {
    this.db.close();
  }
}

export function marketplaceApi(market) {
  const sendAccountEmail = accountMailer();
  const paymentService = new PaymentService(market);
  const limits = new Map();
  return async (req, res, url) => {
    if (!url.pathname.startsWith('/api/')) return false;
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
      return true;
    };
    try {
      if (url.pathname === '/api/payments/webhook' && req.method === 'POST') {
        paymentService.available();
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          fail(size <= 65536, 'Request too large', 413);
          chunks.push(chunk);
        }
        return send(200, await paymentService.webhook(Buffer.concat(chunks), req.headers));
      }
      const mutating = !['GET', 'HEAD'].includes(req.method);
      if (mutating) {
        fail(
          !req.headers.origin ||
            [`http://${req.headers.host}`, `https://${req.headers.host}`].includes(
              req.headers.origin,
            ),
          'Cross-origin request rejected',
          403,
        );
        fail(req.headers['sec-fetch-site'] !== 'cross-site', 'Cross-site request rejected', 403);
        fail(req.headers['content-type']?.startsWith('application/json'), 'JSON required', 415);
      }
      const token = (req.headers.cookie || '')
          .split(';')
          .map((s) => s.trim())
          .find((s) => s.startsWith('wc_session='))
          ?.slice(11),
        user = market.session(token);
      const authPath = [
        '/api/login',
        '/api/register',
        '/api/account/request',
        '/api/account/consume',
      ].includes(url.pathname);
      const key = req.socket.remoteAddress + (authPath ? ':auth' : ':api');
      const recent = limits.get(key) || { until: Date.now() + 60000, count: 0 };
      if (recent.until < Date.now()) {
        recent.until = Date.now() + 60000;
        recent.count = 0;
      }
      recent.count++;
      limits.set(key, recent);
      if (limits.size > 10000)
        for (const [k, v] of limits) if (v.until < Date.now()) limits.delete(k);
      fail(recent.count <= (authPath ? 12 : 240), 'Too many requests; try again shortly', 429);
      let data = {};
      if (mutating) {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          fail(Buffer.byteLength(raw) <= 32768, 'Request too large', 413);
        }
        try {
          data = JSON.parse(raw || '{}');
        } catch {
          throw new Problem(400, 'Invalid JSON');
        }
        fail(data && typeof data === 'object' && !Array.isArray(data), 'JSON object required');
      }
      const route = url.pathname.slice(5),
        query = Object.fromEntries(url.searchParams);
      let result;
      const get = req.method === 'GET',
        post = req.method === 'POST';
      if (post && route === 'payments/order') result = await paymentService.createOrder(user, data);
      else if (post && route === 'payments/refund-request')
        result = paymentService.requestRefund(user, data);
      else if (post && route === 'account/request')
        result = await requestAccountToken(market, data, sendAccountEmail);
      else if (post && route === 'account/consume') result = consumeAccountToken(market, data);
      else if (post && route === 'payments/verify')
        throw new Problem(503, 'Online payment verification is not configured');
      else if (post && route === 'register') result = market.register(data);
      else if (post && route === 'login') {
        result = market.login(data.email, data.password);
        res.setHeader(
          'Set-Cookie',
          `wc_session=${result.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`,
        );
        result = { user: result.user };
      } else if (post && route === 'logout') {
        market.logout(token);
        res.setHeader('Set-Cookie', 'wc_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
        result = { ok: true };
      } else if (get && route === 'me') result = { user: user || null };
      else if (get && route === 'catalogue') result = market.catalogue();
      else if (get && route === 'locations')
        result = { places: searchPlaces(market, query.q || '') };
      else if (post && route === 'admin/geography-import')
        result = importPlaces(market, user, data.records);
      else if (post && route === 'admin/geography-link') result = linkZone(market, user, data);
      else if (get && route === 'directory') result = market.directory(query);
      else if (get && route.startsWith('parlours/')) result = market.parlour(route.slice(9));
      else {
        market.require(user);
        if (get && route === 'dashboard') result = market.dashboard(user, query);
        else if (get && route === 'integrations') {
          market.require(user, 'admin');
          result = integrationStatus();
        } else if (get && route === 'tracking')
          result = await trackingWithEta(market, user, query.bookingId);
        else if (post && route === 'tracking/consent') result = trackingConsent(market, user, data);
        else if (post && route === 'tracking/update') result = updateTracking(market, user, data);
        else if (get && route === 'admin') result = market.adminData(user, query);
        else if (post && route === 'drafts') result = market.saveDraft(user, data);
        else if (post && route === 'provider/evidence') {
          market.require(user, 'artist', 'owner');
          const statement = text(data.statement, 10, 1500);
          market.run(
            'INSERT INTO provider_evidence(user_id,statement) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET statement=excluded.statement,updated_at=CURRENT_TIMESTAMP',
            user.id,
            statement,
          );
          market.audit(user, 'provider.evidence', user.id);
          result = { ok: true };
        } else if (post && route === 'profile') result = market.updateProfile(user, data);
        else if (post && route === 'addresses') result = market.address(user, data);
        else if (post && route === 'artist') result = market.saveArtist(user, data);
        else if (post && route === 'offerings') result = market.saveOffering(user, data);
        else if (post && route === 'parlours') result = market.saveParlour(user, data);
        else if (post && route === 'parlour-services')
          result = market.saveParlourService(user, data);
        else if (post && route === 'staff-skill') result = market.staffSkill(user, data);
        else if (post && route === 'staff-release') result = market.releaseStaff(user, data);
        else if (post && route === 'membership') result = market.joinParlour(user, data);
        else if (post && route === 'slots')
          result = data.nextAvailable ? market.earliest(user, data) : market.slots(user, data);
        else if (post && route === 'match') result = market.match(user, data);
        else if (post && route === 'bookings') result = market.createBooking(user, data);
        else if (post && route === 'accept') result = market.accept(user, data.offerId);
        else if (post && route === 'decline') result = market.decline(user, data.offerId);
        else if (post && route === 'status')
          result = market.transition(user, data.bookingId, data.status);
        else if (post && route === 'reassign') result = market.reassign(user, data.bookingId);
        else if (post && route === 'reschedule')
          result = market.reschedule(user, data.bookingId, data);
        else if (post && route === 'reviews') result = market.review(user, data);
        else if (post && route === 'support') result = market.support(user, data);
        else if (post && route === 'cash-received') result = market.cashPaid(user, data.bookingId);
        else if (post && route === 'notifications/read') {
          market.run('UPDATE notifications SET seen=1 WHERE user_id=?', user.id);
          result = { ok: true };
        } else if (post && route.startsWith('admin/'))
          result = market.admin(user, route.slice(6), data);
        else throw new Problem(404, 'API route not found');
      }
      return send(200, result);
    } catch (e) {
      return send(e.status || 500, {
        error: e.status ? e.message : 'Unable to complete request. Please try again.',
      });
    }
  };
}
