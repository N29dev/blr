-- BL:R Match Archive v1. All uploads remain private until explicitly published.
CREATE TABLE IF NOT EXISTS players (
 roblox_id TEXT PRIMARY KEY CHECK(length(roblox_id) BETWEEN 1 AND 20 AND roblox_id NOT GLOB '*[^0-9]*'),
 username TEXT NOT NULL COLLATE NOCASE, display_name TEXT, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS players_username_idx ON players(username);
CREATE TABLE IF NOT EXISTS publishers (
 roblox_id TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('publisher','admin')),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 daily_limit INTEGER NOT NULL DEFAULT 10 CHECK(daily_limit BETWEEN 1 AND 1000),
 granted_at INTEGER NOT NULL, granted_by TEXT
);
CREATE TABLE IF NOT EXISTS matches (
 id TEXT PRIMARY KEY, source_match_id TEXT, fingerprint TEXT NOT NULL UNIQUE,
 publisher_id TEXT NOT NULL REFERENCES publishers(roblox_id),
 mode TEXT NOT NULL CHECK(mode IN ('main','pro','8v8','customs','competitive','og','unknown')),
 place_id TEXT, game_version TEXT, started_at INTEGER NOT NULL, duration_ms INTEGER NOT NULL CHECK(duration_ms>0),
 home_score INTEGER NOT NULL CHECK(home_score>=0), away_score INTEGER NOT NULL CHECK(away_score>=0),
 complete INTEGER NOT NULL CHECK(complete IN (0,1)),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','hidden','rejected')),
 evidence TEXT NOT NULL DEFAULT 'recorded' CHECK(evidence IN ('recorded','server_verified')),
 created_at INTEGER NOT NULL, published_at INTEGER,
 CHECK(status!='published' OR (complete=1 AND published_at IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS matches_source_idx ON matches(place_id,source_match_id) WHERE source_match_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS matches_public_idx ON matches(status,started_at DESC,id);
CREATE INDEX IF NOT EXISTS matches_mode_idx ON matches(status,mode,started_at DESC,id);
CREATE INDEX IF NOT EXISTS matches_publisher_idx ON matches(publisher_id,created_at);
CREATE TABLE IF NOT EXISTS match_players (
 match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
 roblox_id TEXT NOT NULL REFERENCES players(roblox_id),
 team TEXT CHECK(team IN ('home','away','both')),
 position TEXT, played_ms INTEGER CHECK(played_ms>=0),
 goals INTEGER CHECK(goals>=0), assists INTEGER CHECK(assists>=0),
 saves INTEGER CHECK(saves>=0), steals INTEGER CHECK(steals>=0),
 ankle_breaks INTEGER CHECK(ankle_breaks>=0), points INTEGER,
 rating REAL, rating_version TEXT,
 PRIMARY KEY(match_id,roblox_id)
);
CREATE INDEX IF NOT EXISTS match_players_history_idx ON match_players(roblox_id,match_id);
CREATE TABLE IF NOT EXISTS match_styles (
 match_id TEXT NOT NULL, roblox_id TEXT NOT NULL, style TEXT NOT NULL,
 played_ms INTEGER CHECK(played_ms>=0),
 PRIMARY KEY(match_id,roblox_id,style),
 FOREIGN KEY(match_id,roblox_id) REFERENCES match_players(match_id,roblox_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS replays (
 id TEXT PRIMARY KEY, match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
 uploader_id TEXT NOT NULL REFERENCES publishers(roblox_id),
 object_key TEXT NOT NULL UNIQUE, sha256 TEXT NOT NULL UNIQUE CHECK(length(sha256)=64),
 bytes INTEGER NOT NULL CHECK(bytes>0), recorder_version TEXT,
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','ready','rejected')),
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS replays_match_idx ON replays(match_id,state);
CREATE TABLE IF NOT EXISTS match_events (
 match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
 seq INTEGER NOT NULL, at_ms INTEGER NOT NULL CHECK(at_ms>=0),
 kind TEXT NOT NULL, roblox_id TEXT, team TEXT CHECK(team IN ('home','away')),
 PRIMARY KEY(match_id,seq)
);
CREATE TABLE IF NOT EXISTS publisher_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT NOT NULL,
 action TEXT NOT NULL, target_id TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL);
INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(1,unixepoch()*1000);
