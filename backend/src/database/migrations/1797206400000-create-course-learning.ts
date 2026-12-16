import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCourseLearning1797206400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS course_enrollments (
        id varchar(36) NOT NULL,
        user_id varchar(36) NOT NULL,
        course_id varchar(36) NOT NULL,
        status enum('in_progress','completed') NOT NULL DEFAULT 'in_progress',
        last_lesson_id varchar(36) NULL,
        started_at datetime NOT NULL,
        last_accessed_at datetime NOT NULL,
        completed_at datetime NULL,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_course_enrollments_user_course (user_id, course_id),
        KEY ix_course_enrollments_course_status (course_id, status),
        CONSTRAINT fk_course_enrollments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_course_enrollments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS course_assessments (
        id varchar(36) NOT NULL,
        course_id varchar(36) NOT NULL,
        lesson_id varchar(36) NULL,
        scope enum('lesson','final') NOT NULL,
        scope_key varchar(50) NOT NULL,
        title varchar(200) NOT NULL,
        passing_score tinyint unsigned NOT NULL DEFAULT 70,
        max_attempts smallint unsigned NULL,
        is_published tinyint(1) NOT NULL DEFAULT 1,
        version int unsigned NOT NULL DEFAULT 1,
        questions json NOT NULL,
        created_by varchar(36) NOT NULL,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_course_assessments_scope (course_id, scope_key),
        KEY ix_course_assessments_lesson (lesson_id),
        CONSTRAINT fk_course_assessments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
        CONSTRAINT fk_course_assessments_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
        CONSTRAINT fk_course_assessments_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS course_assessment_attempts (
        id varchar(36) NOT NULL,
        user_id varchar(36) NOT NULL,
        assessment_id varchar(36) NOT NULL,
        attempt_number smallint unsigned NOT NULL,
        assessment_version int unsigned NOT NULL,
        score_percent tinyint unsigned NOT NULL,
        passed tinyint(1) NOT NULL,
        answers json NOT NULL,
        submitted_at datetime NOT NULL,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_course_assessment_attempt_number (user_id, assessment_id, attempt_number),
        KEY ix_course_assessment_attempt_lookup (user_id, assessment_id),
        CONSTRAINT fk_course_assessment_attempt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_course_assessment_attempt_assessment FOREIGN KEY (assessment_id) REFERENCES course_assessments(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS course_certificates (
        id varchar(36) NOT NULL,
        verification_code varchar(36) NOT NULL,
        certificate_number varchar(32) NOT NULL,
        user_id varchar(36) NOT NULL,
        course_id varchar(36) NOT NULL,
        student_name varchar(120) NOT NULL,
        course_title varchar(200) NOT NULL,
        instructor_name varchar(150) NOT NULL,
        issued_at datetime NOT NULL,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_course_certificates_verification_code (verification_code),
        UNIQUE KEY uq_course_certificates_number (certificate_number),
        UNIQUE KEY uq_course_certificates_user_course (user_id, course_id),
        CONSTRAINT fk_course_certificates_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_course_certificates_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS course_certificates');
    await queryRunner.query('DROP TABLE IF EXISTS course_assessment_attempts');
    await queryRunner.query('DROP TABLE IF EXISTS course_assessments');
    await queryRunner.query('DROP TABLE IF EXISTS course_enrollments');
  }
}
