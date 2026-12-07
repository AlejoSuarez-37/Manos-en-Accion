import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAppSettingsTable1796428800000 implements MigrationInterface {
    name = 'CreateAppSettingsTable1796428800000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE "app_settings" (
        "key" character varying(100) NOT NULL,
        "value" text NOT NULL,
        "is_secret" boolean NOT NULL DEFAULT false,
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_by" uuid,
        CONSTRAINT "PK_app_settings" PRIMARY KEY ("key"),
        CONSTRAINT "FK_app_settings_updated_by" FOREIGN KEY ("updated_by")
            REFERENCES "users"("id") ON DELETE SET NULL
    )
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "app_settings"`);
    }
}
