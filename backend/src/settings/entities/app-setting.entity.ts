import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('app_settings')
export class AppSetting {
    @PrimaryColumn({ type: 'varchar', length: 100 })
    key: string;

    @Column({ type: 'text' })
    value: string;

    @Column({ name: 'is_secret', type: 'boolean', default: false })
    isSecret: boolean;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt: Date;

    @Column({ name: 'updated_by', type: 'uuid', nullable: true })
    updatedBy: string | null;
}
