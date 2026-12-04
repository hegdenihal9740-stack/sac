ALTER TABLE event_listings
    ADD COLUMN published_snapshot_json LONGTEXT NULL AFTER image_media_ids_json;
