import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBannersTable1795737600000 implements MigrationInterface {
    name = 'CreateBannersTable1795737600000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE banners (
        id CHAR(36) NOT NULL,
        position INT NOT NULL,
        image_key VARCHAR(255) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE banners`);
    }
}
