-- Users are identified by google_sub (Google's permanent ID), not by email.
CREATE TABLE IF NOT EXISTS users (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  google_sub VARCHAR(255) NOT NULL UNIQUE,
  email      VARCHAR(255) NOT NULL,
  name       VARCHAR(255) NULL,
  picture    VARCHAR(2048) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
