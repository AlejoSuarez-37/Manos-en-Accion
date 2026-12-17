import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '../authorization/admin.policy.js';
import {
    updateWhatsAppSettingsSchema,
    type UpdateWhatsAppSettingsDto,
} from '../schemas/settings.schemas.js';
import type { User } from '../users/entities/user.entity.js';
import { SETTING_KEYS } from './settings.keys.js';
import {
    mapTransferSettings,
    TRANSFER_SETTING_KEY_LIST,
    toNullable,
    type DonationTransferSettings,
} from './settings.mapper.js';
import { SettingsService } from './settings.service.js';

interface PublicSiteSettings {
    whatsappPhone: string | null;
    donations: DonationTransferSettings;
}

@Controller('api/settings')
export class SiteSettingsController {
    constructor(private readonly settings: SettingsService) {}

    @Get('public')
    @Public()
    async getPublicSettings(): Promise<PublicSiteSettings> {
        const values = await this.settings.getMany([
            SETTING_KEYS.whatsappPhone,
            ...TRANSFER_SETTING_KEY_LIST,
        ]);

        return {
            whatsappPhone: toNullable(values[SETTING_KEYS.whatsappPhone]),
            donations: mapTransferSettings(values),
        };
    }

    @Put('whatsapp')
    @Can(AdminPolicy, 'manageSiteSettings')
    async updateWhatsApp(
        @CurrentUser() user: User,
        @Body({ schema: updateWhatsAppSettingsSchema })
        input: UpdateWhatsAppSettingsDto,
    ): Promise<{ whatsappPhone: string }> {
        await this.settings.set(SETTING_KEYS.whatsappPhone, input.whatsappPhone, {
            secret: false,
            updatedBy: user.id,
        });

        return { whatsappPhone: input.whatsappPhone };
    }
}
