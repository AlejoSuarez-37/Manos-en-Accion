import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNewsTtl1798000000000 implements MigrationInterface {
  name = 'AddNewsTtl1798000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "news_ttl" AS ENUM (
        '6_months',
        '12_months',
        'indefinite'
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "news"
        ADD COLUMN "ttl" "news_ttl" NOT NULL DEFAULT '6_months'
    `);
    await queryRunner.query(`
      ALTER TABLE "news"
        ADD COLUMN "expires_at" TIMESTAMP
    `);
    await queryRunner.query(`
      UPDATE "news"
        SET "expires_at" = "published_at" + INTERVAL '6 months'
        WHERE "expires_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_news_expires_at"
        ON "news" ("expires_at")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_news_expires_at"`);
    await queryRunner.query(`ALTER TABLE "news" DROP COLUMN "expires_at"`);
    await queryRunner.query(`ALTER TABLE "news" DROP COLUMN "ttl"`);
    await queryRunner.query(`DROP TYPE "news_ttl"`);
  }
}
