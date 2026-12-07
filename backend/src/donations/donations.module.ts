import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module.js';
import { DonationsController } from './donations.controller.js';
import { DonationsService } from './donations.service.js';
import { MercadoPagoClient } from './mercado-pago.client.js';

@Module({
    imports: [SettingsModule],
    controllers: [DonationsController],
    providers: [DonationsService, MercadoPagoClient],
})
export class DonationsModule { }
