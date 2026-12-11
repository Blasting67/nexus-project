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
    learning_style VARCHAR(64) NULL,
    onboarding_completed TINYINT(1) NOT NULL DEFAULT 0,
    diagnostico_completed TINYINT(1) NOT NULL DEFAULT 0,
    level INT(11) NOT NULL DEFAULT 1,
    level_label VARCHAR(32) NOT NULL DEFAULT 'Explorador',
    xp INT(11) NOT NULL DEFAULT 0,
    xp_to_next INT(11) NOT NULL DEFAULT 500,
    coins INT(11) NOT NULL DEFAULT 100,
    streak INT(11) NOT NULL DEFAULT 1,
    last_active_date DATE NULL,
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

CREATE TABLE IF NOT EXISTS user_progress (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    category_id VARCHAR(32) NOT NULL,
    module_index INT(11) NOT NULL,
    score INT(11) NULL DEFAULT NULL,
    clarity_rating TINYINT(4) NULL DEFAULT NULL,
    next_step_choice VARCHAR(120) NULL DEFAULT NULL,
    practice_notes TEXT NULL DEFAULT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_progress_module (user_id, category_id, module_index),
    INDEX idx_user_progress_user_id (user_id),
    CONSTRAINT fk_user_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_lesson_checkpoints (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    lesson_id VARCHAR(32) NOT NULL,
    current_step INT(11) NOT NULL DEFAULT 0,
    furthest_step INT(11) NOT NULL DEFAULT 0,
    total_steps INT(11) NOT NULL DEFAULT 0,
    completed_checks LONGTEXT NULL DEFAULT NULL,
    plan_state LONGTEXT NULL DEFAULT NULL,
    self_check_state LONGTEXT NULL DEFAULT NULL,
    is_completed TINYINT(1) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_lesson_checkpoint (user_id, lesson_id),
    INDEX idx_user_lesson_checkpoints_user_id (user_id),
    CONSTRAINT fk_user_lesson_checkpoints_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_quiz_progress (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    scope ENUM('lesson', 'topic') NOT NULL,
    record_key VARCHAR(32) NOT NULL,
    attempts INT(11) NOT NULL DEFAULT 0,
    best_score INT(11) NOT NULL DEFAULT 0,
    last_score INT(11) NOT NULL DEFAULT 0,
    total_questions INT(11) NOT NULL DEFAULT 0,
    passed TINYINT(1) NOT NULL DEFAULT 0,
    missed_questions LONGTEXT NULL DEFAULT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_quiz_progress (user_id, scope, record_key),
    INDEX idx_user_quiz_progress_user_id (user_id),
    CONSTRAINT fk_user_quiz_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_activity_logs (
    id BIGINT(20) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_activity_logs_user_id (user_id),
    CONSTRAINT fk_user_activity_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_tokens (
    id BIGINT(20) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    token_hash VARCHAR(191) NOT NULL UNIQUE,
    token_type ENUM('ACCESS', 'REFRESH', 'RESET') NOT NULL DEFAULT 'ACCESS',
    expires_at DATETIME NOT NULL,
    revoked_at DATETIME NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_tokens_user_id (user_id),
    CONSTRAINT fk_user_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_interests (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    category_id VARCHAR(32) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_interests (user_id, category_id),
    INDEX idx_user_interests_user_id (user_id),
    CONSTRAINT fk_user_interests_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_diagnostics (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    category_id VARCHAR(32) NOT NULL,
    knowledge_score INT(11) NOT NULL DEFAULT 0,
    analytical_score INT(11) NOT NULL DEFAULT 0,
    decision_score INT(11) NOT NULL DEFAULT 0,
    level_assigned ENUM('Principiante', 'Intermedio', 'Avanzado') NOT NULL DEFAULT 'Principiante',
    details_json LONGTEXT NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_diagnostics_user_id (user_id),
    CONSTRAINT fk_user_diagnostics_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_tutorial_progress (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT(11) NOT NULL,
    page_key VARCHAR(32) NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_tutorial_progress (user_id, page_key),
    INDEX idx_user_tutorial_progress_user_id (user_id),
    CONSTRAINT fk_user_tutorial_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;