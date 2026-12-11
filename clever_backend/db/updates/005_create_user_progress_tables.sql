USE cleverkor_db;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS learning_style VARCHAR(64) NULL AFTER goal,
ADD COLUMN IF NOT EXISTS onboarding_completed TINYINT(1) NOT NULL DEFAULT 0 AFTER learning_style,
ADD COLUMN IF NOT EXISTS diagnostico_completed TINYINT(1) NOT NULL DEFAULT 0 AFTER onboarding_completed,
ADD COLUMN IF NOT EXISTS level INT(11) NOT NULL DEFAULT 1 AFTER diagnostico_completed,
ADD COLUMN IF NOT EXISTS level_label VARCHAR(32) NOT NULL DEFAULT 'Explorador' AFTER level,
ADD COLUMN IF NOT EXISTS xp INT(11) NOT NULL DEFAULT 0 AFTER level_label,
ADD COLUMN IF NOT EXISTS xp_to_next INT(11) NOT NULL DEFAULT 500 AFTER xp,
ADD COLUMN IF NOT EXISTS coins INT(11) NOT NULL DEFAULT 100 AFTER xp_to_next,
ADD COLUMN IF NOT EXISTS streak INT(11) NOT NULL DEFAULT 1 AFTER coins,
ADD COLUMN IF NOT EXISTS last_active_date DATE NULL AFTER streak;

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
