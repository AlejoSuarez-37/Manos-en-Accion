import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPositionToTeamFocusAreasWorkshops1795910400000
  implements MigrationInterface
{
  name = 'AddPositionToTeamFocusAreasWorkshops1795910400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "team_members" ADD "position" integer`);
    await queryRunner.query(`
      WITH "ranked" AS (
        SELECT "id", ROW_NUMBER() OVER (ORDER BY "created_at" DESC, "id") AS "position"
        FROM "team_members"
      )
      UPDATE "team_members" AS "member"
      SET "position" = "ranked"."position"
      FROM "ranked"
      WHERE "member"."id" = "ranked"."id"
    `);
    await queryRunner.query(
      `ALTER TABLE "team_members" ALTER COLUMN "position" SET NOT NULL`,
    );

    await queryRunner.query(`ALTER TABLE "focus_areas" ADD "position" integer`);
    await queryRunner.query(`
      WITH "ranked" AS (
        SELECT "id", ROW_NUMBER() OVER (ORDER BY "name" ASC, "id") AS "position"
        FROM "focus_areas"
      )
      UPDATE "focus_areas" AS "area"
      SET "position" = "ranked"."position"
      FROM "ranked"
      WHERE "area"."id" = "ranked"."id"
    `);
    await queryRunner.query(
      `ALTER TABLE "focus_areas" ALTER COLUMN "position" SET NOT NULL`,
    );

    await queryRunner.query(`ALTER TABLE "workshops" ADD "position" integer`);
    await queryRunner.query(`
      WITH "ranked" AS (
        SELECT
          "id",
          ROW_NUMBER() OVER (
            PARTITION BY "focus_area_id" ORDER BY "created_at" DESC, "id"
          ) AS "position"
        FROM "workshops"
      )
      UPDATE "workshops" AS "workshop"
      SET "position" = "ranked"."position"
      FROM "ranked"
      WHERE "workshop"."id" = "ranked"."id"
    `);
    await queryRunner.query(
      `ALTER TABLE "workshops" ALTER COLUMN "position" SET NOT NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "workshops" DROP COLUMN "position"`);
    await queryRunner.query(`ALTER TABLE "focus_areas" DROP COLUMN "position"`);
    await queryRunner.query(`ALTER TABLE "team_members" DROP COLUMN "position"`);
  }
}
