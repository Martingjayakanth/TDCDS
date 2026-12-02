CREATE TABLE season_rules (id INTEGER PRIMARY KEY CHECK(id=1), settings TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE team_groups (team TEXT PRIMARY KEY REFERENCES teams(id), group_name TEXT NOT NULL CHECK(group_name IN ('A','B')));
--> statement-breakpoint
CREATE TABLE matches (id TEXT PRIMARY KEY, home TEXT NOT NULL REFERENCES teams(id), away TEXT NOT NULL REFERENCES teams(id), starts TEXT NOT NULL, venue TEXT NOT NULL, stage TEXT NOT NULL, scorer TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'Scheduled', state TEXT NOT NULL DEFAULT '{}');
