import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPositionToTeamFocusAreasWorkshops1795910400000
  implements MigrationInterface
{
  name = 'AddPositionToTeamFocusAreasWorkshops1795910400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE team_members ADD position INT NULL`);
    await queryRunner.query(`
      UPDATE team_members m
      JOIN (
        SELECT id, ROW_NUMBER() OVER (ORDER BY created_at DESC, id) AS position
        FROM team_members
      ) r ON m.id = r.id
      SET m.position = r.position
    `);
    await queryRunner.query(
      `ALTER TABLE team_members MODIFY COLUMN position INT NOT NULL`,
    );

    await queryRunner.query(`ALTER TABLE focus_areas ADD position INT NULL`);
    await queryRunner.query(`
      UPDATE focus_areas f
      JOIN (
        SELECT id, ROW_NUMBER() OVER (ORDER BY name ASC, id) AS position
        FROM focus_areas
      ) r ON f.id = r.id
      SET f.position = r.position
    `);
    await queryRunner.query(
      `ALTER TABLE focus_areas MODIFY COLUMN position INT NOT NULL`,
    );

    await queryRunner.query(`ALTER TABLE workshops ADD position INT NULL`);
    await queryRunner.query(`
      UPDATE workshops w
      JOIN (
        SELECT
          id,
          ROW_NUMBER() OVER (
            PARTITION BY focus_area_id ORDER BY created_at DESC, id
          ) AS position
        FROM workshops
      ) r ON w.id = r.id
      SET w.position = r.position
    `);
    await queryRunner.query(
      `ALTER TABLE workshops MODIFY COLUMN position INT NOT NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE workshops DROP COLUMN position`);
    await queryRunner.query(`ALTER TABLE focus_areas DROP COLUMN position`);
    await queryRunner.query(`ALTER TABLE team_members DROP COLUMN position`);
  }
}
