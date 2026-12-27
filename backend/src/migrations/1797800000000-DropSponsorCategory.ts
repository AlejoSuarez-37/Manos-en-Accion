import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropSponsorCategory1797800000000 implements MigrationInterface {
    name = 'DropSponsorCategory1797800000000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `UPDATE sponsors SET category = 'corporate_support' WHERE category = 'friend_organizations'`,
        );
        await queryRunner.query(`ALTER TABLE sponsors DROP COLUMN category`);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE sponsors ADD COLUMN category ENUM('corporate_support', 'friend_organizations') NOT NULL DEFAULT 'corporate_support'`,
        );
    }
}
