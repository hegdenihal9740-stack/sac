ALTER TABLE user_roles
    MODIFY COLUMN role ENUM('member', 'organizer', 'admin', 'judge', 'verified_organizer') NOT NULL;
