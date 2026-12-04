CREATE TABLE tdcds.club_notices (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  published_at TEXT NOT NULL,
  archived_at TEXT
);
ALTER TABLE tdcds.club_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON tdcds.club_notices FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON tdcds.club_notices TO tdcds_runtime;
CREATE POLICY server_read ON tdcds.club_notices FOR SELECT TO tdcds_runtime USING (true);
CREATE POLICY server_insert ON tdcds.club_notices FOR INSERT TO tdcds_runtime WITH CHECK (true);
CREATE POLICY server_update ON tdcds.club_notices FOR UPDATE TO tdcds_runtime USING (true) WITH CHECK (true);
