import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReplaceNewsCategories1796515200000 implements MigrationInterface {
  name = 'ReplaceNewsCategories1796515200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE news
        MODIFY COLUMN category ENUM(
          'Actividades Río Luján',
          'Actividades Luchetti',
          'Voluntariado',
          'Gastronomía con Propósito',
          'Eventos',
          'Donaciones',
          'Peluquería Social'
        ) NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE news
      SET category = 'General'
      WHERE category NOT IN ('Institucional', 'Actividades', 'Voluntariado', 'Proyectos', 'General')
    `);
    await queryRunner.query(`
      ALTER TABLE news
        MODIFY COLUMN category ENUM(
          'Institucional',
          'Actividades',
          'Voluntariado',
          'Proyectos',
          'General'
        ) NOT NULL
    `);
  }
}
