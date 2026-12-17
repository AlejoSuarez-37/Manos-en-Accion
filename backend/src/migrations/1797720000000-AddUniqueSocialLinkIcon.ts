import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUniqueSocialLinkIcon1797720000000 implements MigrationInterface {
  name = 'AddUniqueSocialLinkIcon1797720000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_social_links_icon" ON "social_links" ("icon") WHERE "icon" <> 'other'`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_social_links_icon"`);
  }
}
