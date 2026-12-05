-- v4: publishing evidence and per-player counter quality.
ALTER TABLE matches ADD COLUMN review_upload_id TEXT REFERENCES replay_uploads(id);
ALTER TABLE matches ADD COLUMN review_candidate INTEGER;
ALTER TABLE matches ADD COLUMN coverage TEXT NOT NULL DEFAULT 'unconfirmed';
ALTER TABLE match_players ADD COLUMN stats_quality TEXT NOT NULL DEFAULT 'unconfirmed';
CREATE UNIQUE INDEX IF NOT EXISTS matches_review_candidate_idx ON matches(review_upload_id,review_candidate) WHERE review_upload_id IS NOT NULL;
INSERT INTO schema_migrations(version,applied_at) VALUES(4,unixepoch()*1000);
