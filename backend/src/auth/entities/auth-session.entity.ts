import { Column, Entity, Index, PrimaryColumn } from "typeorm";
import type { MfaState } from '@nestjs/authentication';

@Entity('auth_sessions')
export class AuthSession {
    @PrimaryColumn({ type: 'varchar', length: 64 })
    id: string;

    @Index('IDX_auth_sessions_user_id')
    @Column({ name: 'user_id', type: 'varchar', length: 255 })
    userId: string;

    @Column({ name: 'created_at', type: 'datetime' })
    createdAt: Date;

    @Column({ name: 'expires_at', type: 'datetime' })
    expiresAt: Date;

    @Column({ name: 'last_active_at', type: 'datetime' })
    lastActiveAt: Date;

    @Column({ name: 'mfa', type: 'json', nullable: true })
    mfa?: MfaState;

    @Column({ name: 'metadata', type: 'json', nullable: true })
    metadata?: Record<string, unknown>;
}