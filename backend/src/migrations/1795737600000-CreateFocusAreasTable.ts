import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFocusAreasTable1795737600000 implements MigrationInterface {
  name = 'CreateFocusAreasTable1795737600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE focus_areas (
        id CHAR(36) NOT NULL,
        name VARCHAR(120) NOT NULL,
        description VARCHAR(1000) NULL,
        image_key VARCHAR(255) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE focus_areas`);
  }
}
