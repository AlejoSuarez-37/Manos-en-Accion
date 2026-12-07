import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '../authorization/admin.policy.js';
import {
    updateWhatsAppSettingsSchema,
    type UpdateWhatsAppSettingsDto,
} from '../schemas/settings.schemas.js';
import type { User } from '../users/entities/user.entity.js';
import { SETTING_KEYS } from './settings.keys.js';
import { SettingsService } from './settings.service.js';

@Controller('api/settings')
export class SiteSettingsController {
    constructor(private readonly settings: SettingsService) {}

    @Get('public')
    @Public()
    async getPublicSettings(): Promise<{ whatsappPhone: string | null }> {
        const whatsappPhone = await this.settings.get(SETTING_KEYS.whatsappPhone);

        return { whatsappPhone };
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
