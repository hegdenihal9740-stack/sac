CREATE TABLE IF NOT EXISTS sac_event_likes (
    user_id CHAR(36) NOT NULL,
    event_slug VARCHAR(120) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, event_slug),
    INDEX sac_event_likes_slug_idx (event_slug),
    CONSTRAINT sac_event_likes_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
