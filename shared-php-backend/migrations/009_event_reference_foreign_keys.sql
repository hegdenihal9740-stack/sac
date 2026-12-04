-- Back up the database before applying this migration.
-- Review the orphan report below. Correct any returned event_slug values
-- before continuing; the foreign-key ALTER statements reject unresolved rows.

CREATE TABLE IF NOT EXISTS sac_event_references (
    event_slug VARCHAR(120) NOT NULL PRIMARY KEY,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO sac_event_references (event_slug)
    SELECT slug FROM sac_events;

INSERT IGNORE INTO sac_event_references (event_slug)
    SELECT CONCAT('submitted-', id) FROM event_listings;

SELECT 'sac_saved_events' AS source_table, s.event_slug
FROM sac_saved_events s
LEFT JOIN sac_event_references r ON r.event_slug = s.event_slug
WHERE r.event_slug IS NULL
UNION ALL
SELECT 'sac_event_likes', l.event_slug
FROM sac_event_likes l
LEFT JOIN sac_event_references r ON r.event_slug = l.event_slug
WHERE r.event_slug IS NULL
UNION ALL
SELECT 'sac_bookings', b.event_slug
FROM sac_bookings b
LEFT JOIN sac_event_references r ON r.event_slug = b.event_slug
WHERE r.event_slug IS NULL;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'sac_saved_event_reference_fk'),
    'SELECT 1',
    'ALTER TABLE sac_saved_events ADD CONSTRAINT sac_saved_event_reference_fk FOREIGN KEY (event_slug) REFERENCES sac_event_references(event_slug) ON DELETE CASCADE'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'sac_event_likes_reference_fk'),
    'SELECT 1',
    'ALTER TABLE sac_event_likes ADD CONSTRAINT sac_event_likes_reference_fk FOREIGN KEY (event_slug) REFERENCES sac_event_references(event_slug) ON DELETE CASCADE'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'sac_bookings_event_reference_fk'),
    'SELECT 1',
    'ALTER TABLE sac_bookings ADD CONSTRAINT sac_bookings_event_reference_fk FOREIGN KEY (event_slug) REFERENCES sac_event_references(event_slug) ON DELETE RESTRICT'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

SET @schema_ddl = CASE
    WHEN EXISTS(
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judges'
          AND INDEX_NAME = 'appthon_judge_user_uq'
    ) AND EXISTS(
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judges'
          AND INDEX_NAME <> 'appthon_judge_user_uq' AND NON_UNIQUE = 0
        GROUP BY INDEX_NAME
        HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = 'user_id'
    ) THEN 'ALTER TABLE appthon_judges DROP INDEX appthon_judge_user_uq'
    WHEN EXISTS(
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judges'
          AND NON_UNIQUE = 0
        GROUP BY INDEX_NAME
        HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) = 'user_id'
    ) THEN 'SELECT 1'
    ELSE 'ALTER TABLE appthon_judges ADD UNIQUE KEY appthon_judge_user_uq (user_id)'
END;
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;
