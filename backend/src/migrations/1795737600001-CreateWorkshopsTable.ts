import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWorkshopsTable1795737600001 implements MigrationInterface {
  name = 'CreateWorkshopsTable1795737600001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE workshops (
        id CHAR(36) NOT NULL,
        title VARCHAR(200) NOT NULL,
        description VARCHAR(2000) NOT NULL,
        image_key VARCHAR(255) NOT NULL,
        pdf_key VARCHAR(255) NULL,
        pdf_name VARCHAR(120) NULL,
        focus_area_id CHAR(36) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        CONSTRAINT FK_workshops_focus_area FOREIGN KEY (focus_area_id)
          REFERENCES focus_areas (id) ON DELETE RESTRICT
      ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE workshops`);
  }
}
