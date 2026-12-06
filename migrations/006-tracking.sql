CREATE TABLE IF NOT EXISTS booking_tracking(booking_id TEXT PRIMARY KEY REFERENCES bookings(id),artist_id TEXT NOT NULL REFERENCES users(id),consent INTEGER NOT NULL DEFAULT 0,lat REAL,lng REAL,accuracy REAL,captured_at INTEGER,received_at INTEGER);
CREATE INDEX IF NOT EXISTS tracking_retention ON booking_tracking(received_at);
INSERT OR IGNORE INTO migrations(version) VALUES(6);
