import { Injectable } from '@nestjs/common';
import {
    AuthenticationStorage,
    type SessionRecord,
    type SessionStore,
} from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import {
    LessThan,
    QueryFailedError,
    Repository,
    type QueryDeepPartialEntity,
} from 'typeorm';
import { AuthSession } from '../entities/auth-session.entity.js';

@Injectable()
export class AuthSessionStore implements SessionStore {
    constructor(
        @InjectRepository(AuthSession)
        private readonly repo: Repository<AuthSession>,
        storage: AuthenticationStorage,
    ) {
        storage.registerSource({ sessions: this });
    }

    async getSession(id: string): Promise<SessionRecord | undefined> {
        const row = await this.repo.findOne({ where: { id } });
        return row ? toRecord(row) : undefined;
    }


    async createSession(record: SessionRecord): Promise<void> {
        await this.deleteExpiredBefore(record.createdAt);
        await this.repo.insert(toRow(record) as QueryDeepPartialEntity<AuthSession>);
    }

    private async deleteExpiredBefore(date: Date): Promise<void> {
        const maxAttempts = 3;
        for (let attempt = 1; ; attempt++) {
            try {
                await this.repo.delete({ expiresAt: LessThan(date) });
                return;
            } catch (error) {
                if (!isDeadlock(error) || attempt >= maxAttempts) {
                    throw error;
                }
                await new Promise((resolve) => setTimeout(resolve, attempt * 25));
            }
        }
    }

    async touchSession(id: string, lastActiveAt: Date): Promise<void> {
        await this.repo.update(
            { id, lastActiveAt: LessThan(lastActiveAt) },
            { lastActiveAt } as QueryDeepPartialEntity<AuthSession>,
        );
    }

    async deleteSession(id: string): Promise<boolean> {
        const result = await this.repo.delete({ id });
        return (result.affected ?? 0) > 0;
    }

    async listUserSessions(userId: string): Promise<SessionRecord[]> {
        const rows = await this.repo.find({ where: { userId } });
        return rows.map(toRecord);
    }

    async deleteUserSessions(userId: string): Promise<void> {
        await this.repo.delete({ userId });
    }
}

const isDeadlock = (error: unknown): boolean => {
    if (!(error instanceof QueryFailedError)) {
        return false;
    }
    const driverError = error.driverError as
        | { code?: string; errno?: number; sqlState?: string }
        | undefined;
    return (
        driverError?.errno === 1213 ||
        driverError?.code === 'ER_LOCK_DEADLOCK' ||
        driverError?.sqlState === '40001'
    );
};

const toRecord = (row: AuthSession): SessionRecord => ({
    id: row.id,
    userId: row.userId,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    lastActiveAt: row.lastActiveAt,
    ...(row.mfa ? { mfa: row.mfa } : {}),
    ...(row.metadata ? { metadata: row.metadata } : {}),
});

const toRow = (record: SessionRecord): Partial<AuthSession> => ({
    id: record.id,
    userId: record.userId,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    lastActiveAt: record.lastActiveAt,
    mfa: record.mfa,
    metadata: record.metadata,
});