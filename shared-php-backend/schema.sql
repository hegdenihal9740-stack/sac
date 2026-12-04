/*
SAC Suite / Appthon database schema
Updated version: safer legacy ENUM migrations, no redundant judge index,
and event-reference foreign keys for saved events, likes, and bookings.
Target: MySQL 8.0+ / compatible MariaDB versions.
IMPORTANT: Back up an existing database before running this script.
Existing orphan event_slug values must be corrected before adding the
event foreign keys if you are applying this to an existing installation.
*/

-- Select the target database (sac_suite) before importing this schema.

CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
    user_id CHAR(36) NOT NULL,
    role ENUM('member', 'organizer', 'admin', 'judge', 'verified_organizer') NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role),
    CONSTRAINT user_roles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS account_profiles (
    user_id CHAR(36) PRIMARY KEY,
    username VARCHAR(40) NOT NULL UNIQUE,
    bio VARCHAR(500) NOT NULL DEFAULT '',
    location VARCHAR(100) NOT NULL DEFAULT '',
    photo_media_id CHAR(36) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT account_profiles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sac_events (
    slug VARCHAR(120) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(40) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    venue VARCHAR(200) NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    status ENUM('published', 'cancelled') NOT NULL DEFAULT 'published',
    owner_user_id CHAR(36) NULL,
    payload_json LONGTEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT sac_events_owner_fk FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS event_listings (
    id CHAR(36) PRIMARY KEY,
    owner_user_id CHAR(36) NOT NULL,
    status ENUM('draft', 'pending_review', 'published', 'needs_changes', 'cancelled') NOT NULL DEFAULT 'draft',
    review_note VARCHAR(1000) NOT NULL DEFAULT '',
    paid TINYINT(1) NOT NULL DEFAULT 0,
    values_json LONGTEXT NOT NULL,
    image_media_ids_json LONGTEXT NOT NULL,
    published_snapshot_json LONGTEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX event_listings_owner_idx (owner_user_id, updated_at),
    INDEX event_listings_public_idx (status, updated_at),
    CONSTRAINT event_listings_owner_fk FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO sac_events (slug, name, category, city, state, venue, price, status) VALUES
('national-athletics-championship', 'National Athletics Championship', 'Sports', 'Bhubaneswar', 'Odisha', 'Kalinga Stadium', 199, 'published'),
('bengaluru-music-festival', 'Bengaluru Music Festival', 'Music', 'Bengaluru', 'Karnataka', 'Embassy Riding School', 1499, 'published'),
('kochi-cultural-festival', 'Kochi Cultural Festival', 'Culture', 'Kochi', 'Kerala', 'Fort Kochi Parade Ground', 0, 'published'),
('hyderabad-esports-open', 'Hyderabad Esports Open', 'Gaming', 'Hyderabad', 'Telangana', 'HITEX Arena', 299, 'published'),
('mumbai-live-experience', 'Mumbai Live Experience', 'Arts', 'Mumbai', 'Maharashtra', 'Prithvi Studio, Juhu', 799, 'published'),
('isl-derby-night', 'Kolkata Derby Night', 'Sports', 'Kolkata', 'West Bengal', 'Salt Lake Stadium', 349, 'published'),
('deepotsav-street-festival', 'Deepotsav Street Festival', 'Festivals', 'Jaipur', 'Rajasthan', 'Johari Bazaar', 0, 'published'),
('pro-kabaddi-playoffs', 'Kabaddi League Playoffs', 'Sports', 'Pune', 'Maharashtra', 'Balewadi Sports Complex', 249, 'published'),
('goa-sunset-music-run', 'Goa Sunset Music Run', 'Music', 'Panaji', 'Goa', 'Miramar Beach', 499, 'published'),
('chennai-heritage-walk', 'Chennai Heritage Walk', 'Culture', 'Chennai', 'Tamil Nadu', 'Mylapore Temple Quarter', 0, 'published'),
('delhi-open-art-market', 'Delhi Open Art Market', 'Arts', 'Delhi', 'Delhi', 'Sunder Nursery', 149, 'published'),
('national-skate-jam', 'National Skate Jam', 'Sports', 'Bengaluru', 'Karnataka', 'Skate Park Indiranagar', 99, 'published');

CREATE TABLE IF NOT EXISTS sac_event_references (
    event_slug VARCHAR(120) NOT NULL PRIMARY KEY,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO sac_event_references (event_slug)
    SELECT slug FROM sac_events;

INSERT IGNORE INTO sac_event_references (event_slug)
    SELECT CONCAT('submitted-', id) FROM event_listings;

CREATE TABLE IF NOT EXISTS community_profiles (
    user_id CHAR(36) PRIMARY KEY,
    username VARCHAR(40) NOT NULL UNIQUE,
    profile_json LONGTEXT NOT NULL,
    photo_media_id CHAR(36) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT community_profiles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sac_saved_events (
    user_id CHAR(36) NOT NULL,
    event_slug VARCHAR(120) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, event_slug),
    INDEX sac_saved_event_slug_idx (event_slug),
    CONSTRAINT sac_saved_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT sac_saved_event_reference_fk FOREIGN KEY (event_slug) REFERENCES sac_event_references(event_slug) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sac_event_likes (
    user_id CHAR(36) NOT NULL,
    event_slug VARCHAR(120) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, event_slug),
    INDEX sac_event_likes_slug_idx (event_slug),
    CONSTRAINT sac_event_likes_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT sac_event_likes_reference_fk FOREIGN KEY (event_slug) REFERENCES sac_event_references(event_slug) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sac_follows (
    user_id CHAR(36) NOT NULL,
    target_handle VARCHAR(120) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, target_handle),
    CONSTRAINT sac_follows_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sac_bookings (
    id CHAR(36) PRIMARY KEY,
    booking_code VARCHAR(24) NOT NULL UNIQUE,
    user_id CHAR(36) NOT NULL,
    event_slug VARCHAR(120) NOT NULL,
    ticket_type ENUM('general', 'vip') NOT NULL DEFAULT 'general',
    quantity SMALLINT UNSIGNED NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'confirmed', 'cancelled') NOT NULL DEFAULT 'pending',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX sac_bookings_user_idx (user_id, created_at),
    CONSTRAINT sac_bookings_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT sac_bookings_event_reference_fk FOREIGN KEY (event_slug) REFERENCES sac_event_references(event_slug) ON DELETE RESTRICT
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS media_files (
    id CHAR(36) PRIMARY KEY,
    owner_user_id CHAR(36) NULL,
    registration_id CHAR(36) NULL,
    project_id CHAR(36) NULL,
    purpose VARCHAR(40) NOT NULL,
    storage_name VARCHAR(80) NOT NULL UNIQUE,
    original_name VARCHAR(200) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT UNSIGNED NOT NULL,
    is_public TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX media_registration_idx (registration_id, purpose),
    INDEX media_project_idx (project_id, purpose),
    CONSTRAINT media_owner_fk FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appthon_settings (
    `key` VARCHAR(80) PRIMARY KEY,
    `value` VARCHAR(1000) NOT NULL DEFAULT '',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO appthon_settings (`key`, `value`) VALUES
('regOpen',''),('regOpenTime','00:00:00'),('regClose',''),('regCloseTime','23:59:59'),
('submissionDeadline',''),('submissionDeadlineTime','23:59:59'),('timezone','Asia/Kolkata'),
('shortlistDate',''),('eventDate',''),('finalDate',''),('awardDate',''),
('venue',''),('registrationFee',''),('firstPrize',''),('secondPrize',''),('institution',''),('address',''),('eventTime',''),
('facultyCoordinator',''),('facultyPhone',''),('contactEmail',''),('studentCoordinators',''),('contactPhone','');

CREATE TABLE IF NOT EXISTS appthon_announcements (
    id CHAR(36) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    body VARCHAR(4000) NOT NULL DEFAULT '',
    pinned TINYINT(1) NOT NULL DEFAULT 0,
    published TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX appthon_announcements_public_idx (published, pinned, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appthon_registrations (
    id CHAR(36) PRIMARY KEY,
    registration_code VARCHAR(10) NOT NULL UNIQUE,
    leader_name VARCHAR(100) NOT NULL,
    leader_email VARCHAR(255) NOT NULL,
    leader_phone VARCHAR(20) NOT NULL,
    leader_college VARCHAR(160) NOT NULL,
    leader_degree VARCHAR(120) NOT NULL,
    leader_department VARCHAR(120) NOT NULL,
    leader_year VARCHAR(40) NOT NULL,
    leader_city VARCHAR(80) NOT NULL,
    leader_state VARCHAR(80) NOT NULL,
    leader_ug_eligible TINYINT(1) NOT NULL,
    partner_name VARCHAR(100) NOT NULL,
    partner_email VARCHAR(255) NOT NULL,
    partner_phone VARCHAR(20) NOT NULL,
    partner_college VARCHAR(160) NOT NULL,
    partner_degree VARCHAR(120) NOT NULL,
    partner_department VARCHAR(120) NOT NULL,
    partner_year VARCHAR(40) NOT NULL,
    partner_city VARCHAR(80) NOT NULL,
    partner_state VARCHAR(80) NOT NULL,
    partner_ug_eligible TINYINT(1) NOT NULL,
    project_title VARCHAR(150) NOT NULL,
    problem_statement VARCHAR(2000) NOT NULL,
    project_description TEXT NOT NULL,
    innovation VARCHAR(2000) NOT NULL,
    technology VARCHAR(500) NOT NULL,
    development_stage VARCHAR(60) NOT NULL,
    demo_link VARCHAR(500) NULL,
    consent TINYINT(1) NOT NULL,
    rules_accepted TINYINT(1) NOT NULL,
    rules_accepted_at DATETIME NOT NULL,
    consent_at DATETIME NOT NULL,
    status ENUM('registered','verified','withdrawn','disqualified','pending','approved','rejected') NOT NULL DEFAULT 'registered',
    documents_status ENUM('pending','complete') NOT NULL DEFAULT 'pending',
    documents_completed_at DATETIME NULL,
    leader_present TINYINT(1) NULL,
    partner_present TINYINT(1) NULL,
    attendance_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY registrations_leader_email_uq (leader_email),
    UNIQUE KEY registrations_leader_phone_uq (leader_phone),
    INDEX registrations_partner_email_idx (partner_email),
    INDEX registrations_partner_phone_idx (partner_phone),
    INDEX registrations_created_idx (created_at)
) ENGINE=InnoDB;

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
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_registrations' AND COLUMN_NAME = 'documents_status'),
    'SELECT 1',
    'ALTER TABLE appthon_registrations ADD COLUMN documents_status ENUM(''pending'',''complete'') NOT NULL DEFAULT ''pending'' AFTER status'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_registrations' AND COLUMN_NAME = 'documents_completed_at'),
    'SELECT 1',
    'ALTER TABLE appthon_registrations ADD COLUMN documents_completed_at DATETIME NULL AFTER documents_status'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

CREATE TABLE IF NOT EXISTS appthon_participants (
    registration_id CHAR(36) NOT NULL,
    role ENUM('leader','partner') NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    PRIMARY KEY (registration_id, role),
    UNIQUE KEY appthon_participant_registration_email_uq (registration_id, email),
    CONSTRAINT appthon_participant_registration_fk FOREIGN KEY (registration_id) REFERENCES appthon_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_participants' AND INDEX_NAME = 'appthon_participant_registration_email_uq'),
    'SELECT 1',
    'ALTER TABLE appthon_participants ADD UNIQUE KEY appthon_participant_registration_email_uq (registration_id, email)'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

CREATE TABLE IF NOT EXISTS appthon_registration_files (
    id CHAR(36) PRIMARY KEY,
    registration_id CHAR(36) NOT NULL,
    role ENUM('leader-photo','leader-id','partner-photo','partner-id') NOT NULL,
    media_id CHAR(36) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY registration_file_role_uq (registration_id, role),
    CONSTRAINT registration_files_registration_fk FOREIGN KEY (registration_id) REFERENCES appthon_registrations(id) ON DELETE CASCADE,
    CONSTRAINT registration_files_media_fk FOREIGN KEY (media_id) REFERENCES media_files(id) ON DELETE CASCADE
) ENGINE=InnoDB;

UPDATE appthon_registrations r
SET
    documents_status = CASE
        WHEN (
            SELECT COUNT(*) FROM appthon_registration_files f
            WHERE f.registration_id = r.id AND f.role IN ('leader-id', 'partner-id')
        ) = 2 THEN 'complete'
        ELSE 'pending'
    END,
    documents_completed_at = CASE
        WHEN (
            SELECT COUNT(*) FROM appthon_registration_files f
            WHERE f.registration_id = r.id AND f.role IN ('leader-id', 'partner-id')
        ) = 2 THEN COALESCE(r.documents_completed_at, r.created_at)
        ELSE NULL
    END;

CREATE TABLE IF NOT EXISTS appthon_team_access_tokens (
    id CHAR(36) PRIMARY KEY,
    registration_id CHAR(36) NOT NULL,
    participant_email VARCHAR(255) NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    consumed_at DATETIME NULL,
    failed_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX appthon_team_access_expiry_idx (registration_id, expires_at),
    CONSTRAINT appthon_team_access_participant_fk FOREIGN KEY (registration_id, participant_email) REFERENCES appthon_participants(registration_id, email) ON DELETE CASCADE
) ENGINE=InnoDB;

SET @schema_ddl = CASE
    WHEN EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'appthon_team_access_participant_fk')
        THEN 'SELECT 1'
    WHEN EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'appthon_team_access_registration_fk')
        THEN 'ALTER TABLE appthon_team_access_tokens DROP FOREIGN KEY appthon_team_access_registration_fk, ADD CONSTRAINT appthon_team_access_participant_fk FOREIGN KEY (registration_id, participant_email) REFERENCES appthon_participants(registration_id, email) ON DELETE CASCADE'
    ELSE 'ALTER TABLE appthon_team_access_tokens ADD CONSTRAINT appthon_team_access_participant_fk FOREIGN KEY (registration_id, participant_email) REFERENCES appthon_participants(registration_id, email) ON DELETE CASCADE'
END;
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

CREATE TABLE IF NOT EXISTS appthon_projects (
    id CHAR(36) PRIMARY KEY,
    registration_id CHAR(36) NOT NULL UNIQUE,
    registration_code VARCHAR(10) NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    demo_url VARCHAR(500) NULL,
    video_url VARCHAR(500) NULL,
    files_json LONGTEXT NOT NULL,
    status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    acknowledged TINYINT(1) NOT NULL DEFAULT 0,
    acknowledged_at DATETIME NULL,
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX appthon_projects_status_idx (status),
    INDEX appthon_projects_code_idx (registration_code),
    CONSTRAINT appthon_projects_registration_fk FOREIGN KEY (registration_id) REFERENCES appthon_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS appthon_judges (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(200) NULL,
    affiliation VARCHAR(200) NULL,
    notes VARCHAR(1000) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT appthon_judge_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judges' AND COLUMN_NAME = 'user_id'),
    'SELECT 1',
    'ALTER TABLE appthon_judges ADD COLUMN user_id CHAR(36) NULL AFTER id'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judges' AND COLUMN_NAME = 'is_active'),
    'SELECT 1',
    'ALTER TABLE appthon_judges ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER notes'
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

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'appthon_judge_user_fk'),
    'SELECT 1',
    'ALTER TABLE appthon_judges ADD CONSTRAINT appthon_judge_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

CREATE TABLE IF NOT EXISTS appthon_judge_invites (
    id CHAR(36) PRIMARY KEY,
    judge_id CHAR(36) NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    consumed_at DATETIME NULL,
    created_by CHAR(36) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX appthon_judge_invite_expiry_idx (judge_id, expires_at),
    CONSTRAINT appthon_judge_invite_judge_fk FOREIGN KEY (judge_id) REFERENCES appthon_judges(id) ON DELETE CASCADE,
    CONSTRAINT appthon_judge_invite_creator_fk FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appthon_judge_assignments (
    judge_id CHAR(36) NOT NULL,
    project_id CHAR(36) NOT NULL,
    conflict_status ENUM('pending','clear','recused') NOT NULL DEFAULT 'pending',
    conflict_note VARCHAR(1000) NULL,
    conflict_updated_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (judge_id, project_id),
    CONSTRAINT appthon_assignment_judge_fk FOREIGN KEY (judge_id) REFERENCES appthon_judges(id) ON DELETE CASCADE,
    CONSTRAINT appthon_assignment_project_fk FOREIGN KEY (project_id) REFERENCES appthon_projects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judge_assignments' AND COLUMN_NAME = 'conflict_status'),
    'SELECT 1',
    'ALTER TABLE appthon_judge_assignments ADD COLUMN conflict_status ENUM(''pending'',''clear'',''recused'') NOT NULL DEFAULT ''pending'' AFTER project_id'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judge_assignments' AND COLUMN_NAME = 'conflict_note'),
    'SELECT 1',
    'ALTER TABLE appthon_judge_assignments ADD COLUMN conflict_note VARCHAR(1000) NULL AFTER conflict_status'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

SET @schema_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appthon_judge_assignments' AND COLUMN_NAME = 'conflict_updated_at'),
    'SELECT 1',
    'ALTER TABLE appthon_judge_assignments ADD COLUMN conflict_updated_at DATETIME NULL AFTER conflict_note'
);
PREPARE schema_stmt FROM @schema_ddl;
EXECUTE schema_stmt;
DEALLOCATE PREPARE schema_stmt;

CREATE TABLE IF NOT EXISTS appthon_evaluations (
    id CHAR(36) PRIMARY KEY,
    project_id CHAR(36) NOT NULL,
    judge_id CHAR(36) NOT NULL,
    social_impact TINYINT UNSIGNED NOT NULL,
    innovation TINYINT UNSIGNED NOT NULL,
    problem_solving TINYINT UNSIGNED NOT NULL,
    functional TINYINT UNSIGNED NOT NULL,
    ui_ux TINYINT UNSIGNED NOT NULL,
    technical TINYINT UNSIGNED NOT NULL,
    presentation TINYINT UNSIGNED NOT NULL,
    total SMALLINT UNSIGNED NOT NULL,
    comments VARCHAR(4000) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY appthon_evaluation_project_judge_uq (project_id, judge_id),
    CONSTRAINT appthon_evaluation_project_fk FOREIGN KEY (project_id) REFERENCES appthon_projects(id) ON DELETE CASCADE,
    CONSTRAINT appthon_evaluation_judge_fk FOREIGN KEY (judge_id) REFERENCES appthon_judges(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appthon_email_queue (
    id CHAR(36) PRIMARY KEY,
    kind VARCHAR(80) NOT NULL,
    to_email VARCHAR(255) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    status ENUM('queued','sending','sent','failed','cancelled') NOT NULL DEFAULT 'queued',
    registration_id CHAR(36) NULL,
    error_details VARCHAR(1000) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_attempt_at DATETIME NULL,
    attempt_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    sent_at DATETIME NULL,
    INDEX appthon_email_status_idx (status, created_at),
    CONSTRAINT appthon_email_registration_fk FOREIGN KEY (registration_id) REFERENCES appthon_registrations(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appthon_phase_overrides (
    id CHAR(36) PRIMARY KEY,
    phase ENUM('registration','submission') NOT NULL,
    opens_at DATETIME NULL,
    closes_at DATETIME NOT NULL,
    reason VARCHAR(1000) NOT NULL,
    created_by CHAR(36) NOT NULL,
    revoked_at DATETIME NULL,
    revoked_by CHAR(36) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX appthon_phase_override_active_idx (phase, closes_at, revoked_at),
    CONSTRAINT appthon_phase_override_creator_fk FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT appthon_phase_override_revoker_fk FOREIGN KEY (revoked_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_log (
    id CHAR(36) PRIMARY KEY,
    actor_id CHAR(36) NULL,
    actor_email VARCHAR(255) NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(80) NOT NULL,
    target_id VARCHAR(120) NULL,
    details_json LONGTEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX audit_log_created_idx (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS api_rate_limits (
    bucket_key CHAR(64) PRIMARY KEY,
    hits INT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX api_rate_limits_expiry_idx (expires_at)
) ENGINE=InnoDB;
