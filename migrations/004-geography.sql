CREATE TABLE IF NOT EXISTS geographic_places(id TEXT PRIMARY KEY,name TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('district','tehsil','block','town','village','locality')),parent_id TEXT REFERENCES geographic_places(id),source TEXT NOT NULL,verification TEXT NOT NULL CHECK(verification IN ('Unverified','Verified')),updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS geo_parent ON geographic_places(parent_id);
CREATE TABLE IF NOT EXISTS geographic_pins(place_id TEXT NOT NULL REFERENCES geographic_places(id),pin TEXT NOT NULL CHECK(length(pin)=6 AND pin NOT GLOB '*[^0-9]*' AND substr(pin,1,1)<>'0'),PRIMARY KEY(place_id,pin));
CREATE INDEX IF NOT EXISTS geo_pin_search ON geographic_pins(pin);
CREATE TABLE IF NOT EXISTS zone_places(zone_id TEXT PRIMARY KEY REFERENCES zones(id),place_id TEXT NOT NULL REFERENCES geographic_places(id));
INSERT OR IGNORE INTO geographic_places(id,name,kind,source,verification) SELECT 'legacy-'||id,name,'locality','Existing operator-defined zone; geographic provenance not supplied','Unverified' FROM zones;
INSERT OR IGNORE INTO zone_places SELECT id,'legacy-'||id FROM zones;
INSERT OR IGNORE INTO migrations(version) VALUES(4);
