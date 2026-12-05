-- v5: optional recorder-reported Roblox server instance. Never exposed by public APIs.
ALTER TABLE replay_uploads ADD COLUMN server_job_id TEXT;
ALTER TABLE matches ADD COLUMN server_job_id TEXT;
CREATE INDEX IF NOT EXISTS matches_job_round_idx ON matches(place_id,server_job_id,started_at);
INSERT INTO schema_migrations(version,applied_at) VALUES(5,unixepoch()*1000);
