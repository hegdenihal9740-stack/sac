ALTER TABLE sac_bookings
    ADD COLUMN ticket_type ENUM('general', 'vip') NOT NULL DEFAULT 'general' AFTER event_slug;
