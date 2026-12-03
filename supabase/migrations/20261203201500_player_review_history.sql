CREATE TABLE tdcds.player_review_history (
  id TEXT PRIMARY KEY,
  team TEXT NOT NULL,
  player TEXT NOT NULL,
  event TEXT NOT NULL CHECK (event IN ('Submitted','Resubmitted','Approved','Declined')),
  actor TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  FOREIGN KEY (team, player) REFERENCES tdcds.members(team, player)
);
CREATE INDEX player_review_history_roster ON tdcds.player_review_history(team, player, recorded_at);
ALTER TABLE tdcds.player_review_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON tdcds.player_review_history FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON tdcds.player_review_history TO tdcds_runtime;
CREATE POLICY server_read ON tdcds.player_review_history FOR SELECT TO tdcds_runtime USING (true);
CREATE POLICY server_insert ON tdcds.player_review_history FOR INSERT TO tdcds_runtime WITH CHECK (true);
