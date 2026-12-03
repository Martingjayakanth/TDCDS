CREATE TABLE tdcds.player_registration_details (
  team TEXT NOT NULL,
  player TEXT NOT NULL,
  nic TEXT NOT NULL,
  mobile TEXT NOT NULL,
  address TEXT NOT NULL,
  photo TEXT NOT NULL,
  batting TEXT NOT NULL,
  bowling TEXT NOT NULL,
  wicketkeeper INTEGER NOT NULL CHECK (wicketkeeper IN (0,1)),
  all_rounder INTEGER NOT NULL CHECK (all_rounder IN (0,1)),
  PRIMARY KEY (team, player),
  FOREIGN KEY (team, player) REFERENCES tdcds.members(team, player)
);
ALTER TABLE tdcds.player_registration_details ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON tdcds.player_registration_details FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON tdcds.player_registration_details TO tdcds_runtime;
CREATE POLICY server_read ON tdcds.player_registration_details FOR SELECT TO tdcds_runtime USING (true);
CREATE POLICY server_insert ON tdcds.player_registration_details FOR INSERT TO tdcds_runtime WITH CHECK (true);
CREATE POLICY server_update ON tdcds.player_registration_details FOR UPDATE TO tdcds_runtime USING (true) WITH CHECK (true);
