import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthEmailChallenges1797379200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS auth_email_challenges (
        id varchar(36) NOT NULL,
        email varchar(190) NOT NULL,
        purpose enum('registration','login') NOT NULL,
        code_hash char(64) NOT NULL,
        full_name varchar(120) NULL,
        phone varchar(20) NULL,
        expires_at datetime NOT NULL,
        sent_at datetime NOT NULL,
        attempts tinyint unsigned NOT NULL DEFAULT 0,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_auth_email_challenge_email_purpose (email, purpose),
        KEY ix_auth_email_challenge_expires_at (expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS auth_email_challenges');
  }
}
