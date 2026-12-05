import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '../authorization/admin.policy.js';
import {
    updateMercadoPagoSettingsSchema,
    type UpdateMercadoPagoSettingsDto,
} from '../schemas/settings.schemas.js';
import type { User } from '../users/entities/user.entity.js';
import {
    ApiGetMercadoPagoSettings,
    ApiUpdateMercadoPagoSettings,
} from './decorators/settings-swagger.decorator.js';
import { SETTING_KEYS } from './settings.keys.js';
import { SettingsService } from './settings.service.js';

@Controller('api/settings/donations')
export class SettingsController {
    constructor(private readonly settings: SettingsService) { }

    @Get('mercadopago')
    @ApiGetMercadoPagoSettings()
    @Can(AdminPolicy, 'manageDonationCredentials')
    getMercadoPago() {
        return this.settings.getStatus(SETTING_KEYS.mercadoPagoAccessToken);
    }

    @Put('mercadopago')
    @ApiUpdateMercadoPagoSettings()
    @Can(AdminPolicy, 'manageDonationCredentials')
    async updateMercadoPago(
        @CurrentUser() user: User,
        @Body({ schema: updateMercadoPagoSettingsSchema })
        input: UpdateMercadoPagoSettingsDto,
    ): Promise<{ configured: true }> {
        await this.settings.set(
            SETTING_KEYS.mercadoPagoAccessToken,
            input.accessToken,
            { secret: true, updatedBy: user.id },
        );

        return { configured: true };
    }
}
