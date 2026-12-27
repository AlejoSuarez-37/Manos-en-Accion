import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateNewsTables1795824000000 implements MigrationInterface {
  name = 'CreateNewsTables1795824000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE news (
        id CHAR(36) NOT NULL,
        title VARCHAR(200) NOT NULL,
        subtitle VARCHAR(300) NULL,
        body_html MEDIUMTEXT NOT NULL,
        published_at DATETIME(6) NOT NULL,
        category ENUM('Institucional', 'Actividades', 'Voluntariado', 'Proyectos', 'General') NOT NULL,
        image_key VARCHAR(255) NOT NULL,
        author_id CHAR(36) NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        CONSTRAINT FK_news_author FOREIGN KEY (author_id)
          REFERENCES users (id) ON DELETE SET NULL
      ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE INDEX IDX_news_category_published_at
        ON news (category, published_at)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE news`);
  }
}
