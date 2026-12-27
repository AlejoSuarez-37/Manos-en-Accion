import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSponsorsTable1795651200000 implements MigrationInterface {
    name = 'CreateSponsorsTable1795651200000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE sponsors (
        id CHAR(36) NOT NULL,
        name VARCHAR(255) NOT NULL,
        category ENUM('corporate_support', 'friend_organizations') NOT NULL,
        website_url VARCHAR(2048) NULL,
        image_key VARCHAR(255) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE sponsors`);
    }
}
