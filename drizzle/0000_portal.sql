CREATE TABLE players (id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, dob TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE teams (id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL COLLATE NOCASE UNIQUE);
--> statement-breakpoint
CREATE TABLE members (team TEXT NOT NULL REFERENCES teams(id), player TEXT NOT NULL REFERENCES players(id), state TEXT NOT NULL, PRIMARY KEY(team,player));
--> statement-breakpoint
CREATE TABLE entries (team TEXT PRIMARY KEY REFERENCES teams(id), squad TEXT NOT NULL, payment TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'Pending', paid INTEGER NOT NULL DEFAULT 0);

