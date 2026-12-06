CREATE UNIQUE INDEX IF NOT EXISTS customer_single_active_start ON bookings(customer_id,starts) WHERE status NOT IN ('Cancelled','Expired','No Artist Available','Completed','Refund Pending','Refunded');
CREATE TABLE IF NOT EXISTS booking_events(id TEXT PRIMARY KEY,booking_id TEXT NOT NULL REFERENCES bookings(id),actor_id TEXT REFERENCES users(id),status TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY,customer_id TEXT UNIQUE NOT NULL REFERENCES users(id),data TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
INSERT OR IGNORE INTO migrations(version) VALUES(2);
