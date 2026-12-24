-- CS385FZ Group 19 - PrepPulse MySQL 8 Reference Schema
CREATE DATABASE IF NOT EXISTS preppulse
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE preppulse;

CREATE TABLE IF NOT EXISTS users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    target_role   VARCHAR(40)  NOT NULL DEFAULT 'SOFTWARE_ENGINEERING',
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS questions (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_category VARCHAR(40)  NOT NULL,
    difficulty    VARCHAR(20)  NOT NULL DEFAULT 'MEDIUM',
    title         VARCHAR(160) NOT NULL,
    prompt        TEXT         NOT NULL,
    star_hints    TEXT         NOT NULL,
    created_by    BIGINT       NULL,
    is_custom     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_questions_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_questions_role (role_category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS practice_sessions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT       NOT NULL,
    question_id     BIGINT       NOT NULL,
    audio_path      VARCHAR(255) NULL,
    duration_sec    INT          NOT NULL DEFAULT 0,
    star_notes      TEXT         NULL,
    self_star       INT          NULL,
    self_clarity    INT          NULL,
    self_tech       INT          NULL,
    self_relevance  INT          NULL,
    self_reflection TEXT         NULL,
    is_public       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sessions_user     FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
    CONSTRAINT fk_sessions_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
    INDEX idx_sessions_user (user_id),
    INDEX idx_sessions_public (is_public, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS peer_feedback (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id      BIGINT   NOT NULL,
    reviewer_id     BIGINT   NOT NULL,
    star_score      INT      NOT NULL,
    clarity_score   INT      NOT NULL,
    tech_score      INT      NOT NULL,
    relevance_score INT      NOT NULL,
    comment         TEXT     NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feedback_session  FOREIGN KEY (session_id)  REFERENCES practice_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)             ON DELETE CASCADE,
    INDEX idx_feedback_session (session_id)
) ENGINE=InnoDB;
