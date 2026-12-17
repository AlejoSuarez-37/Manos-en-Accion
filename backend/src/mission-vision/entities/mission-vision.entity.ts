import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryColumn,
    UpdateDateColumn,
} from 'typeorm';

export const MISSION_VISION_ID = 1;

@Entity('mission_vision')
export class MissionVision {
    @PrimaryColumn({ type: 'smallint' })
    id: number;

    @Column({ name: 'who_we_are', type: 'text' })
    whoWeAre: string;

    @Column({ type: 'text' })
    mission: string;

    @Column({ type: 'text' })
    vision: string;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt: Date;

    @Column({ name: 'updated_by', type: 'uuid', nullable: true })
    updatedBy: string | null;
}

export interface PublicMissionVision {
    whoWeAre: string | null;
    mission: string | null;
    vision: string | null;
    updatedAt: string | null;
}
