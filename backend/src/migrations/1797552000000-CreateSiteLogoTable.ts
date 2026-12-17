import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSiteLogoTable1797552000000 implements MigrationInterface {
    name = 'CreateSiteLogoTable1797552000000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE "site_logo" (
        "id" smallint NOT NULL,
        "image_key" character varying NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_by" uuid,
        CONSTRAINT "PK_site_logo" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_site_logo_singleton" CHECK ("id" = 1),
        CONSTRAINT "FK_site_logo_updated_by" FOREIGN KEY ("updated_by")
            REFERENCES "users"("id") ON DELETE SET NULL
    )
    `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "site_logo"`);
    }
}
