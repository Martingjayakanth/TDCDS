ALTER TABLE tdcds.teams ADD COLUMN club_status TEXT NOT NULL DEFAULT 'Approved' CHECK (club_status IN ('Pending','Approved','Declined'));
