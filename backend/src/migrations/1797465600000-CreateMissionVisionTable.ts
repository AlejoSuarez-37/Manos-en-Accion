import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMissionVisionTable1797465600000 implements MigrationInterface {
    name = 'CreateMissionVisionTable1797465600000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE mission_vision (
        id SMALLINT NOT NULL,
        who_we_are TEXT NOT NULL,
        mission TEXT NOT NULL,
        vision TEXT NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by CHAR(36) NULL,
        PRIMARY KEY (id),
        CONSTRAINT CHK_mission_vision_singleton CHECK (id = 1),
        CONSTRAINT FK_mission_vision_updated_by FOREIGN KEY (updated_by)
            REFERENCES users (id) ON DELETE SET NULL
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE mission_vision`);
    }
}
