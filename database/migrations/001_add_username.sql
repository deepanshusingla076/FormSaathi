USE formsaathi;

ALTER TABLE users
    ADD COLUMN username VARCHAR(40) NULL AFTER id;

UPDATE users
SET username = CONCAT('user_', id)
WHERE username IS NULL;

ALTER TABLE users
    MODIFY username VARCHAR(40) NOT NULL;

ALTER TABLE users
    ADD UNIQUE KEY uq_users_username (username);
