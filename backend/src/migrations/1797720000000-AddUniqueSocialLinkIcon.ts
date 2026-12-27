import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUniqueSocialLinkIcon1797720000000 implements MigrationInterface {
  name = 'AddUniqueSocialLinkIcon1797720000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE social_links
        ADD COLUMN icon_unique VARCHAR(20)
          GENERATED ALWAYS AS (
            CASE WHEN icon = 'other' THEN NULL ELSE icon END
          ) STORED
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX UQ_social_links_icon ON social_links (icon_unique)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX UQ_social_links_icon ON social_links`);
    await queryRunner.query(`ALTER TABLE social_links DROP COLUMN icon_unique`);
  }
}
