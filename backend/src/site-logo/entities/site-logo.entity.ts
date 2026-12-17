import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryColumn,
    UpdateDateColumn,
} from 'typeorm';

export const SITE_LOGO_ID = 1;

@Entity('site_logo')
export class SiteLogo {
    @PrimaryColumn({ type: 'smallint' })
    id: number;

    @Column({ name: 'image_key' })
    imageKey: string;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt: Date;

    @Column({ name: 'updated_by', type: 'uuid', nullable: true })
    updatedBy: string | null;
}

export interface PublicSiteLogo {
    imageUrl: string | null;
    updatedAt: string | null;
}
