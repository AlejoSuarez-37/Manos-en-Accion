import {
    BadGatewayException,
    Injectable,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { SettingsService } from '../settings/settings.service.js';
import { SETTING_KEYS } from '../settings/settings.keys.js';
import type { CreateMercadoPagoPreferenceDto } from '../schemas/donations.schemas.js';
import { MercadoPagoClient } from './mercado-pago.client.js';

export interface MercadoPagoPreferenceResponse {
    init_point: string;
    preference_id: string;
}

@Injectable()
export class DonationsService {
    private readonly logger = new Logger(DonationsService.name);

    constructor(
        private readonly settings: SettingsService,
        private readonly config: ConfigService,
        private readonly mercadoPago: MercadoPagoClient,
    ) { }

    async createMercadoPagoPreference(
        input: CreateMercadoPagoPreferenceDto,
    ): Promise<MercadoPagoPreferenceResponse> {
        const accessToken = await this.resolveAccessToken();
        const baseUrl = this.config
            .getOrThrow<string>('PUBLIC_SITE_URL')
            .replace(/\/$/, '');

        try {
            const result = await this.mercadoPago.createPreference(accessToken, {
                amount: input.amount,
                externalReference: randomUUID(),
                backUrls: {
                    success: `${baseUrl}/donar/exito`,
                    pending: `${baseUrl}/donar/pendiente`,
                    failure: `${baseUrl}/donar/error`,
                },
            });

            return {
                init_point: result.initPoint,
                preference_id: result.preferenceId,
            };
        } catch (error) {
            this.logger.error(
                'No se pudo crear la preferencia de Mercado Pago',
                error instanceof Error ? error.stack : String(error),
            );
            throw new BadGatewayException(
                'No se pudo generar la preferencia de pago',
            );
        }
    }

    private async resolveAccessToken(): Promise<string> {
        const stored = await this.settings.get(
            SETTING_KEYS.mercadoPagoAccessToken,
        );
        const token = stored ?? this.config.get<string>('MERCADOPAGO_ACCESS_TOKEN');

        if (!token) {
            throw new ServiceUnavailableException(
                'Mercado Pago no está configurado',
            );
        }

        return token;
    }
}
