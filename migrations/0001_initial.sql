CREATE TABLE users (
 id TEXT PRIMARY KEY,
 nickname TEXT NOT NULL COLLATE NOCASE UNIQUE,
 password_hash TEXT NOT NULL,
 salt TEXT NOT NULL,
 recovery_hash TEXT NOT NULL,
 avatar TEXT NOT NULL DEFAULT 'initial',
 gentle INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE sessions (
 token_hash TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE enrollments (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 challenge_id TEXT NOT NULL CHECK(challenge_id IN ('distance','hyrox','core')),
 PRIMARY KEY(user_id,challenge_id)
);
CREATE TABLE completions (
 user_id TEXT NOT NULL,
 challenge_id TEXT NOT NULL,
 day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 25),
 completed_date TEXT NOT NULL,
 actual_km REAL,
 PRIMARY KEY(user_id,challenge_id,day),
 FOREIGN KEY(user_id,challenge_id) REFERENCES enrollments(user_id,challenge_id) ON DELETE CASCADE
);
CREATE TABLE rate_limits (
 key TEXT PRIMARY KEY,
 count INTEGER NOT NULL,
 reset_at INTEGER NOT NULL
);
