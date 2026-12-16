import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ConfigService } from '@nestjs/config';
import { AdminPolicy } from '../authorization/admin.policy.js';
import { ApiGetAdminSettings } from './decorators/settings-swagger.decorator.js';
import { SETTING_KEYS } from './settings.keys.js';
import {
    mapTransferSettings,
    TRANSFER_SETTING_KEY_LIST,
    toNullable,
    type DonationTransferSettings,
} from './settings.mapper.js';
import { SettingsService, type SettingStatus } from './settings.service.js';

interface AdminSettings {
    contact: {
        corporateEmail: string | null;
        volunteerEmail: string | null;
        donationEmail: string | null;
    };
    whatsappPhone: string | null;
    donations: {
        mercadoPago: SettingStatus & {
            source: 'database' | 'environment' | null;
        };
        transfer: DonationTransferSettings;
    };
}

@Controller('api/settings/admin')
export class AdminSettingsController {
    constructor(
        private readonly settings: SettingsService,
        private readonly config: ConfigService,
    ) { }

    @Get()
    @ApiGetAdminSettings()
    @Can(AdminPolicy, 'manageSiteSettings')
    async getAdminSettings(): Promise<AdminSettings> {
        const values = await this.settings.getMany([
            SETTING_KEYS.corporateContactEmail,
            SETTING_KEYS.volunteerContactEmail,
            SETTING_KEYS.donationContactEmail,
            SETTING_KEYS.whatsappPhone,
            ...TRANSFER_SETTING_KEY_LIST,
        ]);
        const mercadoPago = await this.settings.getStatus(
            SETTING_KEYS.mercadoPagoAccessToken,
        );
        const hasEnvironmentToken = Boolean(
            toNullable(this.config.get<string>('MERCADOPAGO_ACCESS_TOKEN')),
        );

        return {
            contact: {
                corporateEmail:
                    toNullable(values[SETTING_KEYS.corporateContactEmail]) ??
                    toNullable(this.config.get<string>('CONTACT_CORPORATE_EMAIL')),
                volunteerEmail:
                    toNullable(values[SETTING_KEYS.volunteerContactEmail]) ??
                    toNullable(this.config.get<string>('CONTACT_VOLUNTEER_EMAIL')),
                donationEmail:
                    toNullable(values[SETTING_KEYS.donationContactEmail]) ??
                    toNullable(this.config.get<string>('CONTACT_DONATION_EMAIL')),
            },
            whatsappPhone: toNullable(values[SETTING_KEYS.whatsappPhone]),
            donations: {
                mercadoPago: {
                    ...mercadoPago,
                    source: mercadoPago.configured
                        ? 'database'
                        : hasEnvironmentToken
                            ? 'environment'
                            : null,
                },
                transfer: mapTransferSettings(values),
            },
        };
    }
}
