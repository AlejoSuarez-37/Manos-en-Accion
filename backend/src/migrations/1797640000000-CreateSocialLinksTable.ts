import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSocialLinksTable1797640000000 implements MigrationInterface {
  name = 'CreateSocialLinksTable1797640000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
    CREATE TABLE social_links (
        id CHAR(36) NOT NULL,
        position INT NOT NULL,
        name VARCHAR(120) NOT NULL,
        url VARCHAR(2048) NOT NULL,
        icon ENUM('youtube', 'instagram', 'facebook', 'x', 'linkedin', 'tiktok', 'whatsapp', 'web', 'other') NOT NULL DEFAULT 'other',
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE social_links`);
  }
}
