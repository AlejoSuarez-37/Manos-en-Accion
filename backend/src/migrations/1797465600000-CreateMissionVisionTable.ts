import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMissionVisionTable1797465600000 implements MigrationInterface {
    name = 'CreateMissionVisionTable1797465600000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE "mission_vision" (
        "id" smallint NOT NULL,
        "who_we_are" text NOT NULL,
        "mission" text NOT NULL,
        "vision" text NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_by" uuid,
        CONSTRAINT "PK_mission_vision" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_mission_vision_singleton" CHECK ("id" = 1),
        CONSTRAINT "FK_mission_vision_updated_by" FOREIGN KEY ("updated_by")
            REFERENCES "users"("id") ON DELETE SET NULL
    )
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "mission_vision"`);
    }
}
