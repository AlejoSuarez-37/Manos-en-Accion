import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSocialLinksTable1797640000000 implements MigrationInterface {
  name = 'CreateSocialLinksTable1797640000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "social_link_icon" AS ENUM ('youtube', 'instagram', 'facebook', 'x', 'linkedin', 'tiktok', 'whatsapp', 'web', 'other')`,
    );
    await queryRunner.query(`
    CREATE TABLE "social_links" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "position" integer NOT NULL,
        "name" character varying(120) NOT NULL,
        "url" character varying(2048) NOT NULL,
        "icon" "social_link_icon" NOT NULL DEFAULT 'other',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_social_links" PRIMARY KEY ("id")
    )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "social_links"`);
    await queryRunner.query(`DROP TYPE "social_link_icon"`);
  }
}
