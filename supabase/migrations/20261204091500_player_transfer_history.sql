ALTER TABLE tdcds.player_review_history DROP CONSTRAINT player_review_history_event_check,
  ADD CONSTRAINT player_review_history_event_check
  CHECK (event IN ('Submitted','Resubmitted','Approved','Declined','Transferred out','Transferred in'));
