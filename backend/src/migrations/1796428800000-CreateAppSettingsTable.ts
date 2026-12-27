import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAppSettingsTable1796428800000 implements MigrationInterface {
    name = 'CreateAppSettingsTable1796428800000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE app_settings (
        \`key\` VARCHAR(100) NOT NULL,
        value TEXT NOT NULL,
        is_secret TINYINT(1) NOT NULL DEFAULT 0,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by CHAR(36) NULL,
        PRIMARY KEY (\`key\`),
        CONSTRAINT FK_app_settings_updated_by FOREIGN KEY (updated_by)
            REFERENCES users (id) ON DELETE SET NULL
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE app_settings`);
    }
}
