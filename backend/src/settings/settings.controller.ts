import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '../authorization/admin.policy.js';
import {
    updateMercadoPagoSettingsSchema,
    updateTransferSettingsSchema,
    type UpdateMercadoPagoSettingsDto,
    type UpdateTransferSettingsDto,
} from '../schemas/settings.schemas.js';
import type { User } from '../users/entities/user.entity.js';
import {
    ApiGetMercadoPagoSettings,
    ApiUpdateMercadoPagoSettings,
    ApiUpdateTransferSettings,
} from './decorators/settings-swagger.decorator.js';
import {
    SETTING_KEYS,
    TRANSFER_SETTING_KEYS,
    type TransferSettingField,
} from './settings.keys.js';
import {
    mapTransferSettings,
    TRANSFER_SETTING_KEY_LIST,
    type DonationTransferSettings,
} from './settings.mapper.js';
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

    @Put('transfer')
    @ApiUpdateTransferSettings()
    @Can(AdminPolicy, 'manageDonationCredentials')
    async updateTransfer(
        @CurrentUser() user: User,
        @Body({ schema: updateTransferSettingsSchema })
        input: UpdateTransferSettingsDto,
    ): Promise<DonationTransferSettings> {
        const fields = Object.keys(TRANSFER_SETTING_KEYS) as TransferSettingField[];

        await this.settings.setMany(
            fields.map((field) => ({
                key: TRANSFER_SETTING_KEYS[field],
                value: input[field] ?? '',
            })),
            { updatedBy: user.id },
        );

        const values = await this.settings.getMany(TRANSFER_SETTING_KEY_LIST);

        return mapTransferSettings(values);
    }
}
