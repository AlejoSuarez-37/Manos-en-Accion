import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppSetting } from './entities/app-setting.entity.js';
import { decryptSettingValue, encryptSettingValue } from './settings-crypto.js';

const TEST_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');

export interface SettingStatus {
    configured: boolean;
    updatedAt: string | null;
}

export interface SetSettingOptions {
    secret?: boolean;
    updatedBy?: string | null;
}

export interface SettingEntry {
    key: string;
    value: string;
    secret?: boolean;
}

@Injectable()
export class SettingsService {
    constructor(
        @InjectRepository(AppSetting)
        private readonly settings: Repository<AppSetting>,
        private readonly config: ConfigService,
    ) { }

    async get(key: string): Promise<string | null> {
        const setting = await this.settings.findOneBy({ key });
        if (!setting) {
            return null;
        }

        return setting.isSecret
            ? decryptSettingValue(setting.value, this.encryptionKey())
            : setting.value;
    }

    async set(
        key: string,
        value: string,
        options: SetSettingOptions = {},
    ): Promise<void> {
        const isSecret = options.secret ?? false;
        const storedValue = isSecret
            ? encryptSettingValue(value, this.encryptionKey())
            : value;

        const existing = await this.settings.findOneBy({ key });
        if (existing) {
            existing.value = storedValue;
            existing.isSecret = isSecret;
            existing.updatedBy = options.updatedBy ?? null;
            await this.settings.save(existing);
            return;
        }

        const setting = this.settings.create({
            key,
            value: storedValue,
            isSecret,
            updatedBy: options.updatedBy ?? null,
        });
        await this.settings.save(setting);
    }

    async getMany(keys: readonly string[]): Promise<Record<string, string | null>> {
        const entries = await Promise.all(
            keys.map(async (key) => [key, await this.get(key)] as const),
        );

        return Object.fromEntries(entries);
    }

    async setMany(
        entries: readonly SettingEntry[],
        options: Pick<SetSettingOptions, 'updatedBy'> = {},
    ): Promise<void> {
        for (const entry of entries) {
            await this.set(entry.key, entry.value, {
                secret: entry.secret ?? false,
                updatedBy: options.updatedBy ?? null,
            });
        }
    }

    async getStatus(key: string): Promise<SettingStatus> {
        const setting = await this.settings.findOne({
            select: { key: true, updatedAt: true },
            where: { key },
        });

        return {
            configured: setting !== null,
            updatedAt: setting?.updatedAt?.toISOString() ?? null,
        };
    }

    private encryptionKey(): string {
        const key = this.config.get<string>('SETTINGS_ENCRYPTION_KEY');
        if (key) {
            return key;
        }

        if (this.config.get<string>('NODE_ENV') === 'test') {
            return TEST_ENCRYPTION_KEY;
        }

        throw new Error('SETTINGS_ENCRYPTION_KEY no está configurada');
    }
}
