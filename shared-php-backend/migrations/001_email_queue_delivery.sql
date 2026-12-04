ALTER TABLE appthon_email_queue
    ADD COLUMN last_attempt_at DATETIME NULL AFTER created_at,
    ADD COLUMN attempt_count SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER last_attempt_at;
