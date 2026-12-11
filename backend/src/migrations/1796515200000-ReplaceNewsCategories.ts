import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReplaceNewsCategories1796515200000 implements MigrationInterface {
  name = 'ReplaceNewsCategories1796515200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "news_category_new" AS ENUM (
        'Actividades Río Luján',
        'Actividades Luchetti',
        'Voluntariado',
        'Gastronomía con Propósito',
        'Eventos',
        'Donaciones',
        'Peluquería Social'
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "news"
        ALTER COLUMN "category" TYPE "news_category_new"
        USING 'Eventos'::"news_category_new"
    `);
    await queryRunner.query(`DROP TYPE "news_category"`);
    await queryRunner.query(
      `ALTER TYPE "news_category_new" RENAME TO "news_category"`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "news_category_old" AS ENUM (
        'Institucional',
        'Actividades',
        'Voluntariado',
        'Proyectos',
        'General'
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "news"
        ALTER COLUMN "category" TYPE "news_category_old"
        USING 'General'::"news_category_old"
    `);
    await queryRunner.query(`DROP TYPE "news_category"`);
    await queryRunner.query(
      `ALTER TYPE "news_category_old" RENAME TO "news_category"`,
    );
  }
}
