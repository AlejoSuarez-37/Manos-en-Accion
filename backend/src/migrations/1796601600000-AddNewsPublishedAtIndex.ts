import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNewsPublishedAtIndex1796601600000 implements MigrationInterface {
  name = 'AddNewsPublishedAtIndex1796601600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE INDEX "IDX_news_published_at"
        ON "news" ("published_at")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_news_published_at"`);
  }
}
