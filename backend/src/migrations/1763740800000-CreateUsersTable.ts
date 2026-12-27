import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsersTable1763740800000 implements MigrationInterface {
  name = 'CreateUsersTable1763740800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id CHAR(36) NOT NULL,
        email VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('editor', 'admin') NOT NULL DEFAULT 'editor',
        PRIMARY KEY (id),
        UNIQUE KEY UQ_users_email (email)
      ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE users`);
  }
}
