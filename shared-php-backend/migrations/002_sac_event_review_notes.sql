ALTER TABLE event_listings
    ADD COLUMN review_note VARCHAR(1000) NOT NULL DEFAULT '' AFTER status;
