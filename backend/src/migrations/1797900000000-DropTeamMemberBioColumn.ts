import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropTeamMemberBioColumn1797900000000
  implements MigrationInterface
{
  name = 'DropTeamMemberBioColumn1797900000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team_members" DROP COLUMN "bio"`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "team_members" ADD "bio" character varying`,
    );
  }
}
