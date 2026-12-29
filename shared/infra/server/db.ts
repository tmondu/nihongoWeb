/* eslint-disable @typescript-eslint/no-explicit-any, no-console */
import mysql from 'mysql2/promise';

import { hashPassword } from '../../utils/auth';

import { env } from '@/shared/config/env';

let pool: mysql.Pool | null = null;
let initialized = false;

export function getDbPool(): mysql.Pool {
  if (pool) return pool;

  pool = mysql.createPool({
    host: env.db.host,
    user: env.db.user,
    password: env.db.password,
    database: env.db.name,
    port: env.db.port,
    ssl: env.db.ssl,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
  });

  if (!initialized) {
    initialized = true;
    // Chạy riêng để không phải chờ chuỗi khởi tạo bảng bên dưới
    pool
      .execute(
        'ALTER TABLE `lessons` ADD COLUMN `is_hidden` TINYINT(1) NOT NULL DEFAULT 0',
      )
      .catch(() => {
        // ignore if column already exists
      });
    pool
      .execute(
        "ALTER TABLE `lessons` ADD COLUMN `exam_term` VARCHAR(7) NOT NULL DEFAULT '2026-12'",
      )
      .catch(() => {
        // Ignore if column already exists
      });
    pool
      .execute(
        'ALTER TABLE `users` ADD COLUMN `can_access_courses` TINYINT(1) NOT NULL DEFAULT 0',
      )
      .catch(() => {
        // ignore if column already exists
      });
    (async () => {
      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`users\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`sbd\` VARCHAR(50) NULL,
          \`email\` VARCHAR(255) UNIQUE NOT NULL,
          \`password_hash\` VARCHAR(255) NOT NULL,
          \`display_name\` VARCHAR(100) NULL,
          \`name_updated_at\` TIMESTAMP NULL,
          \`is_approved\` TINYINT(1) DEFAULT 0,
          \`is_admin\` TINYINT(1) DEFAULT 0,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `sbd` VARCHAR(50) NULL AFTER `id`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `display_name` VARCHAR(100) NULL AFTER `email`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `name_updated_at` TIMESTAMP NULL AFTER `display_name`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `is_approved` TINYINT(1) DEFAULT 0 AFTER `password_hash`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `is_admin` TINYINT(1) DEFAULT 0 AFTER `is_approved`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `is_verified` TINYINT(1) DEFAULT 0 AFTER `is_admin`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `can_watch_video` TINYINT(1) DEFAULT 0 AFTER `is_verified`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          "ALTER TABLE `users` ADD COLUMN `level` VARCHAR(5) NOT NULL DEFAULT 'n5' AFTER `can_watch_video`",
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `users` ADD COLUMN `deleted_at` TIMESTAMP NULL DEFAULT NULL',
        );
      } catch {
        // Ignore if column already exists
      }

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`email_verification_codes\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`email\` VARCHAR(255) NOT NULL,
          \`code\` VARCHAR(6) NOT NULL,
          \`expires_at\` TIMESTAMP NOT NULL,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_email_code\` (\`email\`, \`code\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`password_reset_tokens\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`user_id\` INT NOT NULL,
          \`token_hash\` VARCHAR(64) NOT NULL,
          \`expires_at\` TIMESTAMP NOT NULL,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`exercises\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`title\` VARCHAR(255) NOT NULL,
          \`description\` TEXT,
          \`level\` VARCHAR(10) NOT NULL DEFAULT 'n5',
          \`time_limit\` INT NOT NULL DEFAULT 0,
          \`questions\` JSON NOT NULL,
          \`is_published\` TINYINT(1) NOT NULL DEFAULT 1,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX \`idx_exercises_level\` (\`level\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`exercise_submissions\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`exercise_id\` INT NOT NULL,
          \`user_id\` INT NOT NULL,
          \`score\` INT NOT NULL,
          \`total_questions\` INT NOT NULL,
          \`percentage\` INT NOT NULL,
          \`answers\` JSON NOT NULL,
          \`time_spent\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_submissions_exercise\` (\`exercise_id\`),
          INDEX \`idx_submissions_user\` (\`user_id\`),
          FOREIGN KEY (\`exercise_id\`) REFERENCES \`exercises\` (\`id\`) ON DELETE CASCADE,
          FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`forms\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`slug\` VARCHAR(64) NOT NULL,
          \`title\` VARCHAR(255) NOT NULL,
          \`description\` TEXT NULL,
          \`time_limit\` INT NOT NULL DEFAULT 0,
          \`is_published\` TINYINT(1) NOT NULL DEFAULT 1,
          \`is_archived\` TINYINT(1) NOT NULL DEFAULT 0,
          \`allow_multiple_attempts\` TINYINT(1) NOT NULL DEFAULT 0,
          \`show_result_after_submit\` TINYINT(1) NOT NULL DEFAULT 1,
          \`shuffle_questions\` TINYINT(1) NOT NULL DEFAULT 0,
          \`questions\` JSON NOT NULL,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY \`uk_forms_slug\` (\`slug\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`form_submissions\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`form_id\` INT NOT NULL,
          \`user_id\` INT NOT NULL,
          \`score\` INT NOT NULL,
          \`total_points\` INT NOT NULL,
          \`correct_count\` INT NOT NULL,
          \`total_questions\` INT NOT NULL,
          \`percentage\` INT NOT NULL,
          \`answers\` JSON NOT NULL,
          \`time_spent\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_form_sub_form\` (\`form_id\`),
          INDEX \`idx_form_sub_user\` (\`user_id\`),
          FOREIGN KEY (\`form_id\`) REFERENCES \`forms\` (\`id\`) ON DELETE CASCADE,
          FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`lesson_comments\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`lesson_id\` INT NOT NULL,
          \`user_id\` INT NOT NULL,
          \`parent_id\` INT NULL DEFAULT NULL,
          \`content\` TEXT NOT NULL,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_comments_lesson\` (\`lesson_id\`),
          INDEX \`idx_comments_user\` (\`user_id\`),
          INDEX \`idx_comments_parent\` (\`parent_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      try {
        await pool.execute(
          'ALTER TABLE `lesson_comments` ADD COLUMN `parent_id` INT NULL DEFAULT NULL AFTER `user_id`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE `lesson_comments` ADD INDEX `idx_comments_parent` (`parent_id`)',
        );
      } catch {
        // Ignore if index already exists
      }

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`kanji_contributions\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`kanji_char\` VARCHAR(10) NOT NULL,
          \`user_id\` INT NULL DEFAULT NULL,
          \`username\` VARCHAR(100) NOT NULL,
          \`mean\` TEXT NOT NULL,
          \`likes\` INT DEFAULT 0,
          \`dislikes\` INT DEFAULT 0,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_kanji_char\` (\`kanji_char\`),
          INDEX \`idx_kanji_user\` (\`user_id\`),
          INDEX \`idx_kanji_created\` (\`kanji_char\`, \`created_at\` DESC)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      try {
        await pool.execute(
          'ALTER TABLE `kanjis` ADD COLUMN `examples` JSON DEFAULT NULL',
        );
      } catch {
        // Ignore if column already exists
      }

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`tham_lessons\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`lesson_num\` INT UNIQUE NOT NULL,
          \`title_vi\` VARCHAR(255) NOT NULL,
          \`title_ja\` VARCHAR(255) NOT NULL,
          \`level\` VARCHAR(10) NOT NULL DEFAULT 'n5',
          \`book_vol\` INT NOT NULL DEFAULT 1,
          \`vocab_count\` INT NOT NULL DEFAULT 0,
          \`grammar_count\` INT NOT NULL DEFAULT 0,
          \`order_num\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_tham_level\` (\`level\`),
          INDEX \`idx_tham_vol\` (\`book_vol\`),
          INDEX \`idx_tham_num\` (\`lesson_num\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`tham_vocabularies\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`lesson_num\` INT NOT NULL,
          \`kanji\` VARCHAR(100) NULL,
          \`kana\` VARCHAR(100) NOT NULL,
          \`romaji\` VARCHAR(100) NOT NULL,
          \`meaning_vi\` TEXT NOT NULL,
          \`word_type\` VARCHAR(50) NULL,
          \`example_ja\` TEXT NULL,
          \`example_vi\` TEXT NULL,
          \`order_num\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_tv_lesson\` (\`lesson_num\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`tham_grammar_points\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`lesson_num\` INT NOT NULL,
          \`title\` VARCHAR(255) NOT NULL,
          \`summary_vi\` VARCHAR(255) NOT NULL,
          \`structure\` VARCHAR(255) NULL,
          \`explanation_vi\` TEXT NOT NULL,
          \`examples\` JSON NOT NULL,
          \`order_num\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX \`idx_tg_lesson\` (\`lesson_num\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      try {
        await pool.execute(
          'ALTER TABLE \`tham_vocabularies\` ADD COLUMN \`han_viet\` VARCHAR(100) NULL AFTER \`romaji\`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE \`tham_vocabularies\` ADD COLUMN \`audio_url\` VARCHAR(255) NULL AFTER \`word_type\`',
        );
      } catch {
        // Ignore if column already exists
      }

      try {
        await pool.execute(
          'ALTER TABLE \`tham_grammar_points\` ADD COLUMN \`nuance_notes\` TEXT NULL AFTER \`explanation_vi\`',
        );
      } catch {
        // Ignore if column already exists
      }

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`user_vocab_progress\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`user_id\` INT NOT NULL,
          \`vocab_id\` INT NOT NULL,
          \`is_memorized\` TINYINT(1) NOT NULL DEFAULT 0,
          \`pronounce_score\` INT DEFAULT NULL,
          \`is_starred\` TINYINT(1) NOT NULL DEFAULT 0,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY \`uk_user_vocab\` (\`user_id\`, \`vocab_id\`),
          INDEX \`idx_uvp_user\` (\`user_id\`),
          FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
          FOREIGN KEY (\`vocab_id\`) REFERENCES \`tham_vocabularies\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`user_grammar_progress\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`user_id\` INT NOT NULL,
          \`grammar_id\` INT NOT NULL,
          \`is_mastered\` TINYINT(1) NOT NULL DEFAULT 0,
          \`is_starred\` TINYINT(1) NOT NULL DEFAULT 0,
          \`user_notes\` TEXT NULL,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY \`uk_user_grammar\` (\`user_id\`, \`grammar_id\`),
          INDEX \`idx_ugp_user\` (\`user_id\`),
          FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
          FOREIGN KEY (\`grammar_id\`) REFERENCES \`tham_grammar_points\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`tham_user_progress\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`user_id\` INT NOT NULL,
          \`lesson_num\` INT NOT NULL,
          \`grammar_completed\` INT DEFAULT 0,
          \`vocab_completed\` TINYINT(1) DEFAULT 0,
          \`quiz_score\` INT DEFAULT 0,
          \`completed_at\` TIMESTAMP NULL,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY \`uniq_user_lesson\` (\`user_id\`, \`lesson_num\`),
          INDEX \`idx_tup_user\` (\`user_id\`),
          FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`lesson_video_progress\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`user_id\` INT NOT NULL,
          \`lesson_id\` INT NOT NULL,
          \`watched_seconds\` INT NOT NULL DEFAULT 0,
          \`last_position_seconds\` INT NOT NULL DEFAULT 0,
          \`duration_seconds\` INT NOT NULL DEFAULT 0,
          \`progress_percent\` INT NOT NULL DEFAULT 0,
          \`is_completed\` TINYINT(1) NOT NULL DEFAULT 0,
          \`last_watched_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY \`uniq_user_video_lesson\` (\`user_id\`, \`lesson_id\`),
          INDEX \`idx_lvp_user\` (\`user_id\`),
          INDEX \`idx_lvp_lesson\` (\`lesson_id\`),
          FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`kanji_pro_lessons\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`level\` VARCHAR(10) NOT NULL DEFAULT 'n4',
          \`lesson_num\` INT NOT NULL,
          \`title\` VARCHAR(100) NOT NULL,
          \`description\` VARCHAR(255) NULL,
          \`is_available\` TINYINT(1) NOT NULL DEFAULT 1,
          \`kanji_list\` JSON NOT NULL,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY \`uk_level_lesson\` (\`level\`, \`lesson_num\`),
          INDEX \`idx_kanji_pro_level\` (\`level\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`exam_packages\` (
          \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`level\` VARCHAR(10) NOT NULL,
          \`exam_number\` INT NOT NULL,
          \`title\` VARCHAR(255) NOT NULL,
          \`subtitle\` VARCHAR(255) NULL,
          \`author\` VARCHAR(100) NULL,
          \`total_questions\` INT NOT NULL DEFAULT 0,
          \`total_sessions\` INT NOT NULL DEFAULT 1,
          \`full_data\` JSON NULL,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY \`uk_level_exam\` (\`level\`, \`exam_number\`),
          INDEX \`idx_exam_level\` (\`level\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.execute(`
        CREATE TABLE IF NOT EXISTS \`exam_sessions\` (
          \`id\` INT AUTO_INCREMENT PRIMARY KEY,
          \`exam_id\` VARCHAR(50) NOT NULL,
          \`session_num\` INT NOT NULL,
          \`session_title\` VARCHAR(255) NOT NULL,
          \`question_range\` VARCHAR(50) NOT NULL,
          \`is_unlocked\` TINYINT(1) NOT NULL DEFAULT 0,
          \`answers_text\` TEXT NOT NULL,
          \`answers_json\` JSON NOT NULL,
          \`detail_url\` VARCHAR(255) NULL,
          \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY \`uk_exam_session\` (\`exam_id\`, \`session_num\`),
          INDEX \`idx_exam_id\` (\`exam_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      // Seed default admin account
      const [existingAdmins] = await pool.execute<any[]>(
        'SELECT id FROM users WHERE email = ?',
        ['nduc120201@gmail.com'],
      );

      if (existingAdmins.length === 0) {
        const hashedPassword = hashPassword('ptham20');
        await pool.execute(
          'INSERT INTO users (email, password_hash, is_approved, is_admin) VALUES (?, ?, 1, 1)',
          ['nduc120201@gmail.com', hashedPassword],
        );
        console.log('Seeded default admin user: nduc120201@gmail.com');
      } else {
        await pool.execute(
          'UPDATE users SET is_approved = 1, is_admin = 1 WHERE email = ?',
          ['nduc120201@gmail.com'],
        );
      }
    })().catch(err => {
      console.error('Failed to initialize users schema:', err);
      initialized = false;
    });
  }

  return pool;
}
