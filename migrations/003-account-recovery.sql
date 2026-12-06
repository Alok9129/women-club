CREATE TABLE IF NOT EXISTS account_tokens(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),purpose TEXT NOT NULL CHECK(purpose IN ('reset','verify')),expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS account_token_user ON account_tokens(user_id,purpose);
CREATE TABLE IF NOT EXISTS account_verifications(user_id TEXT PRIMARY KEY REFERENCES users(id),email_verified_at INTEGER);
INSERT OR IGNORE INTO migrations(version) VALUES(3);
