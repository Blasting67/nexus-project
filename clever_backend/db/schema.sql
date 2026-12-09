CREATE DATABASE IF NOT EXISTS `cleverkor_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `cleverkor_db`;

CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(64) PRIMARY KEY,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    username VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(191) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'user',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    avatar VARCHAR(255) NULL,
    cover VARCHAR(255) NULL,
    bio TEXT NULL,
    goal VARCHAR(255) NULL,
    featured_achievement VARCHAR(64) NULL,
    theme VARCHAR(32) NOT NULL DEFAULT 'default',
    accent_color VARCHAR(9) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_username (username),
    INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_customizations (
    user_id INT(11) NOT NULL PRIMARY KEY,
    banner_style VARCHAR(32) NOT NULL DEFAULT 'guilloche',
    banner_color_a VARCHAR(9) NULL DEFAULT NULL,
    banner_color_b VARCHAR(9) NULL DEFAULT NULL,
    banner_speed DECIMAL(3,2) NOT NULL DEFAULT 1.00,
    frame_style VARCHAR(32) NOT NULL DEFAULT 'solid',
    frame_color VARCHAR(9) NULL DEFAULT NULL,
    avatar_shape VARCHAR(24) NOT NULL DEFAULT 'circle',
    show_level_ring TINYINT(1) NOT NULL DEFAULT 1,
    status_text VARCHAR(60) NULL DEFAULT NULL,
    status_icon VARCHAR(64) NOT NULL DEFAULT 'fa-solid fa-book-open',
    profile_layout VARCHAR(32) NOT NULL DEFAULT 'credential',
    nav_style VARCHAR(32) NOT NULL DEFAULT 'bill',
    learn_world VARCHAR(32) NOT NULL DEFAULT 'city',
    density VARCHAR(24) NOT NULL DEFAULT 'comfortable',
    glow TINYINT(1) NOT NULL DEFAULT 1,
    tilt TINYINT(1) NOT NULL DEFAULT 1,
    show_streak_calendar TINYINT(1) NOT NULL DEFAULT 0,
    show_level_journey TINYINT(1) NOT NULL DEFAULT 0,
    home_greeting VARCHAR(24) NOT NULL DEFAULT 'continue',
    home_greeting_text VARCHAR(48) NULL DEFAULT NULL,
    home_lesson_bg VARCHAR(24) NOT NULL DEFAULT 'bill',
    home_sidebar_left TINYINT(1) NOT NULL DEFAULT 0,
    home_mascot TINYINT(1) NOT NULL DEFAULT 1,
    home_credential_cover TINYINT(1) NOT NULL DEFAULT 0,
    home_compact TINYINT(1) NOT NULL DEFAULT 0,
    home_layout_config LONGTEXT NULL DEFAULT NULL,
    widgets_config LONGTEXT NULL DEFAULT NULL,
    public_profile_config LONGTEXT NULL DEFAULT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_customizations_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_owned_items (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    item_key VARCHAR(64) NOT NULL,
    unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_owned_items (user_id, item_key),
    INDEX idx_user_owned_items_user_id (user_id),
    CONSTRAINT fk_user_owned_items_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;