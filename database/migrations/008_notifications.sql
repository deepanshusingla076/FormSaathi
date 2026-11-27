-- FormSaathi Migration 008: Persistent Notifications & Deadline Reminders
-- Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
USE formsaathi;

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    application_id BIGINT NULL,
    type ENUM('DEADLINE_REMINDER', 'GAP_ALERT', 'SYSTEM') NOT NULL DEFAULT 'DEADLINE_REMINDER',
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    due_date DATE NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_notifications_application
        FOREIGN KEY (application_id) REFERENCES applications(id)
        ON DELETE CASCADE,
    INDEX idx_notifications_user_read (user_id, is_read, created_at)
);
