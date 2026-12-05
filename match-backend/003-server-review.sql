-- v3: resumable private server review, separate from publication.
CREATE TABLE IF NOT EXISTS replay_reviews (
 upload_id TEXT PRIMARY KEY REFERENCES replay_uploads(id) ON DELETE CASCADE,
 version INTEGER NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 cursor INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL CHECK(state IN ('scanning','scanned','resolved')),
 summary_json TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(3,unixepoch()*1000);
