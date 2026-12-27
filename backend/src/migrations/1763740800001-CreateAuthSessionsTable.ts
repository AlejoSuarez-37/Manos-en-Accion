import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthSessionsTable1763740800001
    implements MigrationInterface {
    name = 'CreateAuthSessionsTable1763740800001';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE auth_sessions (
        id VARCHAR(64) NOT NULL,
        user_id VARCHAR(255) NOT NULL,
        created_at DATETIME(6) NOT NULL,
        expires_at DATETIME(6) NOT NULL,
        last_active_at DATETIME(6) NOT NULL,
        mfa JSON NULL,
        metadata JSON NULL,
        PRIMARY KEY (id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        await queryRunner.query(
            `CREATE INDEX IDX_auth_sessions_user_id ON auth_sessions (user_id)`,
        );
        await queryRunner.query(
            `CREATE INDEX IDX_auth_sessions_expires_at ON auth_sessions (expires_at)`,
        );
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IDX_auth_sessions_expires_at ON auth_sessions`);
        await queryRunner.query(`DROP INDEX IDX_auth_sessions_user_id ON auth_sessions`);
        await queryRunner.query(`DROP TABLE auth_sessions`);
    }
}
