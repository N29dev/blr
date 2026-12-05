-- v2: private upload staging. A ready upload is not a published match.
CREATE TABLE IF NOT EXISTS replay_uploads (
 id TEXT PRIMARY KEY,
 publisher_id TEXT NOT NULL REFERENCES publishers(roblox_id),
 object_key TEXT NOT NULL UNIQUE,
 sha256 TEXT NOT NULL CHECK(length(sha256)=64),
 recording_id TEXT NOT NULL,
 bytes INTEGER NOT NULL CHECK(bytes>0 AND bytes<=20971520),
 place_id TEXT,
 recorder_version TEXT,
 recorded_at INTEGER NOT NULL,
 frame_count INTEGER NOT NULL CHECK(frame_count>0),
 duration_ms INTEGER NOT NULL CHECK(duration_ms>0),
 chunk_count INTEGER NOT NULL CHECK(chunk_count>0),
 recording_complete INTEGER NOT NULL CHECK(recording_complete IN (0,1)),
 state TEXT NOT NULL CHECK(state IN ('pending','ready','failed')),
 created_at INTEGER NOT NULL,
 ready_at INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS upload_hash_live_idx ON replay_uploads(sha256) WHERE state IN ('pending','ready');
CREATE UNIQUE INDEX IF NOT EXISTS upload_recording_live_idx ON replay_uploads(recording_id) WHERE state IN ('pending','ready');
CREATE INDEX IF NOT EXISTS uploads_owner_date_idx ON replay_uploads(publisher_id,created_at DESC,id);
INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(2,unixepoch()*1000);
