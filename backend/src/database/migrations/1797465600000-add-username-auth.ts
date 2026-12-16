import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUsernameAuth1797465600000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users MODIFY email varchar(190) NULL');
    await queryRunner.query('ALTER TABLE users ADD username varchar(50) NULL AFTER email');
    await queryRunner.query('CREATE UNIQUE INDEX uq_users_username ON users (username)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX uq_users_username ON users');
    await queryRunner.query(`
      UPDATE users
      SET email = CONCAT(username, '@accounts.saministry.invalid')
      WHERE email IS NULL AND username IS NOT NULL
    `);
    await queryRunner.query('ALTER TABLE users MODIFY email varchar(190) NOT NULL');
    await queryRunner.query('ALTER TABLE users DROP COLUMN username');
  }
}
