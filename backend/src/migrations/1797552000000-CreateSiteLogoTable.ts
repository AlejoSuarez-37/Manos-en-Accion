import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSiteLogoTable1797552000000 implements MigrationInterface {
    name = 'CreateSiteLogoTable1797552000000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE site_logo (
        id SMALLINT NOT NULL,
        image_key VARCHAR(255) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by CHAR(36) NULL,
        PRIMARY KEY (id),
        CONSTRAINT CHK_site_logo_singleton CHECK (id = 1),
        CONSTRAINT FK_site_logo_updated_by FOREIGN KEY (updated_by)
            REFERENCES users (id) ON DELETE SET NULL
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE site_logo`);
    }
}
