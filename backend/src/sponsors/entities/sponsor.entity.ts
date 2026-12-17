import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';

@Entity('sponsors')
export class Sponsor {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    name: string;

    @Column({ name: 'website_url', type: 'varchar', length: 2048, nullable: true })
    websiteUrl?: string | null;

    @Column({ name: 'image_key' })
    imageKey: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}

export interface PublicSponsor {
    id: string;
    name: string;
    websiteUrl: string | null;
    imageUrl: string;
}
