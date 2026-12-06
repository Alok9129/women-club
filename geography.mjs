function ensure(value, message) {
  if (!value) throw Object.assign(new Error(message), { status: 400 });
}
const parents = {
  district: [],
  tehsil: ['district'],
  block: ['tehsil', 'district'],
  town: ['district', 'tehsil', 'block'],
  village: ['tehsil', 'block'],
  locality: ['town', 'tehsil', 'district'],
};
export function validatePlaces(records, existing = []) {
  ensure(
    Array.isArray(records) && records.length > 0 && records.length <= 5000,
    'Supply 1–5000 geographic records',
  );
  const map = new Map(existing.map((r) => [r.id, r])),
    seen = new Set();
  for (const r of records) {
    ensure(
      r && typeof r === 'object' && /^[a-z0-9][a-z0-9-]{1,99}$/.test(r.id),
      'Invalid geographic ID',
    );
    ensure(!seen.has(r.id), 'Duplicate geographic ID');
    seen.add(r.id);
    ensure(
      typeof r.name === 'string' && r.name.trim().length >= 2 && r.name.length <= 160,
      'Missing place name',
    );
    ensure(Object.hasOwn(parents, r.kind), 'Invalid geographic kind');
    ensure(['Verified', 'Unverified'].includes(r.verification), 'Missing verification status');
    ensure(
      typeof r.source === 'string' && r.source.length >= 5 && r.source.length <= 1000,
      'Source/provenance is required',
    );
    if (r.verification === 'Verified') {
      let u;
      try {
        u = new URL(r.source);
      } catch {}
      ensure(u?.protocol === 'https:', 'Verified records require an HTTPS source URL');
    }
    ensure(
      Array.isArray(r.pins) &&
        r.pins.every((p) => typeof p === 'string' && /^[1-9][0-9]{5}$/.test(p)),
      'Malformed PIN list',
    );
    ensure(new Set(r.pins).size === r.pins.length, 'Duplicate PIN mapping');
    map.set(r.id, { ...r, parent_id: r.parent_id || null });
  }
  for (const r of map.values()) {
    if (r.parent_id) {
      const parent = map.get(r.parent_id);
      ensure(
        parent && parents[r.kind].includes(parent.kind),
        'Missing or invalid administrative parent',
      );
      if (r.verification === 'Verified')
        ensure(parent.verification === 'Verified', 'Verified place requires verified ancestors');
    } else if (r.verification === 'Verified')
      ensure(r.kind === 'district', 'Verified non-district places need a parent');
    const visited = new Set([r.id]);
    let parent = r.parent_id;
    while (parent) {
      ensure(!visited.has(parent), 'Geographic hierarchy contains a cycle');
      visited.add(parent);
      parent = map.get(parent)?.parent_id;
    }
  }
  const names = new Set();
  for (const r of map.values()) {
    const key = [r.parent_id || '', r.kind, r.name.trim().toLowerCase()].join('|');
    ensure(!names.has(key), 'Duplicate geographic name under the same parent');
    names.add(key);
  }
  return records
    .map((r) => ({ ...r, name: r.name.trim(), parent_id: r.parent_id || null }))
    .sort((a, b) => {
      const depth = (r) => {
        let d = 0;
        while (r.parent_id) {
          d++;
          r = map.get(r.parent_id);
        }
        return d;
      };
      return depth(a) - depth(b);
    });
}
export function importPlaces(m, user, records) {
  m.require(user, 'admin');
  const clean = validatePlaces(records, m.all('SELECT * FROM geographic_places'));
  return m.transaction(() => {
    for (const r of clean) {
      m.run(
        'INSERT INTO geographic_places(id,name,kind,parent_id,source,verification) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,kind=excluded.kind,parent_id=excluded.parent_id,source=excluded.source,verification=excluded.verification,updated_at=CURRENT_TIMESTAMP',
        r.id,
        r.name,
        r.kind,
        r.parent_id,
        r.source,
        r.verification,
      );
      m.run('DELETE FROM geographic_pins WHERE place_id=?', r.id);
      for (const pin of r.pins) m.run('INSERT INTO geographic_pins VALUES(?,?)', r.id, pin);
    }
    m.audit(user, 'geography.import', String(clean.length));
    return {
      imported: clean.length,
      message: 'Reference data imported. Service zones were not enabled.',
    };
  });
}
export function linkZone(m, user, { zoneId, placeId }) {
  m.require(user, 'admin');
  ensure(m.get('SELECT id FROM zones WHERE id=?', zoneId), 'Unknown service zone');
  ensure(m.get('SELECT id FROM geographic_places WHERE id=?', placeId), 'Unknown geographic place');
  m.run(
    'INSERT INTO zone_places VALUES(?,?) ON CONFLICT(zone_id) DO UPDATE SET place_id=excluded.place_id',
    zoneId,
    placeId,
  );
  m.audit(user, 'geography.link', zoneId);
  return { ok: true };
}
export function searchPlaces(m, q = '') {
  ensure(typeof q === 'string' && q.length <= 160, 'Search is too long');
  return m
    .all(
      'SELECT DISTINCT g.*,z.zone_id,COALESCE(s.active,0) serviceable FROM geographic_places g LEFT JOIN geographic_pins p ON p.place_id=g.id LEFT JOIN zone_places z ON z.place_id=g.id LEFT JOIN zones s ON s.id=z.zone_id LEFT JOIN cities c ON c.id=s.city_id WHERE (g.name LIKE ? OR p.pin=?) AND (c.active IS NULL OR c.active=1) ORDER BY g.name LIMIT 100',
      '%' + q + '%',
      q,
    )
    .map((r) => ({
      ...r,
      pins: m.all('SELECT pin FROM geographic_pins WHERE place_id=?', r.id).map((p) => p.pin),
    }));
}
export function validateAddressPin(m, zoneId, pin) {
  if (!pin) return;
  const linked = m.get(
    "SELECT g.id FROM geographic_places g JOIN zone_places z ON z.place_id=g.id WHERE z.zone_id=? AND g.verification='Verified'",
    zoneId,
  );
  if (linked) {
    const pins = m.all('SELECT pin FROM geographic_pins WHERE place_id=?', linked.id);
    ensure(
      pins.length && pins.some((p) => p.pin === pin),
      'PIN is not verified for the selected locality',
    );
  }
}
