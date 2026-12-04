SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_registrations' AND COLUMN_NAME = 'status' AND COLUMN_TYPE LIKE '%shortlisted%'),
    'UPDATE appthon_registrations SET status = ''pending'' WHERE status = ''shortlisted''',
    'SELECT 1'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

ALTER TABLE appthon_registrations
    MODIFY COLUMN status ENUM('registered','verified','withdrawn','disqualified','pending','approved','rejected') NOT NULL DEFAULT 'registered';

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_projects' AND COLUMN_NAME = 'status' AND COLUMN_TYPE LIKE '%shortlisted%'),
    'UPDATE appthon_projects SET status = ''pending'' WHERE status = ''shortlisted''',
    'SELECT 1'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

ALTER TABLE appthon_projects
    MODIFY COLUMN status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending';
